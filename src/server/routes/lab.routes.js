import express from "express";
import logger from "../utils/logger.js";
import labService from "../services/lab.service.js";
import { requirePlayer } from "./requirePlayer.js";

export function createLabRouter(secret) {
  const router = express.Router();
  router.use("/api/lab", requirePlayer(secret));

  function handle(action) {
    return async (req, res) => {
      res.set("Cache-Control", "no-store");
      try {
        const result = await action(req.playerId, req.body || {});
        res.status(result.success ? 200 : 400).json(result);
      } catch (err) {
        logger.err("LAB", req.path, err);
        res.status(500).json({ success: false, message: "Phòng nghiên cứu tạm gián đoạn. Hãy thử lại." });
      }
    };
  }

  router.get("/api/lab/quiz/info", handle(id => labService.quizInfo(id)));
  router.get("/api/lab/quiz/start", handle(id => labService.startQuizSprint(id)));
  router.post("/api/lab/quiz/answer", handle((id, body) => labService.answerQuiz(id, body)));
  router.post("/api/lab/quiz/submit", handle((id, body) => labService.submitQuizSprint(id, body)));
  router.get("/api/lab/codex", handle(id => labService.getCodex(id)));
  router.post("/api/lab/codex/claim", handle((id, body) => labService.claimCodexReward(id, body.reward_key)));
  router.get("/api/lab/buffs", handle(id => labService.getLabBuffs(id)));
  router.post("/api/lab/buffs/craft", handle((id, body) => labService.craftLabBuff(id, body.buff_key)));
  return router;
}
