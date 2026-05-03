import { Router, type IRouter } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { GetQuoteParams, SearchSymbolsQueryParams, GetPriceHistoryParams, GetPriceHistoryQueryParams } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();
const AV_KEY = process.env.ALPHA_VANTAGE_KEY ?? "";
const AV_BASE = "https://www.alphavantage.co/query";

async function avFetch(params: Record<string, string>) {
  const url = new URL(AV_BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("apikey", AV_KEY);
  const res = await fetch(url.toString());
  return res.json();
}

router.get("/market/quote/:symbol", requireAuth, async (req, res): Promise<void> => {
  const params = GetQuoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const symbol = params.data.symbol.toUpperCase();
  try {
    const data = await avFetch({ function: "GLOBAL_QUOTE", symbol });
    const q = data["Global Quote"];
    if (!q || !q["05. price"]) {
      res.status(404).json({ error: "Symbol not found or API limit reached" });
      return;
    }
    res.json({
      symbol,
      price: parseFloat(q["05. price"]),
      change: parseFloat(q["09. change"]),
      changePercent: parseFloat(q["10. change percent"].replace("%", "")),
      open: parseFloat(q["02. open"]),
      high: parseFloat(q["03. high"]),
      low: parseFloat(q["04. low"]),
      volume: parseInt(q["06. volume"]),
      latestTradingDay: q["07. latest trading day"],
    });
  } catch (err) {
    logger.error({ err }, "Failed to fetch quote");
    res.status(500).json({ error: "Failed to fetch market data" });
  }
});

router.get("/market/search", requireAuth, async (req, res): Promise<void> => {
  const query = SearchSymbolsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  try {
    const data = await avFetch({ function: "SYMBOL_SEARCH", keywords: query.data.q });
    const matches = data["bestMatches"] ?? [];
    res.json(
      matches.slice(0, 10).map((m: Record<string, string>) => ({
        symbol: m["1. symbol"],
        name: m["2. name"],
        type: m["3. type"],
        region: m["4. region"],
      }))
    );
  } catch (err) {
    logger.error({ err }, "Failed to search symbols");
    res.status(500).json({ error: "Failed to search symbols" });
  }
});

router.get("/market/history/:symbol", requireAuth, async (req, res): Promise<void> => {
  const pathParams = GetPriceHistoryParams.safeParse(req.params);
  if (!pathParams.success) {
    res.status(400).json({ error: pathParams.error.message });
    return;
  }
  const queryParams = GetPriceHistoryQueryParams.safeParse(req.query);
  const symbol = pathParams.data.symbol.toUpperCase();
  const interval = queryParams.success ? queryParams.data.interval : "daily";

  try {
    let data: Record<string, unknown>;
    let timeSeriesKey: string;

    if (interval === "intraday") {
      data = await avFetch({ function: "TIME_SERIES_INTRADAY", symbol, interval: "60min", outputsize: "compact" });
      timeSeriesKey = "Time Series (60min)";
    } else {
      data = await avFetch({ function: "TIME_SERIES_DAILY", symbol, outputsize: "compact" });
      timeSeriesKey = "Time Series (Daily)";
    }

    const timeSeries = data[timeSeriesKey] as Record<string, Record<string, string>> | undefined;
    if (!timeSeries) {
      res.json([]);
      return;
    }

    const points = Object.entries(timeSeries)
      .slice(0, 90)
      .map(([date, vals]) => ({
        date,
        open: parseFloat(vals["1. open"]),
        high: parseFloat(vals["2. high"]),
        low: parseFloat(vals["3. low"]),
        close: parseFloat(vals["4. close"]),
        volume: parseInt(vals["5. volume"]),
      }))
      .reverse();

    res.json(points);
  } catch (err) {
    logger.error({ err }, "Failed to fetch price history");
    res.status(500).json({ error: "Failed to fetch price history" });
  }
});

export default router;
