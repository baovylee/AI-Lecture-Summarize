/**
 * Service that extracts text content from a lecture PDF.
 * Uses the pdf-parse library — simple and good enough for the MVP
 * (works for text-based PDFs, not scanned/image PDFs — OCR support for
 * scanned PDFs can be added in a later sprint).
 *
 * Takes the PDF as an in-memory Buffer (from multer's memory storage)
 * rather than a file path, since we no longer keep uploaded files on local
 * disk — everything is streamed straight to object storage instead.
 */

const pdfParse = require("pdf-parse");

/**
 * Parses a PDF buffer and returns the extracted text.
 *
 * @param {Buffer} buffer - the raw PDF file contents
 * @returns {Promise<{ text: string, pageCount: number, info: object }>}
 */
async function extractTextFromPdf(buffer) {
  const parsed = await pdfParse(buffer);

  return {
    text: cleanText(parsed.text),
    pageCount: parsed.numpages,
    info: parsed.info || {},
  };
}

/**
 * Cleans up raw text extracted from a PDF: collapses multiple consecutive
 * blank lines, trims trailing whitespace at the end of each line.
 */
function cleanText(rawText) {
  return rawText
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Truncates text if it's too long, to avoid exceeding the AI model's context
 * limit. MVP: rough limit based on character count (~4 chars per token).
 */
function truncateForAI(text, maxChars = 40000) {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + "\n\n[... content truncated because it was too long ...]";
}

module.exports = { extractTextFromPdf, truncateForAI };
