/**
 * Service that extracts text content from a lecture PDF file.
 * Uses the pdf-parse library — simple and good enough for the MVP
 * (works for text-based PDFs, not scanned/image PDFs — OCR support for
 * scanned PDFs can be added in a later sprint).
 */

const fs = require("fs");
const pdfParse = require("pdf-parse");

/**
 * Reads a PDF file from disk and returns the extracted text.
 *
 * @param {string} filePath - path to the uploaded PDF file on disk
 * @returns {Promise<{ text: string, pageCount: number, info: object }>}
 */
async function extractTextFromPdf(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const parsed = await pdfParse(dataBuffer);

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
    .replace(/[ \t]+\n/g, "\n") // strip trailing whitespace at end of line
    .replace(/\n{3,}/g, "\n\n") // collapse multiple blank lines into at most one
    .trim();
}

/**
 * Truncates text if it's too long, to avoid exceeding the AI model's context
 * limit. MVP: rough limit based on character count (~4 chars per token).
 *
 * @param {string} text
 * @param {number} maxChars - defaults to ~40,000 chars (~10k tokens), enough for most lectures
 */
function truncateForAI(text, maxChars = 40000) {
  if (text.length <= maxChars) return text;
  return (
    text.slice(0, maxChars) +
    "\n\n[... content truncated because it was too long ...]"
  );
}

module.exports = { extractTextFromPdf, truncateForAI };
