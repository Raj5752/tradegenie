import {
  useGetWatchlist,
  useAddToWatchlist,
  useRemoveFromWatchlist,
  useSearchSymbols,
  useGetQuote,
  getGetWatchlistQueryKey,
  getGetQuoteQueryKey,
  getSearchSymbolsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation } from "wouter";
import { Star, Trash2, Search, TrendingUp, TrendingDown, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const POPULAR_INDIAN_STOCKS = [
  { symbol: "RELIANCE.BSE", name: "Reliance Industries" },
  { symbol: "TCS.BSE", name: "Tata Consultancy Services" },
  { symbol: "INFY.BSE", name: "Infosys Ltd." },
  { symbol: "HDFCBANK.BSE", name: "HDFC Bank" },
  { symbol: "WIPRO.BSE", name: "Wipro Ltd." },
  { symbol: "TATAMOTORS.BSE", name: "Tata Motors" },
  { symbol: "ADANIENT.BSE", name: "Adani Enterprises" },
  { symbol: "ICICIBANK.BSE", name: "ICICI Bank" },
  { symbol: "SBIN.BSE", name: "State Bank of India" },
  { symbol: "BAJFINANCE.BSE", name: "Bajaj Finance" },
];

function QuoteCell({ symbol }: { symbol: string }) {
  const { data, isLoading } = useGetQuote(symbol, {
    query: { queryKey: getGetQuoteQueryKey(symbol) },
  });
  if (isLoading) return <Skeleton className="h-4 w-24" />;
  if (!data) return <span className="text-muted-foreground text-xs">N/A</span>;
  return (
    <div className="text-right">
      <div className="font-semibold font-mono text-sm">₹{data.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
      <div className={cn("text-xs font-mono flex items-center justify-end gap-0.5", data.changePercent >= 0 ? "gain" : "loss")}>
        {data.changePercent >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        {data.changePercent >= 0 ? "+" : ""}{data.changePercent.toFixed(2)}%
      </div>
    </div>
  );
}

export default function Watchlist() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: watchlist, isLoading } = useGetWatchlist({
    query: { queryKey: getGetWatchlistQueryKey() },
  });
  const addToWatchlist = useAddToWatchlist();
  const removeFromWatchlist = useRemoveFromWatchlist();

  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [debouncedQ, setDebouncedQ] = useState("");

  const { data: searchResults, isLoading: searching } = useSearchSymbols(
    { q: debouncedQ },
    { query: { enabled: debouncedQ.length >= 2, queryKey: getSearchSymbolsQueryKey({ q: debouncedQ }) } }
  );

  let searchTimeout: ReturnType<typeof setTimeout>;
  function handleSearchChange(val: string) {
    setSearchQuery(val);
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => setDebouncedQ(val), 400);
  }

  function addSymbol(symbol: string, name: string, type: string) {
    addToWatchlist.mutate({ data: { symbol, name, type } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
        setShowSearch(false);
        setSearchQuery("");
        setDebouncedQ("");
      },
    });
  }

  function removeSymbol(id: number) {
    removeFromWatchlist.mutate({ id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() }),
    });
  }

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Watchlist</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Track NSE &amp; BSE stocks</p>
        </div>
        <Button
          data-testid="button-add-symbol"
          onClick={() => setShowSearch(!showSearch)}
          size="sm"
          className="gap-1.5"
        >
          {showSearch ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showSearch ? "Cancel" : "Add Symbol"}
        </Button>
      </div>

      {/* Search panel */}
      {showSearch && (
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                data-testid="input-symbol-search"
                className="pl-9"
                placeholder="Search Indian stocks (e.g. RELIANCE.BSE, TCS.NSE)..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          {debouncedQ.length >= 2 && (
            <div className="border-t border-card-border divide-y divide-border max-h-64 overflow-y-auto">
              {searching ? (
                <div className="px-4 py-3 text-sm text-muted-foreground">Searching...</div>
              ) : !searchResults?.length ? (
                <div className="px-4 py-3 text-sm text-muted-foreground">No results found</div>
              ) : (
                searchResults.map((r) => {
                  const alreadyAdded = watchlist?.some((w) => w.symbol === r.symbol);
                  return (
                    <div
                      key={r.symbol}
                      data-testid={`search-result-${r.symbol}`}
                      className="flex items-center justify-between px-4 py-3 hover:bg-muted/40 transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-sm font-mono">{r.symbol}</div>
                        <div className="text-xs text-muted-foreground">{r.name} • {r.region}</div>
                      </div>
                      <Button
                        size="sm"
                        variant={alreadyAdded ? "secondary" : "default"}
                        disabled={alreadyAdded || addToWatchlist.isPending}
                        onClick={() => !alreadyAdded && addSymbol(r.symbol, r.name, r.type)}
                        data-testid={`button-add-${r.symbol}`}
                      >
                        {alreadyAdded ? "Added" : "Add"}
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* Watchlist table */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        ) : !watchlist?.length ? (
          <div className="flex flex-col items-center justify-center py-12 text-center px-4">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <Star className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="text-sm font-medium text-foreground">No stocks yet</h3>
            <p className="text-xs text-muted-foreground mt-1 mb-5">Add popular Indian stocks to get started</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {POPULAR_INDIAN_STOCKS.map((s) => (
                <button
                  key={s.symbol}
                  onClick={() => addSymbol(s.symbol, s.name, "Equity")}
                  className="text-xs px-3 py-1.5 bg-card border border-card-border rounded-full hover:border-primary/60 hover:text-primary transition-colors font-mono"
                >
                  {s.symbol.replace(".BSE", "")}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {watchlist.map((item) => (
              <div
                key={item.id}
                data-testid={`watchlist-item-${item.symbol}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors"
              >
                <div
                  className="flex-1 cursor-pointer"
                  onClick={() => setLocation(`/analyze/${item.symbol}`)}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm font-mono text-foreground">{item.symbol}</span>
                    <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{item.type}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 truncate max-w-xs">{item.name}</div>
                </div>
                <div className="flex items-center gap-4">
                  <QuoteCell symbol={item.symbol} />
                  <button
                    data-testid={`button-remove-${item.symbol}`}
                    onClick={() => removeSymbol(item.id)}
                    className="text-muted-foreground hover:text-destructive transition-colors p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
