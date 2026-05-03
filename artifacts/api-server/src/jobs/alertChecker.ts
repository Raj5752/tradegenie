import { db, alertsTable } from "@workspace/db";
import { eq, and, isNull } from "drizzle-orm";
import { logger } from "../lib/logger";

const AV_KEY = process.env.ALPHA_VANTAGE_KEY ?? "";
const AV_BASE = "https://www.alphavantage.co/query";
const CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

async function fetchPrice(symbol: string): Promise<number | null> {
  try {
    const url = new URL(AV_BASE);
    url.searchParams.set("function", "GLOBAL_QUOTE");
    url.searchParams.set("symbol", symbol);
    url.searchParams.set("apikey", AV_KEY);
    const res = await fetch(url.toString());
    const data = await res.json() as Record<string, Record<string, string>>;
    const q = data["Global Quote"];
    if (!q || !q["05. price"]) return null;
    return parseFloat(q["05. price"]);
  } catch (err) {
    logger.warn({ err, symbol }, "Failed to fetch price for alert check");
    return null;
  }
}

async function runAlertCheck() {
  logger.info("Alert checker: starting run");

  // Fetch all active, non-triggered alerts
  const activeAlerts = await db
    .select()
    .from(alertsTable)
    .where(and(eq(alertsTable.isActive, true), isNull(alertsTable.triggeredAt)));

  if (activeAlerts.length === 0) {
    logger.info("Alert checker: no active alerts");
    return;
  }

  // Group by symbol to minimise API calls
  const symbolMap = new Map<string, typeof activeAlerts>();
  for (const alert of activeAlerts) {
    const list = symbolMap.get(alert.symbol) ?? [];
    list.push(alert);
    symbolMap.set(alert.symbol, list);
  }

  logger.info({ symbols: symbolMap.size, alerts: activeAlerts.length }, "Alert checker: checking symbols");

  let triggered = 0;

  for (const [symbol, alerts] of symbolMap.entries()) {
    const price = await fetchPrice(symbol);
    if (price === null) {
      logger.warn({ symbol }, "Alert checker: could not fetch price, skipping");
      continue;
    }

    logger.debug({ symbol, price }, "Alert checker: fetched price");

    for (const alert of alerts) {
      const hit =
        (alert.condition === "above" && price >= alert.targetPrice) ||
        (alert.condition === "below" && price <= alert.targetPrice);

      if (hit) {
        await db
          .update(alertsTable)
          .set({ triggeredAt: new Date(), isActive: false })
          .where(eq(alertsTable.id, alert.id));

        logger.info(
          { alertId: alert.id, symbol, condition: alert.condition, targetPrice: alert.targetPrice, currentPrice: price },
          "Alert checker: alert triggered"
        );
        triggered++;
      }
    }

    // Small delay between symbol fetches to respect API rate limits
    await new Promise((r) => setTimeout(r, 300));
  }

  logger.info({ triggered }, "Alert checker: run complete");
}

export function startAlertChecker() {
  // Run immediately on startup, then on interval
  runAlertCheck().catch((err) => logger.error({ err }, "Alert checker: run failed"));

  const interval = setInterval(() => {
    runAlertCheck().catch((err) => logger.error({ err }, "Alert checker: run failed"));
  }, CHECK_INTERVAL_MS);

  // Prevent the interval from keeping Node alive on shutdown
  interval.unref();

  logger.info({ intervalMs: CHECK_INTERVAL_MS }, "Alert checker: started");
}
