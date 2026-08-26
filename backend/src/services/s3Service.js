/**
 * S3-compatible object storage service for PDFs and slide images.
 *
 * Works with either AWS S3 or Cloudflare R2 (R2 exposes an S3-compatible
 * API), controlled entirely via environment variables:
 *   - For AWS S3: set S3_REGION (e.g. "us-east-1"), leave S3_ENDPOINT empty.
 *   - For Cloudflare R2: set S3_REGION="auto" and S3_ENDPOINT to
 *     "https://<account_id>.r2.cloudflarestorage.com".
 *
 * Files are stored privately (not public). The frontend never gets a raw
 * bucket URL — it gets short-lived, signed URLs generated on demand, so
 * only an authenticated request for a document you own can ever produce a
 * working link to your files.
 */

const { S3Client, PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const s3 = new S3Client({
  region: process.env.S3_REGION || "auto",
  endpoint: process.env.S3_ENDPOINT || undefined,
  forcePathStyle: Boolean(process.env.S3_ENDPOINT), // required by R2 and most S3-compatible services
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.S3_BUCKET;

/**
 * Uploads a file to the bucket under the given key.
 * @param {string} key - object key, e.g. "users/{userId}/{fileId}/slide-1.png"
 * @param {Buffer} buffer
 * @param {string} contentType - e.g. "application/pdf" or "image/png"
 */
async function uploadFile(key, buffer, contentType) {
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );
  return key;
}

/**
 * Generates a short-lived signed URL to download/view a private object.
 * @param {string} key
 * @param {number} expiresInSeconds - defaults to 1 hour
 */
async function getSignedDownloadUrl(key, expiresInSeconds = 3600) {
  const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
  return getSignedUrl(s3, command, { expiresIn: expiresInSeconds });
}

module.exports = { uploadFile, getSignedDownloadUrl };
