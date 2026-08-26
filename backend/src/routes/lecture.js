/**
 * Main router for the MVP flow:
 *   POST /api/lecture/upload    -> upload PDF, extract text, save it
 *   POST /api/lecture/generate  -> call the AI to generate summary/bullet points/quiz for a fileId
 *
 * Upload and generate are kept as two separate steps (matching the UI's two
 * buttons: "Upload PDF" and "Generate Summary") so that later features
 * (Flashcards, Quiz Mode) can reuse the already-extracted text without
 * requiring the user to upload the file again.
 */

const express = require("express");
const fs = require("fs");
const path = require("path");

const { upload, STORAGE_DIR } = require("../middleware/uploadMiddleware");
const { extractTextFromPdf, truncateForAI } = require("../services/pdfExtractor");
const { generateLectureAnalysis, answerQuestion } = require("../services/aiService");
const { convertPdfToSlideImages } = require("../services/pdfToImages");

const router = express.Router();

/**
 * POST /api/lecture/upload
 * Body: multipart/form-data, field "file" = lecture PDF
 */
router.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No PDF file was received." });
  }

  const fileId = req.fileId;
  const pdfPath = req.file.path;

  try {
    const { text, pageCount } = await extractTextFromPdf(pdfPath);

    if (!text || text.trim().length === 0) {
      return res.status(422).json({
        error:
          "Could not extract any text from this PDF. It may be a scanned/image-based PDF, which isn't supported yet (no OCR in this version).",
      });
    }

    // Best-effort: render each PDF page as a PNG so the frontend can show a
    // real slide deck. This requires Poppler to be installed on the server —
    // if it's missing, we log a warning and continue without slide images
    // (summary/key points/quiz/chat still work fine either way).
    let slideImages = [];
    let slideError = null;
    try {
      const slidesDir = path.join(STORAGE_DIR, fileId);
      slideImages = await convertPdfToSlideImages(pdfPath, slidesDir);
    } catch (err) {
      console.warn("Slide image conversion failed (is Poppler installed?):", err.message);
      slideError =
        "Page previews aren't available because Poppler isn't installed on the server. Everything else (summary, key points, chat) still works.";
    }

    // Save the extracted text to a JSON file keyed by fileId, so the
    // /generate endpoint can read it back without re-parsing the PDF each time.
    const metaPath = path.join(STORAGE_DIR, `${fileId}.json`);
    fs.writeFileSync(
      metaPath,
      JSON.stringify({
        fileId,
        originalFilename: req.file.originalname,
        pageCount,
        text,
        slideImages,
        slideError,
        uploadedAt: new Date().toISOString(),
      }),
      "utf-8"
    );

    return res.json({
      fileId,
      filename: req.file.originalname,
      pageCount,
      textPreview: text.slice(0, 500), // short preview so the frontend can show a confirmation
      textLength: text.length,
      slideImages,
      slideError,
      slideBaseUrl: `/slides/${fileId}/`,
    });
  } catch (err) {
    console.error("Error processing PDF:", err);
    return res.status(500).json({ error: "Error processing the PDF file. Please try again." });
  }
});

/**
 * POST /api/lecture/generate
 * Body: JSON { fileId: string }
 */
router.post("/generate", express.json(), async (req, res) => {
  const { fileId } = req.body;

  if (!fileId) {
    return res.status(400).json({ error: "Missing fileId." });
  }

  const metaPath = path.join(STORAGE_DIR, `${fileId}.json`);
  if (!fs.existsSync(metaPath)) {
    return res.status(404).json({ error: "No lecture data found for this fileId." });
  }

  try {
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
    const textForAI = truncateForAI(meta.text);

    const result = await generateLectureAnalysis(textForAI);

    return res.json({
      fileId,
      filename: meta.originalFilename,
      ...result,
    });
  } catch (err) {
    console.error("Error calling AI:", err);
    return res.status(500).json({
      error: err.message || "Error generating the summary from the AI. Please try again.",
    });
  }
});

/**
 * GET /api/lecture/documents
 * Lists all previously uploaded documents (read from the local storage/ folder),
 * most recently uploaded first. Used to populate the "Documents" sidebar.
 */
router.get("/documents", (req, res) => {
  try {
    const files = fs.readdirSync(STORAGE_DIR).filter((f) => f.endsWith(".json"));

    const documents = files
      .map((f) => {
        const meta = JSON.parse(fs.readFileSync(path.join(STORAGE_DIR, f), "utf-8"));
        return {
          fileId: meta.fileId,
          filename: meta.originalFilename,
          pageCount: meta.pageCount,
          uploadedAt: meta.uploadedAt,
          slideCount: Array.isArray(meta.slideImages) ? meta.slideImages.length : 0,
        };
      })
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

    return res.json({ documents });
  } catch (err) {
    console.error("Error listing documents:", err);
    return res.status(500).json({ error: "Could not load the document list." });
  }
});

/**
 * POST /api/lecture/chat
 * Body: JSON { fileId: string, question: string, history?: {role, content}[] }
 * Answers a question about a specific document, using its extracted text as context.
 */
router.post("/chat", express.json(), async (req, res) => {
  const { fileId, question, history } = req.body;

  if (!fileId || !question || !question.trim()) {
    return res.status(400).json({ error: "Missing fileId or question." });
  }

  const metaPath = path.join(STORAGE_DIR, `${fileId}.json`);
  if (!fs.existsSync(metaPath)) {
    return res.status(404).json({ error: "No lecture data found for this fileId." });
  }

  try {
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
    const textForAI = truncateForAI(meta.text);

    const answer = await answerQuestion(textForAI, question, Array.isArray(history) ? history : []);

    return res.json({ answer });
  } catch (err) {
    console.error("Error calling AI (chat):", err);
    return res.status(500).json({
      error: err.message || "Error getting an answer from the AI. Please try again.",
    });
  }
});

/**
 * GET /api/lecture/:fileId
 * Returns detail info for a single document, including its slide image list —
 * used when the user selects a document from the sidebar so the main viewer
 * can render the slide deck. Placed after all the literal routes above so it
 * doesn't accidentally swallow requests like "/documents" or "/chat".
 */
router.get("/:fileId", (req, res) => {
  const { fileId } = req.params;
  const metaPath = path.join(STORAGE_DIR, `${fileId}.json`);

  if (!fs.existsSync(metaPath)) {
    return res.status(404).json({ error: "Document not found." });
  }

  try {
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
    return res.json({
      fileId: meta.fileId,
      filename: meta.originalFilename,
      pageCount: meta.pageCount,
      slideImages: meta.slideImages || [],
      slideError: meta.slideError || null,
      slideBaseUrl: `/slides/${meta.fileId}/`,
    });
  } catch (err) {
    console.error("Error reading document detail:", err);
    return res.status(500).json({ error: "Could not load document details." });
  }
});

module.exports = router;
