import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5001/api/lecture";

// Origin of the backend (no path), used by authApi.js to build the /api/auth base URL.
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/lecture\/?$/, "");

// Every request needs the user's auth token attached. Token management
// (get/set/clear) lives in AuthContext.js — this module just reads whatever
// was last set via setAuthToken() so it can attach it to every call.
let currentToken = null;

export function setAuthToken(token) {
  currentToken = token;
}

const client = axios.create({ baseURL: API_BASE_URL });

client.interceptors.request.use((config) => {
  if (currentToken) {
    config.headers.Authorization = `Bearer ${currentToken}`;
  }
  return config;
});

/**
 * Uploads a PDF file to the backend. The backend extracts the text, renders
 * slide images, and stores everything in the current user's own space
 * (S3/R2 + Postgres, scoped to their account).
 * @param {File} file
 */
export async function uploadPdf(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await client.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data;
}

/**
 * Asks the backend to call the AI and generate a summary/bullet points/quiz
 * for the given fileId (must belong to the current user).
 * @param {string} fileId
 */
export async function generateSummary(fileId) {
  const response = await client.post("/generate", { fileId });
  return response.data;
}

/**
 * Fetches the current user's documents, most recent first.
 */
export async function listDocuments() {
  const response = await client.get("/documents");
  return response.data.documents;
}

/**
 * Fetches full detail for one document, including short-lived signed URLs
 * for each slide image — used to populate the slide viewer.
 * @param {string} fileId
 */
export async function getDocumentDetail(fileId) {
  const response = await client.get(`/${fileId}`);
  return response.data;
}

/**
 * Sends a question about a specific document to the AI and returns the answer.
 * @param {string} fileId
 * @param {string} question
 * @param {{role: "user"|"assistant", content: string}[]} history - prior turns, oldest first
 */
export async function askQuestion(fileId, question, history = []) {
  const response = await client.post("/chat", { fileId, question, history });
  return response.data.answer;
}
