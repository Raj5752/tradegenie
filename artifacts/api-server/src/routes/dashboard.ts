import { Router, type IRouter } from "express";
import { db, watchlistTable, alertsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId!;

  const [watchlistItems, alertItems] = await Promise.all([
    db.select().from(watchlistTable).where(eq(watchlistTable.userId, userId)),
    db.select().from(alertsTable).where(eq(alertsTable.userId, userId)),
  ]);

  const activeAlerts = alertItems.filter((a) => a.isActive && !a.triggeredAt);
  const triggeredAlerts = alertItems.filter((a) => a.triggeredAt != null);

  res.json({
    watchlistCount: watchlistItems.length,
    activeAlertsCount: activeAlerts.length,
    triggeredAlertsCount: triggeredAlerts.length,
    topGainer: null,
    topLoser: null,
  });
});

const MARKET_MOVERS = [
  { symbol: "AAPL", name: "Apple Inc.", price: 189.84, changePercent: 1.24, direction: "up" },
  { symbol: "MSFT", name: "Microsoft Corp.", price: 415.32, changePercent: 0.87, direction: "up" },
  { symbol: "NVDA", name: "NVIDIA Corp.", price: 875.4, changePercent: 3.21, direction: "up" },
  { symbol: "TSLA", name: "Tesla Inc.", price: 245.18, changePercent: -2.14, direction: "down" },
  { symbol: "META", name: "Meta Platforms", price: 523.91, changePercent: 1.56, direction: "up" },
  { symbol: "AMZN", name: "Amazon.com Inc.", price: 192.44, changePercent: -0.72, direction: "down" },
  { symbol: "GOOGL", name: "Alphabet Inc.", price: 178.02, changePercent: 0.44, direction: "up" },
  { symbol: "BTC-USD", name: "Bitcoin", price: 67500.0, changePercent: 2.45, direction: "up" },
];

router.get("/dashboard/market-movers", requireAuth, async (_req, res): Promise<void> => {
  res.json(MARKET_MOVERS);
});

export default router;
