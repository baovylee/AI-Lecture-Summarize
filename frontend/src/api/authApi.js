import axios from "axios";
import { API_ORIGIN } from "./lectureApi";

const AUTH_BASE_URL = `${API_ORIGIN}/api/auth`;

export async function signup(email, password) {
  const response = await axios.post(`${AUTH_BASE_URL}/signup`, { email, password });
  return response.data; // { token, user }
}

export async function login(email, password) {
  const response = await axios.post(`${AUTH_BASE_URL}/login`, { email, password });
  return response.data; // { token, user }
}

export async function fetchCurrentUser(token) {
  const response = await axios.get(`${AUTH_BASE_URL}/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data.user;
}
