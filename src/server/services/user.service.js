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

/**
 * Kiểm tra mật khẩu nhập vào với giá trị lưu trong DB.
 * Hỗ trợ tương thích ngược cho tài khoản cũ lưu plaintext và tự động nâng cấp sang Bcrypt.
 */
async function verifyAndUpgradePassword(user, rawPassword) {
  const candidate = String(rawPassword ?? "");
  const stored = String(user.password ?? "");

  if (isBcryptHash(stored)) {
    return await bcrypt.compare(candidate, stored);
  }

  if (candidate !== stored) {
    return false;
  }

  try {
    const upgradedHash = await bcrypt.hash(candidate, BCRYPT_SALT_ROUNDS);
    await userRepo.updatePasswordHash(user.id, upgradedHash);
  } catch (err) {
    console.warn("[AUTH] Failed to auto-migrate plaintext password to bcrypt:", err?.message || err);
  }
  return true;
}

/**
 * Trả về thông tin khóa tài khoản đang có hiệu lực, hoặc null nếu không bị khóa / đã hết hạn.
 */
function getActiveBanInfo(user) {
  if (Number(user?.is_banned) !== 1) return null;
  const banUntil = user.banned_until ? new Date(user.banned_until) : null;
  if (banUntil && banUntil.getTime() <= Date.now()) return null;
  return {
    banUntil,
    reason: user.ban_reason || "Vi phạm quy định",
  };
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

  /**
   * Xác thực thông tin đăng nhập (username + password) dùng chung cho cả Game và Admin.
   * Không trả về trường password trong object user.
   */
  async authenticate(username, password) {
    if (!username || !password) {
      return {
        success: false,
        message: "Sai tài khoản hoặc mật khẩu"
      };
    }

    const user = await userRepo.findByUsername(username);
    if (!user) {
      return {
        success: false,
        message: "Sai tài khoản hoặc mật khẩu"
      };
    }

    const isMatched = await verifyAndUpgradePassword(user, password);
    if (!isMatched) {
      return {
        success: false,
        message: "Sai tài khoản hoặc mật khẩu"
      };
    }

    const { password: _removed, ...safeUser } = user;
    return {
      success: true,
      user: safeUser
    };
  },

  isAccountBanned(user) {
    return getActiveBanInfo(user) !== null;
  },

  async login(username, password) {
    const auth = await this.authenticate(username, password);
    if (!auth.success) {
      return auth;
    }

    const user = auth.user;
    const ban = getActiveBanInfo(user);
    if (ban) {
      const untilStr = ban.banUntil
        ? ` đến ${ban.banUntil.toLocaleString("vi-VN")}`
        : " vĩnh viễn";
      return {
        success: false,
        banned: true,
        message: `Tài khoản đã bị khóa${untilStr}. Lý do: ${ban.reason}`
      };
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