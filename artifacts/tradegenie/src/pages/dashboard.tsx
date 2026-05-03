import {
  useGetDashboardSummary,
  useGetMarketMovers,
  useChatWithAssistant,
  getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";
import { useLocation, Link } from "wouter";
import { useState, useRef, useEffect } from "react";
import {
  Star, Bell, TrendingUp, TrendingDown, Send, MessageSquare, Activity, AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey() },
  });
  const { data: movers, isLoading: moversLoading } = useGetMarketMovers();
  const chat = useChatWithAssistant();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Hello! I'm TradeGenie, your AI assistant for Indian stock markets (NSE & BSE). Ask me anything about Nifty 50, Sensex, or any Indian stock." },
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function sendMessage() {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    chat.mutate(
      { data: { message: userMsg } },
      {
        onSuccess: (res) => {
          setMessages((prev) => [...prev, { role: "assistant", content: res.reply }]);
        },
        onError: () => {
          setMessages((prev) => [...prev, { role: "assistant", content: "Sorry, I encountered an error. Please try again." }]);
        },
      }
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Your trading overview at a glance</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {summaryLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-card border border-card-border rounded-xl p-4">
              <Skeleton className="h-4 w-24 mb-3" />
              <Skeleton className="h-8 w-16" />
            </div>
          ))
        ) : (
          <>
            <div
              data-testid="stat-watchlist"
              onClick={() => setLocation("/watchlist")}
              className="bg-card border border-card-border rounded-xl p-4 cursor-pointer hover:border-primary/50 transition-colors group"
            >
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
                <Star className="w-4 h-4" />
                <span>Watchlist</span>
              </div>
              <div className="text-3xl font-bold text-foreground font-mono">{summary?.watchlistCount ?? 0}</div>
              <div className="text-xs text-muted-foreground mt-1">symbols tracked</div>
            </div>

            <div
              data-testid="stat-active-alerts"
              onClick={() => setLocation("/alerts")}
              className="bg-card border border-card-border rounded-xl p-4 cursor-pointer hover:border-primary/50 transition-colors"
            >
              <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
                <Bell className="w-4 h-4" />
                <span>Active Alerts</span>
              </div>
              <div className="text-3xl font-bold text-foreground font-mono">{summary?.activeAlertsCount ?? 0}</div>
              <div className="text-xs text-muted-foreground mt-1">price alerts watching</div>
            </div>

            <div
              data-testid="stat-triggered-alerts"
              onClick={() => setLocation("/alerts")}
              className="bg-card border border-card-border rounded-xl p-4 cursor-pointer hover:border-primary/50 transition-colors"
            >
              <div className="flex items-center gap-2 text-sm mb-2 text-yellow-500">
                <AlertTriangle className="w-4 h-4" />
                <span>Triggered</span>
              </div>
              <div className="text-3xl font-bold text-foreground font-mono">{summary?.triggeredAlertsCount ?? 0}</div>
              <div className="text-xs text-muted-foreground mt-1">alerts fired</div>
            </div>
          </>
        )}
      </div>

      {/* Market Movers + Quick Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Market Movers */}
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-card-border">
            <Activity className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-foreground text-sm">Market Movers</h2>
          </div>
          <div className="divide-y divide-border">
            {moversLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-3">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))
              : movers?.map((m) => (
                  <div
                    key={m.symbol}
                    data-testid={`mover-${m.symbol}`}
                    onClick={() => setLocation(`/analyze/${m.symbol}`)}
                    className="flex items-center justify-between px-4 py-3 hover:bg-muted/40 cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground font-mono">{m.symbol}</span>
                        <span className="text-xs text-muted-foreground truncate max-w-[120px]">{m.name}</span>
                      </div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">₹{m.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    </div>
                    <div className={cn("flex items-center gap-1 text-sm font-semibold font-mono", m.direction === "up" ? "gain" : "loss")}>
                      {m.direction === "up" ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                      {m.direction === "up" ? "+" : ""}{m.changePercent.toFixed(2)}%
                    </div>
                  </div>
                ))}
          </div>
        </div>

        {/* Quick Chat */}
        <div className="bg-card border border-card-border rounded-xl overflow-hidden flex flex-col" style={{ minHeight: 360 }}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-card-border">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-primary" />
              <h2 className="font-semibold text-foreground text-sm">AI Assistant</h2>
            </div>
            <Link href="/chat">
              <span className="text-xs text-primary hover:underline cursor-pointer">Full chat</span>
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  )}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {chat.isPending && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-xl px-3 py-2 text-sm text-muted-foreground animate-pulse">Thinking...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="px-4 py-3 border-t border-card-border flex gap-2">
            <Input
              data-testid="input-chat-message"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder="Ask about any stock or market..."
              className="flex-1 text-sm"
            />
            <Button
              data-testid="button-send-chat"
              size="icon"
              onClick={sendMessage}
              disabled={chat.isPending || !input.trim()}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
