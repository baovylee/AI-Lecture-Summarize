import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api/lecture";

/**
 * Uploads a PDF file to the backend and returns a fileId + basic info.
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
 * @returns {Promise<{fileId: string, filename: string, pageCount: number, uploadedAt: string}[]>}
 */
export async function listDocuments() {
  const response = await axios.get(`${API_BASE_URL}/documents`);
  return response.data.documents;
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
