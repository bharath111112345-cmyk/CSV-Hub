const configuredApiBase = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
export const API_BASE = `${configuredApiBase.replace(/\/$/, "")}/api`;

async function parseResponse(response) {
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      message = data.error || data.detail || Object.values(data).flat().join(" ") || message;
    } catch {}
    throw new Error(message);
  }
  return response;
}

export async function getDocuments() {
  const response = await parseResponse(await fetch(`${API_BASE}/documents/`));
  return response.json();
}

export async function uploadDocument(file) {
  const body = new FormData();
  body.append("file", file);
  const response = await parseResponse(await fetch(`${API_BASE}/documents/`, {
    method: "POST", body
  }));
  return response.json();
}

export async function saveDocument(id, payload) {
  const response = await parseResponse(await fetch(`${API_BASE}/documents/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  }));
  return response.json();
}

export async function deleteDocument(id) {
  await parseResponse(await fetch(`${API_BASE}/documents/${id}/`, { method: "DELETE" }));
}

export async function downloadDocument(id, filename) {
  const response = await parseResponse(await fetch(`${API_BASE}/documents/${id}/download/`));
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.toLowerCase().endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
