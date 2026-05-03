import {
  useAnalyzeSymbol,
  useGetQuote,
  useGetPriceHistory,
  useAddToWatchlist,
  useGetWatchlist,
  getAnalyzeSymbolQueryKey,
  getGetQuoteQueryKey,
  getGetPriceHistoryQueryKey,
  getGetWatchlistQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import {
  TrendingUp, TrendingDown, Star, StarOff, ArrowLeft, RefreshCw,
  Target, Shield, AlertTriangle, CheckCircle2, XCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function Analyze() {
  const params = useParams<{ symbol: string }>();
  const symbol = params.symbol?.toUpperCase() ?? "";
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: quote, isLoading: quoteLoading } = useGetQuote(symbol, {
    query: { enabled: !!symbol, queryKey: getGetQuoteQueryKey(symbol) },
  });
  const { data: analysis, isLoading: analysisLoading, refetch } = useAnalyzeSymbol(symbol, {
    query: { enabled: !!symbol, queryKey: getAnalyzeSymbolQueryKey(symbol) },
  });
  const { data: history, isLoading: historyLoading } = useGetPriceHistory(symbol, undefined, {
    query: { enabled: !!symbol, queryKey: getGetPriceHistoryQueryKey(symbol, undefined) },
  });
  const { data: watchlist } = useGetWatchlist({
    query: { queryKey: getGetWatchlistQueryKey() },
  });
  const addToWatchlist = useAddToWatchlist();
  const isWatched = watchlist?.some((w) => w.symbol === symbol);

  function handleAddToWatchlist() {
    addToWatchlist.mutate(
      { data: { symbol, name: symbol, type: "stock" } },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() }) }
    );
  }

  const recommendationColor = {
    BUY: "text-green-500",
    SELL: "text-red-500",
    HOLD: "text-yellow-500",
  }[analysis?.recommendation ?? "HOLD"] ?? "text-muted-foreground";

  const recommendationBg = {
    BUY: "bg-green-500/10 border-green-500/20",
    SELL: "bg-red-500/10 border-red-500/20",
    HOLD: "bg-yellow-500/10 border-yellow-500/20",
  }[analysis?.recommendation ?? "HOLD"] ?? "bg-muted";

  const riskColor = {
    LOW: "text-green-500",
    MEDIUM: "text-yellow-500",
    HIGH: "text-red-500",
  }[analysis?.riskLevel ?? "MEDIUM"] ?? "text-muted-foreground";

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setLocation("/watchlist")}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono">{symbol}</h1>
            {!quoteLoading && quote && (
              <div className={cn("flex items-center gap-1 text-sm font-semibold font-mono", quote.changePercent >= 0 ? "gain" : "loss")}>
                {quote.changePercent >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                {quote.changePercent >= 0 ? "+" : ""}{quote.changePercent.toFixed(2)}%
              </div>
            )}
          </div>
          {quoteLoading ? (
            <Skeleton className="h-4 w-24 mt-1" />
          ) : quote ? (
            <div className="text-sm text-muted-foreground">
              ₹{quote.price.toLocaleString("en-IN", { minimumFractionDigits: 2 })} • Vol {(quote.volume / 1000000).toFixed(2)}M
            </div>
          ) : null}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => !isWatched && handleAddToWatchlist()}
          disabled={isWatched || addToWatchlist.isPending}
          data-testid="button-watch-symbol"
          className="gap-1.5"
        >
          {isWatched ? <Star className="w-4 h-4 fill-primary text-primary" /> : <StarOff className="w-4 h-4" />}
          {isWatched ? "Watching" : "Watch"}
        </Button>
      </div>

      {/* Price stats */}
      {!quoteLoading && quote && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Open", value: `₹${quote.open.toLocaleString("en-IN", { minimumFractionDigits: 2 })}` },
            { label: "High", value: `₹${quote.high.toLocaleString("en-IN", { minimumFractionDigits: 2 })}` },
            { label: "Low", value: `₹${quote.low.toLocaleString("en-IN", { minimumFractionDigits: 2 })}` },
            { label: "Volume", value: `${(quote.volume / 1000000).toFixed(2)}M` },
          ].map((stat) => (
            <div key={stat.label} className="bg-card border border-card-border rounded-lg p-3">
              <div className="text-xs text-muted-foreground">{stat.label}</div>
              <div className="font-semibold font-mono mt-1 text-sm">{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Price chart */}
      <div className="bg-card border border-card-border rounded-xl p-4">
        <h2 className="text-sm font-semibold text-foreground mb-4">Price History (90 days)</h2>
        {historyLoading ? (
          <div className="h-48 flex items-center justify-center">
            <Skeleton className="w-full h-full rounded-lg" />
          </div>
        ) : !history?.length ? (
          <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No historical data available</div>
        ) : (
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={(v) => v.slice(5)}
                  interval="preserveStartEnd"
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  domain={["auto", "auto"]}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: 12,
                  }}
                  formatter={(v: number) => [`₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, "Close"]}
                />
                <Line
                  type="monotone"
                  dataKey="close"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* AI Analysis */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-card-border">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary/20 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-primary" />
            </div>
            <h2 className="font-semibold text-sm text-foreground">AI Analysis</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => refetch()}
            data-testid="button-refresh-analysis"
            className="gap-1.5 text-xs"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", analysisLoading && "animate-spin")} />
            Refresh
          </Button>
        </div>

        {analysisLoading ? (
          <div className="p-5 space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : !analysis ? (
          <div className="p-5 text-sm text-muted-foreground text-center py-10">Analysis unavailable</div>
        ) : (
          <div className="p-5 space-y-5">
            {/* Recommendation + Confidence */}
            <div className="flex items-start gap-4">
              <div className={cn("border rounded-xl px-5 py-4 text-center min-w-[100px]", recommendationBg)}>
                <div className={cn("text-2xl font-black tracking-tight", recommendationColor)}>
                  {analysis.recommendation}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Signal</div>
              </div>
              <div className="flex-1 space-y-2">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Confidence</span>
                    <span className={cn("font-semibold font-mono", recommendationColor)}>{analysis.confidence}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all", analysis.recommendation === "BUY" ? "bg-green-500" : analysis.recommendation === "SELL" ? "bg-red-500" : "bg-yellow-500")}
                      style={{ width: `${analysis.confidence}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <Shield className={cn("w-3.5 h-3.5", riskColor)} />
                    <span className={cn("text-xs font-medium", riskColor)}>{analysis.riskLevel} Risk</span>
                  </div>
                  {analysis.priceTarget && (
                    <div className="flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Target: <span className="font-mono font-semibold text-foreground">₹{analysis.priceTarget.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span></span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Reasoning */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Analysis</div>
              <p className="text-sm text-foreground leading-relaxed">{analysis.reasoning}</p>
            </div>

            {/* Key factors */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Key Factors</div>
              <div className="space-y-2">
                {analysis.keyFactors.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-[10px] font-bold text-primary">{i + 1}</span>
                    </div>
                    <span className="text-foreground">{f}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-xs text-muted-foreground">
              Generated {new Date(analysis.generatedAt).toLocaleString()} • AI analysis is for informational purposes only
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
