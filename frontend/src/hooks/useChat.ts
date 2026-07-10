"use client";

import { useCallback, useRef, useState } from "react";
import type { ChatMessage, ToolCall } from "@/types/api";
import { chatStream } from "@/lib/api";

function genId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionId = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const send = useCallback(
    async (content: string) => {
      const userMsg: ChatMessage = {
        id: genId(),
        role: "user",
        content,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setError(null);
      setStreaming(true);

      const assistantId = genId();
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await chatStream(
          {
            message: content,
            session_id: sessionId.current ?? undefined,
          },
          (event) => {
            switch (event.type) {
              case "session":
                if (event.session_id) {
                  sessionId.current = event.session_id;
                }
                break;
              case "text":
                setMessages((prev) => {
                  const msgs = [...prev];
                  const last = msgs[msgs.length - 1];
                  if (last && last.role === "assistant") {
                    msgs[msgs.length - 1] = {
                      ...last,
                      content: last.content + (event.content || ""),
                    };
                  }
                  return msgs;
                });
                break;
              case "tools":
                setMessages((prev) => {
                  const msgs = [...prev];
                  const last = msgs[msgs.length - 1];
                  if (last && last.role === "assistant") {
                    msgs[msgs.length - 1] = {
                      ...last,
                      tools_used: event.tools as ToolCall[],
                    };
                  }
                  return msgs;
                });
                break;
              case "error":
                setError(event.content || "Unknown error");
                break;
              // "end" - do nothing special
            }
          },
          controller.signal,
        );
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setError(err instanceof Error ? err.message : "Request failed");
      } finally {
        setStreaming(false);
        abortRef.current = null;
      }
    },
    [],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clear = useCallback(() => {
    setMessages([]);
    sessionId.current = null;
    setError(null);
  }, []);

  return { messages, streaming, error, send, stop, clear };
}
