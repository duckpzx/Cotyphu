import dotenv from "dotenv";
dotenv.config({ quiet: true });
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import userRepo from "../repositories/user.repo.js";

const SECRET = process.env.JWT_SECRET;
const BCRYPT_SALT_ROUNDS = 10;

function isBcryptHash(value) {
  return typeof value === "string" && /^\$2[aby]\$\d{2}\$/.test(value);
}

const userService = {

  async register(username, email, password) {
    const exist = await userRepo.findByUsername(username);

    if (exist) {
      return {
        success: false,
        message: "Tài khoản đã tồn tại"
      };
    }

    const hashedPassword = await bcrypt.hash(String(password ?? ""), BCRYPT_SALT_ROUNDS);

    const userId = await userRepo.register(
      username,
      email,
      hashedPassword
    );

    return {
      success: true,
      userId
    };
  },

  async login(username, password) {
    const user = await userRepo.findByUsername(username);

    if (!user) {
      return {
        success: false,
        message: "Sai tài khoản hoặc mật khẩu"
      };
    }

    const rawPassword = String(password ?? "");
    const storedPassword = String(user.password ?? "");
    let isMatched = false;

    if (isBcryptHash(storedPassword)) {
      isMatched = await bcrypt.compare(rawPassword, storedPassword);
    } else if (rawPassword === storedPassword) {
      // Tương thích ngược cho tài khoản cũ lưu plaintext -> tự động nâng cấp sang Bcrypt hash trong DB
      isMatched = true;
      try {
        const upgradedHash = await bcrypt.hash(rawPassword, BCRYPT_SALT_ROUNDS);
        await userRepo.updatePasswordHash(user.id, upgradedHash);
      } catch (err) {
        console.warn("[AUTH] Failed to auto-migrate plaintext password to bcrypt:", err?.message || err);
      }
    }

    if (!isMatched) {
      return {
        success: false,
        message: "Sai tài khoản hoặc mật khẩu"
      };
    }

    // Kiểm tra trạng thái khóa tài khoản (Ban)
    if (Number(user.is_banned) === 1) {
      const banUntil = user.banned_until ? new Date(user.banned_until) : null;
      if (!banUntil || banUntil.getTime() > Date.now()) {
        const untilStr = banUntil
          ? ` đến ${banUntil.toLocaleString("vi-VN")}`
          : " vĩnh viễn";
        return {
          success: false,
          banned: true,
          message: `Tài khoản đã bị khóa${untilStr}. Lý do: ${user.ban_reason || "Vi phạm quy định"}`
        };
      }
    }

    const result = await userRepo.buildLoginPayload(user);

    const token = jwt.sign(
      { id: user.id },
      SECRET,
      { expiresIn: process.env.JWT_EXPIRES }
    );

    return {
      success: true,
      token,
      ...result
    };

  },

  async getUserById(user_id) {
    return await userRepo.findById(user_id);
  }

};

export default userService;