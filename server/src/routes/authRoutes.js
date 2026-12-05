import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

function toUserJson(user) {
  return { _id: user._id, name: user.name, email: user.email, role: user.role };
}

// POST /api/auth/register - Đăng ký
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body ?? {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    return res
      .status(400)
      .json({ message: "Vui lòng nhập đầy đủ họ tên, email và mật khẩu" });
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({ message: "Email không đúng định dạng" });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
  }

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    return res.status(409).json({ message: "Email này đã được đăng ký" });
  }

  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hash });

  res.status(201).json({ token: createToken(user), user: toUserJson(user) });
});

// POST /api/auth/login - Đăng nhập
router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ message: "Vui lòng nhập email và mật khẩu" });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) {
    return res.status(401).json({ message: "Email hoặc mật khẩu không đúng" });
  }

  res.json({ token: createToken(user), user: toUserJson(user) });
});

// GET /api/auth/me - Xem thông tin tài khoản đang đăng nhập
router.get("/me", verifyToken, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: "Không tìm thấy tài khoản" });
  }
  res.json({ user: toUserJson(user) });
});

// PUT /api/auth/me - Đổi họ tên
router.put("/me", verifyToken, async (req, res) => {
  const { name } = req.body ?? {};
  if (!name || !name.trim()) {
    return res.status(400).json({ message: "Họ tên không được để trống" });
  }

  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: "Không tìm thấy tài khoản" });
  }

  user.name = name.trim();
  await user.save();
  res.json({ user: toUserJson(user) });
});

// PUT /api/auth/me/password - Đổi mật khẩu
router.put("/me/password", verifyToken, async (req, res) => {
  const { oldPassword, newPassword } = req.body ?? {};
  if (!oldPassword || !newPassword) {
    return res
      .status(400)
      .json({ message: "Vui lòng nhập mật khẩu hiện tại và mật khẩu mới" });
  }
  if (newPassword.length < 6) {
    return res
      .status(400)
      .json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
  }

  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: "Không tìm thấy tài khoản" });
  }

  const ok = await bcrypt.compare(oldPassword, user.password);
  if (!ok) {
    return res.status(400).json({ message: "Mật khẩu hiện tại không đúng" });
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ message: "Đổi mật khẩu thành công" });
});

export default router;
