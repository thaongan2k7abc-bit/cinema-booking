import { Router } from "express";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Showtime from "../models/Showtime.js";
import "../models/Movie.js";
import "../models/Room.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Khóa theo từng suất chiếu để tránh 2 yêu cầu đặt trùng ghế tại cùng thời điểm
const showtimeLocks = new Map();

async function withShowtimeLock(showtimeId, task) {
  const key = String(showtimeId);
  const prev = showtimeLocks.get(key) || Promise.resolve();
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const tail = prev.catch(() => {}).then(() => gate);
  showtimeLocks.set(key, tail);

  await prev.catch(() => {});
  try {
    return await task();
  } finally {
    release();
    if (showtimeLocks.get(key) === tail) {
      showtimeLocks.delete(key);
    }
  }
}

function isValidSeatForRoom(seatCode, room) {
  const match = /^([A-Z])(\d+)$/.exec(seatCode);
  if (!match) return false;
  const rowLetter = match[1];
  const seatNum = Number(match[2]);
  const validRows = ALPHABET.slice(0, room.rows);
  return (
    validRows.includes(rowLetter) &&
    Number.isInteger(seatNum) &&
    seatNum >= 1 &&
    seatNum <= room.seatsPerRow
  );
}

router.get("/ping", (req, res) => res.json({ feature: "bookings" }));

// GET /api/bookings/showtime/:showtimeId - Lấy thông tin suất chiếu + danh sách ghế đã đặt
router.get("/showtime/:showtimeId", async (req, res) => {
  try {
    const { showtimeId } = req.params;
    if (!mongoose.isValidObjectId(showtimeId)) {
      return res.status(404).json({ message: "Không tìm thấy suất chiếu" });
    }

    const showtime = await Showtime.findById(showtimeId)
      .populate("movie")
      .populate("room");

    if (!showtime) {
      return res.status(404).json({ message: "Không tìm thấy suất chiếu" });
    }

    const confirmedBookings = await Booking.find({
      showtime: showtimeId,
      status: "confirmed",
    }).select("seats");

    const bookedSeats = [
      ...new Set(confirmedBookings.flatMap((booking) => booking.seats)),
    ];

    res.json({ showtime, bookedSeats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server khi tải sơ đồ ghế" });
  }
});

// POST /api/bookings - Đặt vé (chặn đặt trùng, tự tính tiền theo ghế thường/VIP)
router.post("/", verifyToken, async (req, res) => {
  try {
    const showtimeId = req.body?.showtimeId || req.body?.showtime;
    const rawSeats = req.body?.seats;

    if (!mongoose.isValidObjectId(showtimeId)) {
      return res.status(400).json({ message: "Suất chiếu không hợp lệ" });
    }

    if (!Array.isArray(rawSeats) || rawSeats.length === 0) {
      return res
        .status(400)
        .json({ message: "Vui lòng chọn ít nhất một ghế để đặt vé" });
    }

    const uniqueSeats = [
      ...new Set(
        rawSeats
          .filter((s) => typeof s === "string")
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean),
      ),
    ];

    if (uniqueSeats.length === 0) {
      return res.status(400).json({ message: "Danh sách ghế không hợp lệ" });
    }

    if (uniqueSeats.length > 10) {
      return res
        .status(400)
        .json({ message: "Mỗi lần đặt chỉ được chọn tối đa 10 ghế" });
    }

    const userId = req.user.id || req.user._id;

    const result = await withShowtimeLock(showtimeId, async () => {
      const showtime = await Showtime.findById(showtimeId)
        .populate("movie")
        .populate("room");

      if (!showtime || !showtime.room) {
        return {
          status: 404,
          body: { message: "Không tìm thấy suất chiếu hoặc phòng chiếu" },
        };
      }

      if (new Date(showtime.startTime) <= new Date()) {
        return {
          status: 400,
          body: { message: "Suất chiếu đã bắt đầu, không thể đặt vé" },
        };
      }

      const invalidSeats = uniqueSeats.filter(
        (seat) => !isValidSeatForRoom(seat, showtime.room),
      );
      if (invalidSeats.length > 0) {
        return {
          status: 400,
          body: {
            message: `Ghế không tồn tại trong phòng chiếu: ${invalidSeats.join(", ")}`,
          },
        };
      }

      // Kiểm tra ghế đã bị đặt trước đó
      const existingBookings = await Booking.find({
        showtime: showtimeId,
        status: "confirmed",
        seats: { $in: uniqueSeats },
      }).select("seats");

      if (existingBookings.length > 0) {
        const occupiedSet = new Set(
          existingBookings.flatMap((booking) => booking.seats),
        );
        const conflictSeats = uniqueSeats.filter((seat) =>
          occupiedSet.has(seat),
        );
        return {
          status: 409,
          body: {
            message: `Ghế ${conflictSeats.join(", ")} đã có người đặt, vui lòng chọn ghế khác`,
            conflictSeats,
          },
        };
      }

      // Tính tổng tiền ở phía server dựa theo hàng VIP của phòng
      const vipRows = new Set(showtime.room.vipRows || []);
      const totalPrice = uniqueSeats.reduce((sum, seat) => {
        const rowLetter = seat[0];
        const seatPrice = vipRows.has(rowLetter)
          ? showtime.vipPrice
          : showtime.normalPrice;
        return sum + seatPrice;
      }, 0);

      const booking = await Booking.create({
        user: userId,
        showtime: showtime._id,
        seats: uniqueSeats,
        totalPrice,
        status: "confirmed",
      });

      const populatedBooking = await Booking.findById(booking._id).populate({
        path: "showtime",
        populate: [{ path: "movie" }, { path: "room" }],
      });

      return {
        status: 201,
        body: {
          message: "Đặt vé thành công",
          booking: populatedBooking,
        },
      };
    });

    res.status(result.status).json(result.body);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server khi đặt vé" });
  }
});

// GET /api/bookings/:id - Xem chi tiết 1 vé đã đặt
router.get("/:id", verifyToken, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Không tìm thấy vé" });
    }

    const booking = await Booking.findById(req.params.id).populate({
      path: "showtime",
      populate: [{ path: "movie" }, { path: "room" }],
    });

    if (!booking) {
      return res.status(404).json({ message: "Không tìm thấy vé" });
    }

    const userId = req.user.id || req.user._id;
    if (
      booking.user.toString() !== userId.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Bạn không có quyền xem vé này" });
    }

    res.json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server khi tải chi tiết vé" });
  }
});

export default router;