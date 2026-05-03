import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import watchlistRouter from "./watchlist";
import alertsRouter from "./alerts";
import marketRouter from "./market";
import aiRouter from "./ai";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(watchlistRouter);
router.use(alertsRouter);
router.use(marketRouter);
router.use(aiRouter);
router.use(dashboardRouter);

export default router;
