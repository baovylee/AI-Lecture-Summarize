/**
 * Main router for the lecture flow — every route here requires
 * authentication (requireAuth) and every query is scoped to req.userId,
 * so each user only ever sees their own documents.
 *
 *   POST /api/lecture/upload    -> upload PDF, extract text, render slide
 *                                  images, store everything in S3/R2 + Postgres
 *   GET  /api/lecture/documents -> list the current user's documents
 *   GET  /api/lecture/:fileId   -> one document's detail + signed slide URLs
 *   POST /api/lecture/generate  -> AI summary/bullet points/quiz for a fileId
 *   POST /api/lecture/chat      -> ask a question about a fileId
 */

const express = require("express");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const { upload } = require("../middleware/uploadMiddleware");
const { requireAuth } = require("../middleware/authMiddleware");
const pool = require("../db/pool");

const { extractTextFromPdf, truncateForAI } = require("../services/pdfExtractor");
const { generateLectureAnalysis, answerQuestion } = require("../services/aiService");
const { convertPdfToSlideImages } = require("../services/pdfToImages");
const { uploadFile, getSignedDownloadUrl } = require("../services/s3Service");

const router = express.Router();

router.use(requireAuth);

/**
 * POST /api/lecture/upload
 * Body: multipart/form-data, field "file" = lecture PDF
 */
router.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No PDF file was received." });
  }

  const fileId = uuidv4();
  const keyPrefix = `users/${req.userId}/${fileId}`;
  const tmpDir = path.join(os.tmpdir(), `lecture-${fileId}`);

  try {
    // 1. Extract text straight from the in-memory buffer
    const { text, pageCount } = await extractTextFromPdf(req.file.buffer);

    if (!text || text.trim().length === 0) {
      return res.status(422).json({
        error:
          "Could not extract any text from this PDF. It may be a scanned/image-based PDF, which isn't supported yet (no OCR in this version).",
      });
    }

    // 2. Render each page to a PNG. This needs a real file on disk (pdftoppm
    //    is a CLI tool), so we write to a temp scratch directory that's
    //    deleted again in the `finally` block below — nothing here persists.
    fs.mkdirSync(tmpDir, { recursive: true });
    const tmpPdfPath = path.join(tmpDir, "source.pdf");
    fs.writeFileSync(tmpPdfPath, req.file.buffer);

    let slideFilenames = [];
    let slideError = null;
    try {
      slideFilenames = await convertPdfToSlideImages(tmpPdfPath, tmpDir);
    } catch (err) {
      console.warn("Slide image conversion failed:", err.message);
      slideError = `Page previews aren't available for this document: ${err.message}`;
    }

    // 3. Upload the original PDF + every slide image to object storage
    await uploadFile(`${keyPrefix}/source.pdf`, req.file.buffer, "application/pdf");

    const slideKeys = [];
    for (const filename of slideFilenames) {
      const buffer = fs.readFileSync(path.join(tmpDir, filename));
      const key = `${keyPrefix}/${filename}`;
      await uploadFile(key, buffer, "image/png");
      slideKeys.push(key);
    }

    // 4. Save metadata + extracted text in Postgres, scoped to this user
    await pool.query(
      `INSERT INTO documents (id, user_id, filename, page_count, extracted_text, pdf_key, slide_keys, slide_error)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        fileId,
        req.userId,
        req.file.originalname,
        pageCount,
        text,
        `${keyPrefix}/source.pdf`,
        JSON.stringify(slideKeys),
        slideError,
      ]
    );

    return res.json({
      fileId,
      filename: req.file.originalname,
      pageCount,
      slideCount: slideKeys.length,
      slideError,
    });
  } catch (err) {
    console.error("Error processing PDF:", err);
    return res.status(500).json({ error: "Error processing the PDF file. Please try again." });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

/**
 * GET /api/lecture/documents
 * Lists the current user's documents, most recently uploaded first.
 */
router.get("/documents", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id AS "fileId", filename, page_count AS "pageCount", uploaded_at AS "uploadedAt",
              jsonb_array_length(slide_keys) AS "slideCount"
       FROM documents
       WHERE user_id = $1
       ORDER BY uploaded_at DESC`,
      [req.userId]
    );
    return res.json({ documents: result.rows });
  } catch (err) {
    console.error("Error listing documents:", err);
    return res.status(500).json({ error: "Could not load the document list." });
  }
});

/**
 * GET /api/lecture/:fileId
 * Returns detail for one document — only if it belongs to the current user —
 * including short-lived signed URLs for each slide image.
 */
router.get("/:fileId", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id AS "fileId", filename, page_count AS "pageCount",
              slide_keys AS "slideKeys", slide_error AS "slideError"
       FROM documents
       WHERE id = $1 AND user_id = $2`,
      [req.params.fileId, req.userId]
    );
    const doc = result.rows[0];
    if (!doc) return res.status(404).json({ error: "Document not found." });

    const slideImages = await Promise.all(doc.slideKeys.map((key) => getSignedDownloadUrl(key)));

    return res.json({
      fileId: doc.fileId,
      filename: doc.filename,
      pageCount: doc.pageCount,
      slideImages, // ready-to-use signed URLs, valid for a limited time
      slideError: doc.slideError,
    });
  } catch (err) {
    console.error("Error reading document detail:", err);
    return res.status(500).json({ error: "Could not load document details." });
  }
});

/**
 * POST /api/lecture/generate
 * Body: JSON { fileId: string }
 */
router.post("/generate", express.json(), async (req, res) => {
  const { fileId } = req.body;
  if (!fileId) return res.status(400).json({ error: "Missing fileId." });

  try {
    const result = await pool.query(
      `SELECT filename, extracted_text AS "extractedText"
       FROM documents WHERE id = $1 AND user_id = $2`,
      [fileId, req.userId]
    );
    const doc = result.rows[0];
    if (!doc) return res.status(404).json({ error: "No lecture data found for this fileId." });

    const textForAI = truncateForAI(doc.extractedText);
    const analysis = await generateLectureAnalysis(textForAI);

    return res.json({ fileId, filename: doc.filename, ...analysis });
  } catch (err) {
    console.error("Error calling AI:", err);
    return res.status(500).json({
      error: err.message || "Error generating the summary from the AI. Please try again.",
    });
  }
});

/**
 * POST /api/lecture/chat
 * Body: JSON { fileId: string, question: string, history?: {role, content}[] }
 */
router.post("/chat", express.json(), async (req, res) => {
  const { fileId, question, history } = req.body;
  if (!fileId || !question || !question.trim()) {
    return res.status(400).json({ error: "Missing fileId or question." });
  }

  try {
    const result = await pool.query(
      `SELECT extracted_text AS "extractedText"
       FROM documents WHERE id = $1 AND user_id = $2`,
      [fileId, req.userId]
    );
    const doc = result.rows[0];
    if (!doc) return res.status(404).json({ error: "No lecture data found for this fileId." });

    const textForAI = truncateForAI(doc.extractedText);
    const answer = await answerQuestion(textForAI, question, Array.isArray(history) ? history : []);

    return res.json({ answer });
  } catch (err) {
    console.error("Error calling AI (chat):", err);
    return res.status(500).json({
      error: err.message || "Error getting an answer from the AI. Please try again.",
    });
  }
});

module.exports = router;
