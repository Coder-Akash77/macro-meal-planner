export function readStored(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
}
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const base = import.meta.env.VITE_API_BASE_URL || (local ? "http://127.0.0.1:5000" : "https://macro-meal-planner-qr3t.onrender.com");

export async function request(path, { method = "GET", body, token, signal } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch(base.replace(/\/+$/, "") + "/api/" + path, {
    method, headers, signal, body: body && JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || "Request failed (" + response.status + ")");
  return data;
}
