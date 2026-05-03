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
  { symbol: "RELIANCE.BSE", name: "Reliance Industries", price: 2891.5, changePercent: 1.42, direction: "up" },
  { symbol: "TCS.BSE", name: "Tata Consultancy Services", price: 3812.3, changePercent: 0.78, direction: "up" },
  { symbol: "INFY.BSE", name: "Infosys Ltd.", price: 1784.6, changePercent: -0.93, direction: "down" },
  { symbol: "HDFCBANK.BSE", name: "HDFC Bank", price: 1723.4, changePercent: 1.15, direction: "up" },
  { symbol: "WIPRO.BSE", name: "Wipro Ltd.", price: 284.2, changePercent: -1.37, direction: "down" },
  { symbol: "TATAMOTORS.BSE", name: "Tata Motors", price: 803.75, changePercent: 2.61, direction: "up" },
  { symbol: "ADANIENT.BSE", name: "Adani Enterprises", price: 2435.9, changePercent: -1.84, direction: "down" },
  { symbol: "ICICIBANK.BSE", name: "ICICI Bank", price: 1248.6, changePercent: 0.63, direction: "up" },
];

router.get("/dashboard/market-movers", requireAuth, async (_req, res): Promise<void> => {
  res.json(MARKET_MOVERS);
});

export default router;
