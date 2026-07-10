"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { ChatMessage } from "@/types/api";
import { Bot, User, Wrench } from "lucide-react";

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface Props {
  message: ChatMessage;
}

export function ChatMessageBubble({ message }: Props) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback
          className={
            isUser ? "bg-primary text-primary-foreground" : "bg-muted"
          }
        >
          {isUser ? (
            <User className="h-4 w-4" />
          ) : (
            <Bot className="h-4 w-4" />
          )}
        </AvatarFallback>
      </Avatar>

      <div
        className={`flex flex-col gap-1 max-w-[80%] ${isUser ? "items-end" : "items-start"}`}
      >
        <Card className={isUser ? "bg-primary text-primary-foreground" : ""}>
          <CardContent className="px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
            {message.content || (
              <span className="animate-pulse text-muted-foreground">
                Thinking...
              </span>
            )}
          </CardContent>
        </Card>

        {message.tools_used && message.tools_used.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.tools_used.map((t) => (
              <Tooltip key={t.tool_call_id || t.tool_name}>
                <TooltipTrigger>
                  <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    <Wrench className="h-3 w-3" />
                    {t.tool_name}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-xs">
                  <pre className="whitespace-pre-wrap text-xs">
                    {JSON.stringify(t.args, null, 2)}
                  </pre>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        )}

        <span className="text-xs text-muted-foreground">
          {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  );
}
