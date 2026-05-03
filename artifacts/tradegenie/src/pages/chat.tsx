import { useChatWithAssistant } from "@workspace/api-client-react";
import { useState, useRef, useEffect } from "react";
import { Send, TrendingUp, Bot, User, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

const QUICK_PROMPTS = [
  "What is the outlook for Nifty 50 this week?",
  "Compare Reliance vs TCS for long-term investment",
  "How do FII/DII flows affect the Indian market?",
  "Which Indian sectors are leading the Sensex rally?",
];

export default function Chat() {
  const chat = useChatWithAssistant();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 0,
      role: "assistant",
      content: "Hello! I'm TradeGenie, your AI assistant for Indian stock markets. I cover NSE and BSE stocks, Nifty 50, Sensex, and Indian sectoral trends. All prices are in \u20b9. What would you like to know?",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function sendMessage(text?: string) {
    const msg = (text ?? input).trim();
    if (!msg) return;
    setInput("");

    const userMsg: ChatMessage = {
      id: Date.now(),
      role: "user",
      content: msg,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    chat.mutate(
      { data: { message: msg } },
      {
        onSuccess: (res) => {
          setMessages((prev) => [
            ...prev,
            {
              id: Date.now() + 1,
              role: "assistant",
              content: res.reply,
              timestamp: res.timestamp,
            },
          ]);
        },
        onError: () => {
          setMessages((prev) => [
            ...prev,
            {
              id: Date.now() + 1,
              role: "assistant",
              content: "I apologize, but I encountered an error. Please try again.",
              timestamp: new Date().toISOString(),
            },
          ]);
        },
      }
    );
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function clearChat() {
    setMessages([
      {
        id: 0,
        role: "assistant",
        content: "Chat cleared. How can I help you today?",
        timestamp: new Date().toISOString(),
      },
    ]);
  }

  return (
    <div className="flex flex-col h-screen md:h-[calc(100vh-0px)] max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-4 md:px-6 py-4 border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-semibold text-foreground text-sm">TradeGenie AI</h1>
            <p className="text-xs text-green-500 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block" />
              Online
            </p>
          </div>
        </div>
        <button
          data-testid="button-clear-chat"
          onClick={clearChat}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          title="Clear chat"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            data-testid={`message-${msg.role}-${msg.id}`}
            className={cn("flex gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row")}
          >
            <div className={cn(
              "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-1",
              msg.role === "assistant" ? "bg-primary/10" : "bg-secondary"
            )}>
              {msg.role === "assistant"
                ? <Bot className="w-3.5 h-3.5 text-primary" />
                : <User className="w-3.5 h-3.5 text-secondary-foreground" />
              }
            </div>
            <div className={cn("max-w-[80%] space-y-1", msg.role === "user" ? "items-end" : "items-start")}>
              <div className={cn(
                "rounded-2xl px-4 py-3 text-sm leading-relaxed",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-tr-sm"
                  : "bg-card border border-card-border text-foreground rounded-tl-sm"
              )}>
                {msg.content}
              </div>
              <div className={cn("text-[10px] text-muted-foreground px-1", msg.role === "user" ? "text-right" : "text-left")}>
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
          </div>
        ))}

        {chat.isPending && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
              <Bot className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="bg-card border border-card-border rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1 items-center h-4">
                <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick prompts */}
      {messages.length <= 1 && (
        <div className="px-4 md:px-6 pb-2 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              data-testid={`quick-prompt-${prompt.slice(0, 10)}`}
              onClick={() => sendMessage(prompt)}
              className="text-xs px-3 py-1.5 bg-card border border-card-border rounded-full text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="px-4 md:px-6 py-4 border-t border-border shrink-0">
        <div className="flex gap-2 items-end">
          <Textarea
            ref={inputRef}
            data-testid="input-chat"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about stocks, strategies, or market trends... (Enter to send)"
            className="flex-1 min-h-[44px] max-h-32 resize-none text-sm"
            rows={1}
          />
          <Button
            data-testid="button-send"
            onClick={() => sendMessage()}
            disabled={chat.isPending || !input.trim()}
            size="icon"
            className="h-11 w-11 shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground mt-2 text-center">
          TradeGenie AI provides information for educational purposes only. Not financial advice.
        </p>
      </div>
    </div>
  );
}
