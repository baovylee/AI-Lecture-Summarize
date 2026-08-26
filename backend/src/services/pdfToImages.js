/**
 * Service that converts each page of a PDF into a PNG image, so the frontend
 * can display the lecture as a real, page-by-page slide deck.
 *
 * Uses the `pdf-poppler` package, which wraps the Poppler command-line tools
 * (pdftoppm / pdftocairo) under the hood. Poppler must be installed on the
 * machine running this backend:
 *   - macOS:   brew install poppler
 *   - Ubuntu:  sudo apt-get install poppler-utils
 *   - Windows: download Poppler binaries and add the `bin` folder to your PATH
 *              (https://github.com/oschwartz10612/poppler-windows/releases)
 *
 * If Poppler isn't installed, conversion will throw — the rest of the app
 * still works fine (summary/key points/quiz/chat), it just won't have page
 * images to show as slides. The caller is expected to catch this.
 */

const fs = require("fs");
const pdfPoppler = require("pdf-poppler");

/**
 * Converts every page of the given PDF into a PNG image.
 *
 * @param {string} pdfPath - path to the source PDF on disk
 * @param {string} outputDir - directory to write the page images into (created if missing)
 * @returns {Promise<string[]>} sorted list of image filenames, e.g. ["slide-1.png", "slide-2.png", ...]
 */
async function convertPdfToSlideImages(pdfPath, outputDir) {
  fs.mkdirSync(outputDir, { recursive: true });

  const outPrefix = "slide";
  await pdfPoppler.convert(pdfPath, {
    format: "png",
    out_dir: outputDir,
    out_prefix: outPrefix,
    page: null, // convert all pages
  });

  const files = fs
    .readdirSync(outputDir)
    .filter((f) => f.startsWith(outPrefix) && f.endsWith(".png"))
    .sort((a, b) => extractPageNumber(a) - extractPageNumber(b));

  return files;
}

function extractPageNumber(filename) {
  const match = filename.match(/-(\d+)\.png$/);
  return match ? parseInt(match[1], 10) : 0;
}

module.exports = { convertPdfToSlideImages };
