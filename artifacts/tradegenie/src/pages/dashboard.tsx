import {
  useGetMarketMovers,
  useChatWithAssistant,
} from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useState, useRef, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Send,
  MessageSquare,
  Activity,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { LanguageSelector } from "@/components/language-selector";
import { type AILanguage } from "@/lib/language";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const MARKET_INDICES = [
  { name: "Nifty 50", value: 22541.65, change: 126.8, changePercent: 0.57 },
  { name: "Sensex", value: 74218.12, change: 342.41, changePercent: 0.46 },
];

const TOP_STOCKS = [
  { symbol: "RELIANCE", name: "Reliance Industries", price: 2891.5, changePercent: 1.42 },
  { symbol: "TCS", name: "Tata Consultancy Services", price: 3812.3, changePercent: 0.78 },
  { symbol: "HDFCBANK", name: "HDFC Bank", price: 1723.4, changePercent: 1.15 },
  { symbol: "INFY", name: "Infosys Ltd.", price: 1784.6, changePercent: -0.93 },
];

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [language, setLanguage] = useState<AILanguage>("en");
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
      { data: { message: userMsg, language } as never },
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
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6 pb-24">
      <div className="flex items-start md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Live Indian market overview</p>
        </div>
        <LanguageSelector value={language} onChange={setLanguage} />
      </div>

      <section className="bg-card border border-card-border rounded-2xl p-4 md:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Indian Market</h2>
            <p className="text-xs text-muted-foreground">Nifty 50, Sensex and top stocks</p>
          </div>
          <div className="text-xs text-muted-foreground">Live</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MARKET_INDICES.map((item) => (
            <div key={item.name} className="rounded-2xl border border-card-border bg-muted/40 p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div className="text-sm font-semibold text-foreground">{item.name}</div>
                  <div className="text-xs text-muted-foreground">Index</div>
                </div>
                <div className={cn("flex items-center gap-1 text-sm font-semibold", item.changePercent >= 0 ? "gain" : "loss")}>
                  {item.changePercent >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {item.changePercent.toFixed(2)}%
                </div>
              </div>
              <div className="text-3xl font-bold text-foreground font-mono">₹{item.value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div className="text-xs text-muted-foreground mt-1">{item.change >= 0 ? "+" : ""}₹{item.change.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {TOP_STOCKS.map((stock) => (
            <button
              key={stock.symbol}
              onClick={() => setLocation(`/analyze/${stock.symbol}.BSE`)}
              className="text-left rounded-2xl border border-card-border bg-background p-4 hover:border-primary/50 transition-colors"
            >
              <div className="text-xs text-muted-foreground">{stock.symbol}</div>
              <div className="font-semibold text-foreground text-sm mt-1 truncate">{stock.name}</div>
              <div className="text-lg font-bold text-foreground mt-2 font-mono">₹{stock.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div className={cn("text-xs mt-1 font-semibold", stock.changePercent >= 0 ? "gain" : "loss")}>
                {stock.changePercent >= 0 ? "+" : ""}{stock.changePercent.toFixed(2)}%
              </div>
            </button>
          ))}
        </div>
      </section>

      <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-card-border">
          <Activity className="w-4 h-4 text-primary" />
          <h2 className="font-semibold text-foreground text-sm">Market Movers</h2>
        </div>
        <div className="divide-y divide-border">
          {moversLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-4">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))
            : movers?.map((m) => (
                <div key={m.symbol} data-testid={`mover-${m.symbol}`} onClick={() => setLocation(`/analyze/${m.symbol}`)} className="flex items-center justify-between px-4 py-4 hover:bg-muted/40 cursor-pointer transition-colors">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-foreground font-mono">{m.symbol}</span>
                      <span className="text-xs text-muted-foreground truncate max-w-[140px]">{m.name}</span>
                    </div>
                    <div className="text-lg font-bold text-foreground mt-1 font-mono">₹{m.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  </div>
                  <div className={cn("flex items-center gap-1 text-sm font-semibold font-mono", m.direction === "up" ? "gain" : "loss")}>
                    {m.direction === "up" ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    {m.direction === "up" ? "+" : ""}{m.changePercent.toFixed(2)}%
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </div>
                </div>
              ))}
        </div>
      </div>

      <div className="bg-card border border-card-border rounded-2xl overflow-hidden flex flex-col" style={{ minHeight: 360 }}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-card-border">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-foreground text-sm">AI Assistant</h2>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSelector value={language} onChange={setLanguage} />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg, i) => (
            <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed", msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>{msg.content}</div>
            </div>
          ))}
          {chat.isPending && <div className="flex justify-start"><div className="bg-muted rounded-xl px-3 py-2 text-sm text-muted-foreground animate-pulse">Thinking...</div></div>}
          <div ref={messagesEndRef} />
        </div>

        <div className="px-4 py-3 border-t border-card-border flex gap-2">
          <Input data-testid="input-chat-message" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()} placeholder="Ask about any stock or market..." className="flex-1 text-sm" />
          <Button data-testid="button-send-chat" size="icon" onClick={sendMessage} disabled={chat.isPending || !input.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
