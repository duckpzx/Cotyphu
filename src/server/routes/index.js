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

export function mountHttpRoutes(app, ctx) {
  app.use(createAuthPublicRouter(ctx));
  app.use(createPaymentRouter(ctx));
  app.use(createSupportRouter(ctx));
  app.use(createTarotRouter());
  app.use(createShopRouter());
  app.use(createRankingRouter());
  app.use(createLabRouter());
  app.use("/api/vip", createVipRouter());
}
