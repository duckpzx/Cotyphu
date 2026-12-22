import jwt from "jsonwebtoken";

// Only the retired demo route signed player sessions with both of these fields.
export function isLegacyDemoSession(claims) {
  return typeof claims?.username === "string" && typeof claims?.name === "string" && !claims.role;
}

export function requirePlayer(secret) {
  return (req, res, next) => {
    const token = req.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    try {
      const claims = jwt.verify(token, secret);
      const id = Number(claims.id);
      if (Number.isSafeInteger(id) && id > 0 && !isLegacyDemoSession(claims)) {
        req.playerId = id;
        return next();
      }
    } catch {
      // Phiên đã hết hạn hoặc chữ ký không hợp lệ.
    }
    return res.status(401).json({ success: false, message: "Vui lòng đăng nhập lại để tiếp tục." });
  };
}
