import { Router } from "express";
import Booking from "../models/Booking.js";
import "../models/Showtime.js";
import "../models/Movie.js";
import "../models/Room.js";
import "../models/Booking.js";
import "../models/User.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

// 1. Lấy danh sách vé của người dùng đang đăng nhập
// GET /api/tickets/my-tickets
router.get("/my-tickets", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id || req.user.userId;

    const bookings = await Booking.find({ user: userId })
      .populate({
        path: "showtime",
        populate: [{ path: "movie" }, { path: "room" }],
      })
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Lỗi khi tải danh sách vé", error: error.message });
  }
});

// 2. Hủy vé (chỉ cho phép nếu còn trên 2 tiếng trước giờ chiếu)
// PATCH /api/tickets/:id/cancel
router.patch("/:id/cancel", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id || req.user.userId;

    const booking = await Booking.findById(req.params.id).populate("showtime");
    if (!booking) {
      return res.status(404).json({ message: "Không tìm thấy vé" });
    }

    // Kiểm tra quyền sở hữu vé
    if (booking.user.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Bạn không có quyền hủy vé này" });
    }

    // Kiểm tra trạng thái vé
    if (booking.status === "cancelled") {
      return res.status(400).json({ message: "Vé này đã được hủy trước đó" });
    }

    // Kiểm tra điều kiện thời gian: phải còn > 2 tiếng trước giờ chiếu
    if (!booking.showtime || !booking.showtime.startTime) {
      return res
        .status(400)
        .json({ message: "Không xác định được giờ chiếu của vé" });
    }

    const startTimeMs = new Date(booking.showtime.startTime).getTime();
    const timeRemaining = startTimeMs - Date.now();

    if (timeRemaining <= TWO_HOURS_MS) {
      return res.status(400).json({
        message: "Chỉ có thể hủy vé trước giờ chiếu ít nhất 2 tiếng",
      });
    }

    // Cập nhật trạng thái hủy
    booking.status = "cancelled";
    booking.cancelledAt = new Date();
    await booking.save();

    res.status(200).json({ message: "Hủy vé thành công", booking });
  } catch (error) {
    res.status(500).json({ message: "Lỗi khi hủy vé", error: error.message });
  }
});

export default router;
