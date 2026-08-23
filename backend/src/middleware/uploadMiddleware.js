/**
 * Multer configuration for handling PDF uploads from the client.
 * MVP: files are stored on local disk in the storage/ directory.
 * (In a later stage this can be swapped for direct S3 uploads using multer-s3.)
 */

const multer = require("multer");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const STORAGE_DIR = path.join(__dirname, "..", "..", "storage");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, STORAGE_DIR);
  },
  filename: (req, file, cb) => {
    const fileId = uuidv4();
    req.fileId = fileId; // attach fileId to the request so the route can reuse it
    cb(null, `${fileId}.pdf`);
  },
});

function pdfFileFilter(req, file, cb) {
  if (file.mimetype !== "application/pdf") {
    return cb(new Error("Only PDF files are accepted"), false);
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB max per file
  },
});

module.exports = { upload, STORAGE_DIR };
