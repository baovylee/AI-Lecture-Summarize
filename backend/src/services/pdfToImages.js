/**
 * Service that converts each page of a PDF into a PNG image, so the frontend
 * can display the lecture as a real, page-by-page slide deck.
 *
 * This calls the `pdftoppm` command-line tool directly (part of Poppler)
 * using Node's built-in child_process module — no extra npm package needed.
 * Poppler must be installed on the machine running this backend:
 *   - macOS:   brew install poppler
 *   - Ubuntu:  sudo apt-get install poppler-utils
 *   - Windows: download Poppler binaries and add the `bin` folder to your PATH
 *              (https://github.com/oschwartz10612/poppler-windows/releases)
 *
 * If Poppler isn't installed (or `pdftoppm` isn't on PATH), conversion will
 * fail — the rest of the app still works fine (summary/key points/quiz/chat),
 * it just won't have page images to show as slides. The caller is expected
 * to catch this and fall back gracefully.
 */

const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const OUT_PREFIX = "slide";

/**
 * Converts every page of the given PDF into a PNG image using `pdftoppm`.
 *
 * @param {string} pdfPath - path to the source PDF on disk
 * @param {string} outputDir - directory to write the page images into (created if missing)
 * @returns {Promise<string[]>} sorted list of image filenames, e.g. ["slide-1.png", "slide-2.png", ...]
 */
function convertPdfToSlideImages(pdfPath, outputDir) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(outputDir, { recursive: true });

    const outRoot = path.join(outputDir, OUT_PREFIX);

    // -png     : output PNG files
    // -r 150   : 150 DPI — a good balance between sharpness and file size for on-screen viewing
    execFile("pdftoppm", ["-png", "-r", "150", pdfPath, outRoot], (error, stdout, stderr) => {
      if (error) {
        const detail = stderr?.trim() || error.message;
        return reject(
          new Error(
            `pdftoppm failed to run (is Poppler installed and on your PATH?). Details: ${detail}`
          )
        );
      }

      let files;
      try {
        files = fs
          .readdirSync(outputDir)
          .filter((f) => f.startsWith(OUT_PREFIX) && f.endsWith(".png"))
          .sort((a, b) => extractPageNumber(a) - extractPageNumber(b));
      } catch (readErr) {
        return reject(readErr);
      }

      if (files.length === 0) {
        return reject(new Error("pdftoppm ran but produced no image files."));
      }

      resolve(files);
    });
  });
}

function extractPageNumber(filename) {
  const match = filename.match(/-(\d+)\.png$/);
  return match ? parseInt(match[1], 10) : 0;
}

module.exports = { convertPdfToSlideImages };
