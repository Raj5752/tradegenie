import { Router, type IRouter } from "express";
import { db, watchlistTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";
import { AddToWatchlistBody, RemoveFromWatchlistParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/watchlist", requireAuth, async (req, res): Promise<void> => {
  const items = await db
    .select()
    .from(watchlistTable)
    .where(eq(watchlistTable.userId, req.userId!))
    .orderBy(watchlistTable.addedAt);
  res.json(items.map(i => ({ ...i, addedAt: i.addedAt.toISOString() })));
});

router.post("/watchlist", requireAuth, async (req, res): Promise<void> => {
  const parsed = AddToWatchlistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { symbol, name, type } = parsed.data;

  const [existing] = await db
    .select({ id: watchlistTable.id })
    .from(watchlistTable)
    .where(and(eq(watchlistTable.userId, req.userId!), eq(watchlistTable.symbol, symbol.toUpperCase())));
  if (existing) {
    res.status(409).json({ error: "Symbol already in watchlist" });
    return;
  }

  const [item] = await db
    .insert(watchlistTable)
    .values({ userId: req.userId!, symbol: symbol.toUpperCase(), name, type })
    .returning();
  res.status(201).json({ ...item, addedAt: item.addedAt.toISOString() });
});

router.delete("/watchlist/:id", requireAuth, async (req, res): Promise<void> => {
  const params = RemoveFromWatchlistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(watchlistTable)
    .where(and(eq(watchlistTable.id, params.data.id), eq(watchlistTable.userId, req.userId!)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Watchlist item not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
