import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5001/api/lecture";

// The backend also serves static slide images from its origin (not under
// /api/lecture), e.g. http://localhost:5000/slides/{fileId}/slide-1.png
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/lecture\/?$/, "");

/**
 * Uploads a PDF file to the backend and returns a fileId + basic info,
 * including slide image filenames (if Poppler is installed on the server).
 * @param {File} file
 */
export async function uploadPdf(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data;
}

/**
 * Asks the backend to call the AI and generate a summary/bullet points/quiz
 * for the given fileId that was previously uploaded.
 * @param {string} fileId
 */
export async function generateSummary(fileId) {
  const response = await axios.post(`${API_BASE_URL}/generate`, { fileId });
  return response.data;
}

/**
 * Fetches the list of all previously uploaded documents, most recent first.
 */
export async function listDocuments() {
  const response = await axios.get(`${API_BASE_URL}/documents`);
  return response.data.documents;
}

/**
 * Fetches full detail for one document, including its slide image list —
 * used when the user selects a document to populate the slide viewer.
 * @param {string} fileId
 */
export async function getDocumentDetail(fileId) {
  const response = await axios.get(`${API_BASE_URL}/${fileId}`);
  return response.data;
}

/**
 * Sends a question about a specific document to the AI and returns the answer.
 * @param {string} fileId
 * @param {string} question
 * @param {{role: "user"|"assistant", content: string}[]} history - prior turns, oldest first
 */
export async function askQuestion(fileId, question, history = []) {
  const response = await axios.post(`${API_BASE_URL}/chat`, { fileId, question, history });
  return response.data.answer;
}
