/**
 * Multer configuration for handling PDF uploads from the client.
 * Uses memory storage — the file is kept as a Buffer (req.file.buffer) and
 * never written to local disk. This matters because on hosts like Render,
 * local disk is ephemeral and gets wiped on every redeploy/restart; the
 * PDF and its extracted content are persisted to object storage (S3/R2)
 * and PostgreSQL instead. Local disk is only used transiently, as scratch
 * space during PDF-to-slide-image conversion within a single request.
 */

const multer = require("multer");

function pdfFileFilter(req, file, cb) {
  if (file.mimetype !== "application/pdf") {
    return cb(new Error("Only PDF files are accepted"), false);
  }
  cb(null, true);
}

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB max per file
  },
});

module.exports = { upload };
