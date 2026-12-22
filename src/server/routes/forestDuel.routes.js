import express from "express";
import jwt from "jsonwebtoken";
import { createForestDuelService } from "../services/forestDuel.service.js";

export function createForestDuelRouter(secret, service = createForestDuelService()) {
  const router = express.Router();
  const prefix = "/api/forest-duel";
  service.ensureSchema().catch(error => console.error("Forest duel schema error", error));
  service.startClock();

  router.use(prefix, (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      const header = String(req.headers.authorization || "");
      const claims = jwt.verify(header.startsWith("Bearer ") ? header.slice(7) : "", secret);
      req.forestUserId = Number(claims.id);
      if (!Number.isSafeInteger(req.forestUserId) || req.forestUserId < 1) throw new Error();
    } catch {
      return res.status(401).json({ message: "Vui lòng đăng nhập để vào Thế Cờ Hôm Nay." });
    }
    next();
  });

  const respond = work => async (req, res) => {
    try {
      const { http = 200, ...data } = await work(req, req.forestUserId);
      res.status(http).json(data);
    } catch (error) {
      console.error("Forest duel request error", error);
      res.status(500).json({ message: "Chưa thể tải Thế Cờ Hôm Nay. Vui lòng thử lại." });
    }
  };
  router.get(prefix, respond((_, uid) => service.status(uid)));
  router.post(`${prefix}/queue`, respond((req, uid) => service.enqueue(uid, req.body?.stake)));
  router.post(`${prefix}/cancel`, respond((_, uid) => service.cancel(uid)));
  router.post(`${prefix}/move`, respond((req, uid) => {
    const input = req.body;
    if (!input || typeof input.id !== "string" || !/^[0-9a-f-]{36}$/i.test(input.id)
      || !Number.isSafeInteger(input.revision) || input.revision < 0) {
      return { http: 400, message: "Lượt gửi không hợp lệ." };
    }
    return service.move(uid, input.id, input);
  }));
  return router;
}
