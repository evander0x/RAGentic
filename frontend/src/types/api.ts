export type SearchType = "vector" | "hybrid";

export interface ChatRequest {
  message: string;
  session_id?: string;
  user_id?: string;
  metadata?: Record<string, unknown>;
  search_type?: SearchType;
}

export interface ToolCall {
  tool_name: string;
  args: Record<string, unknown>;
  tool_call_id?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  tools_used?: ToolCall[];
}

export interface SSEEvent {
  type: "session" | "text" | "tools" | "end" | "error";
  session_id?: string;
  content?: string;
  tools?: ToolCall[];
}

export interface HealthStatus {
  status: "healthy" | "unhealthy";
  database: boolean;
  llm_connection: boolean;
  version: string;
  timestamp: string;
}

export interface Document {
  id: string;
  title: string;
  source: string;
  chunk_count: number;
  created_at: string;
}
