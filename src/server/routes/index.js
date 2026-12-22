// =============================================================================
// src/server/routes/index.js — Central HTTP Router Registry
// =============================================================================
import { createAuthPublicRouter } from "./auth.routes.js";
import { createPaymentRouter } from "./payment.routes.js";
import { createSupportRouter } from "./support.routes.js";
import { createTarotRouter } from "./tarot.routes.js";
import { createShopRouter } from "./shop.routes.js";
import { createRankingRouter } from "./ranking.routes.js";
import { createLabRouter } from "./lab.routes.js";
import { createVipRouter } from "./vip.routes.js";
import { isQuickDuelEnabled } from "../game/quickDuel.js";
import { QUICK_DUEL } from "../../shared/quickDuelRules.js";
import { createDailyPuzzleRouter } from "./dailyPuzzle.routes.js";
import { createForestDuelRouter } from "./forestDuel.routes.js";

export function mountHttpRoutes(app, ctx) {
  app.get("/api/quick-duel", (_req, res) => res.json({ enabled: isQuickDuelEnabled(), ...QUICK_DUEL }));
  app.use(createAuthPublicRouter(ctx));
  app.use(createPaymentRouter(ctx));
  app.use(createSupportRouter(ctx));
  app.use(createTarotRouter(ctx.SECRET));
  app.use(createShopRouter());
  app.use(createRankingRouter(ctx.SECRET));
  app.use(createLabRouter(ctx.SECRET));
  app.use(createDailyPuzzleRouter(ctx.SECRET));
  app.use(createForestDuelRouter(ctx.SECRET));
  app.use("/api/vip", createVipRouter());
}
