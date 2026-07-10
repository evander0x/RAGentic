"use client";

import { useRef, useEffect } from "react";
import { useChat } from "@/hooks/useChat";
import { ChatMessageBubble } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  MessageSquare,
  Trash2,
  Cpu,
  Database,
  Loader2,
} from "lucide-react";
import { healthCheck } from "@/lib/api";
import { useCallback, useState } from "react";

function StatusIndicator({ label, ok }: { label: string; ok: boolean | null }) {
  if (ok === null) return null;
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span
        className={`inline-block h-2 w-2 rounded-full ${ok ? "bg-green-500" : "bg-red-500"}`}
      />
      {label}
    </div>
  );
}

export default function Home() {
  const { messages, streaming, error, send, stop, clear } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);

  const checkHealth = useCallback(async () => {
    setChecking(true);
    try {
      const h = await healthCheck();
      setApiOk(h.status === "healthy");
    } catch {
      setApiOk(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2.5 border-b">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <span className="font-semibold text-sm">Agentic RAG</span>
        </div>
        <div className="flex items-center gap-4">
          <StatusIndicator label="API" ok={apiOk} />
          <StatusIndicator label="DB" ok={apiOk} />
          <Button
            variant="ghost"
            size="sm"
            onClick={checkHealth}
            disabled={checking}
          >
            {checking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Cpu className="h-3.5 w-3.5" />
            )}
            <span className="ml-1 text-xs">Check</span>
          </Button>
          {messages.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clear}>
              <Trash2 className="h-3.5 w-3.5" />
              <span className="ml-1 text-xs">Clear</span>
            </Button>
          )}
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="rounded-full bg-muted p-4 mb-4">
              <Database className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold mb-1">Agentic RAG</h2>
            <p className="text-sm text-muted-foreground max-w-sm">
              Ask questions about your document collection. The AI agent will
              search and synthesize answers from your knowledge base.
            </p>
            {apiOk === false && (
              <p className="mt-4 text-sm text-red-500">
                Cannot connect to API. Make sure the backend is running.
              </p>
            )}
          </div>
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {messages.map((msg) => (
              <ChatMessageBubble key={msg.id} message={msg} />
            ))}
          </div>
        )}
        {error && (
          <div className="mx-auto mt-4 max-w-3xl rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
            {error}
          </div>
        )}
        {streaming && (
          <div className="mx-auto mt-2 flex max-w-3xl items-center gap-2">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground animate-pulse">Generating...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <ChatInput
        onSend={send}
        onStop={stop}
        streaming={streaming}
        disabled={apiOk === false}
      />
    </div>
  );
}
