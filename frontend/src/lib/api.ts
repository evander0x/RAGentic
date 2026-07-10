import type { ChatRequest, SSEEvent, HealthStatus, Document } from "@/types/api";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

/** Non-streaming chat */
export async function chat(request: ChatRequest) {
  return apiFetch<{
    message: string;
    session_id: string;
    tools_used?: unknown[];
  }>("/chat", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

/** SSE streaming chat */
export async function chatStream(
  request: ChatRequest,
  onEvent: (event: SSEEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${BASE_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || err.detail || `HTTP ${res.status}`);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("data: ")) {
        try {
          const data: SSEEvent = JSON.parse(trimmed.slice(6));
          onEvent(data);
        } catch {
          // skip unparseable lines
        }
      }
    }
  }
}

export async function healthCheck(): Promise<HealthStatus> {
  return apiFetch<HealthStatus>("/health");
}

export async function listDocuments(): Promise<{
  documents: Document[];
  total: number;
}> {
  return apiFetch("/documents");
}
