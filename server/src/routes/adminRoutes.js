import Room from "../models/Room.js";
import { Router } from "express";
import mongoose from "mongoose";
import Movie from "../models/Movie.js";
import Showtime from "../models/Showtime.js";
import Booking from "../models/Booking.js";
import { verifyToken, isAdmin } from "../middleware/auth.js";

const router = Router();

// Mọi route trong file này đều yêu cầu đăng nhập và phải là admin
router.use(verifyToken, isAdmin);

// :id sai định dạng thì trả 404
router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Không tìm thấy dữ liệu" });
  }
  next();
});

const MOVIE_FIELDS = [
  "title",
  "description",
  "genres",
  "duration",
  "posterUrl",
  "trailerUrl",
  "releaseDate",
  "status",
];

function pickMovie(body = {}) {
  const data = {};
  for (const key of MOVIE_FIELDS) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  return data;
}

function validateMovie(data, isCreate) {
  if (isCreate || data.title !== undefined) {
    if (!data.title || !String(data.title).trim())
      return "Tên phim không được để trống";
  }
  if (isCreate || data.duration !== undefined) {
    if (!(Number(data.duration) > 0)) return "Thời lượng phải là số lớn hơn 0";
  }
  if (
    data.status !== undefined &&
    !["now_showing", "coming_soon"].includes(data.status)
  ) {
    return "Trạng thái phim không hợp lệ";
  }
  return null;
}

// ----- PHIM -----
router.get("/movies", async (req, res) => {
  const movies = await Movie.find().sort({ createdAt: -1 });
  res.json(movies);
});

router.post("/movies", async (req, res) => {
  const data = pickMovie(req.body);
  const error = validateMovie(data, true);
  if (error) return res.status(400).json({ message: error });
  const movie = await Movie.create(data);
  res.status(201).json(movie);
});

router.put("/movies/:id", async (req, res) => {
  const data = pickMovie(req.body);
  const error = validateMovie(data, false);
  if (error) return res.status(400).json({ message: error });
  const movie = await Movie.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  });
  if (!movie) return res.status(404).json({ message: "Không tìm thấy phim" });
  res.json(movie);
});

router.delete("/movies/:id", async (req, res) => {
  const used = await Showtime.exists({ movie: req.params.id });
  if (used) {
    return res
      .status(409)
      .json({ message: "Phim đã có suất chiếu, không thể xóa" });
  }
  const movie = await Movie.findByIdAndDelete(req.params.id);
  if (!movie) return res.status(404).json({ message: "Không tìm thấy phim" });
  res.json({ message: "Đã xóa phim" });
});
// ----- THỐNG KÊ DOANH THU  -----
// Lọc theo ngày ĐẶT VÉ (định dạng YYYY-MM-DD, giờ Việt Nam)
function buildStatsMatch(query) {
  const match = { status: "confirmed" };
  const range = {};

  if (query.from) {
    const from = new Date(`${query.from}T00:00:00+07:00`);
    if (Number.isNaN(from.getTime()))
      return { error: "Ngày bắt đầu không hợp lệ" };
    range.$gte = from;
  }
  if (query.to) {
    const to = new Date(`${query.to}T23:59:59.999+07:00`);
    if (Number.isNaN(to.getTime()))
      return { error: "Ngày kết thúc không hợp lệ" };
    range.$lte = to;
  }
  if (range.$gte && range.$lte && range.$gte > range.$lte) {
    return { error: "Ngày bắt đầu phải trước ngày kết thúc" };
  }

  if (range.$gte || range.$lte) match.createdAt = range;
  return { match };
}

router.get("/stats/revenue-by-movie", async (req, res) => {
  const { match, error } = buildStatsMatch(req.query);
  if (error) return res.status(400).json({ message: error });

  const result = await Booking.aggregate([
    { $match: match },
    {
      $lookup: {
        from: "showtimes",
        localField: "showtime",
        foreignField: "_id",
        as: "st",
      },
    },
    { $unwind: "$st" },
    {
      $lookup: {
        from: "movies",
        localField: "st.movie",
        foreignField: "_id",
        as: "movie",
      },
    },
    { $unwind: "$movie" },
    {
      $group: {
        _id: "$movie._id",
        title: { $first: "$movie.title" },
        revenue: { $sum: "$totalPrice" },
        tickets: { $sum: { $size: "$seats" } },
        bookings: { $sum: 1 },
      },
    },
    { $sort: { revenue: -1 } },
  ]);
  res.json(result);
});

router.get("/stats/revenue-by-day", async (req, res) => {
  const { match, error } = buildStatsMatch(req.query);
  if (error) return res.status(400).json({ message: error });

  const result = await Booking.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m-%d",
            date: "$createdAt",
            timezone: "+07:00",
          },
        },
        revenue: { $sum: "$totalPrice" },
        tickets: { $sum: { $size: "$seats" } },
        bookings: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  res.json(result);
});
// ----- PHÒNG CHIẾU -----
function validateRoom(data) {
  if (!data.name || !String(data.name).trim())
    return "Tên phòng không được để trống";
  const rows = Number(data.rows);
  const seats = Number(data.seatsPerRow);
  if (!Number.isInteger(rows) || rows < 1 || rows > 26)
    return "Số hàng phải từ 1 đến 26";
  if (!Number.isInteger(seats) || seats < 1 || seats > 30)
    return "Số ghế mỗi hàng phải từ 1 đến 30";
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0, rows);
  const vip = data.vipRows ?? [];
  if (!Array.isArray(vip) || vip.some((r) => !letters.includes(r))) {
    return "Hàng VIP không hợp lệ (phải nằm trong các hàng của phòng)";
  }
  return null;
}

function pickRoom(body = {}) {
  return {
    name: body.name,
    rows: Number(body.rows),
    seatsPerRow: Number(body.seatsPerRow),
    vipRows: body.vipRows ?? [],
  };
}

router.get("/rooms", async (req, res) => {
  res.json(await Room.find().sort({ name: 1 }));
});

router.post("/rooms", async (req, res) => {
  const data = pickRoom(req.body);
  const error = validateRoom(data);
  if (error) return res.status(400).json({ message: error });
  try {
    const room = await Room.create(data);
    res.status(201).json(room);
  } catch (e) {
    if (e.code === 11000)
      return res.status(409).json({ message: "Tên phòng đã tồn tại" });
    throw e;
  }
});

router.put("/rooms/:id", async (req, res) => {
  const data = pickRoom(req.body);
  const error = validateRoom(data);
  if (error) return res.status(400).json({ message: error });
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
    res.json(room);
  } catch (e) {
    if (e.code === 11000)
      return res.status(409).json({ message: "Tên phòng đã tồn tại" });
    throw e;
  }
});

router.delete("/rooms/:id", async (req, res) => {
  if (await Showtime.exists({ room: req.params.id })) {
    return res
      .status(409)
      .json({ message: "Phòng đã có suất chiếu, không thể xóa" });
  }
  const room = await Room.findByIdAndDelete(req.params.id);
  if (!room) return res.status(404).json({ message: "Không tìm thấy phòng" });
  res.json({ message: "Đã xóa phòng" });
});

// ----- SUẤT CHIẾU -----
// Kiểm tra dữ liệu, tính giờ kết thúc, chặn trùng giờ trong cùng phòng
async function prepareShowtime(body = {}, excludeId = null) {
  const { movie, room, startTime, normalPrice, vipPrice } = body;
  if (!mongoose.isValidObjectId(movie) || !mongoose.isValidObjectId(room)) {
    return { status: 400, message: "Phim hoặc phòng không hợp lệ" };
  }
  const start = new Date(startTime);
  if (Number.isNaN(start.getTime())) {
    return { status: 400, message: "Giờ bắt đầu không hợp lệ" };
  }
  if (!(Number(normalPrice) > 0) || !(Number(vipPrice) > 0)) {
    return { status: 400, message: "Giá vé phải lớn hơn 0" };
  }
  const [movieDoc, roomDoc] = await Promise.all([
    Movie.findById(movie),
    Room.findById(room),
  ]);
  if (!movieDoc || !roomDoc) {
    return { status: 404, message: "Không tìm thấy phim hoặc phòng" };
  }

  const end = new Date(start.getTime() + movieDoc.duration * 60 * 1000);

  // Hai suất trùng nhau
  const filter = { room, startTime: { $lt: end }, endTime: { $gt: start } };
  if (excludeId) filter._id = { $ne: excludeId };
  const clash = await Showtime.findOne(filter).populate("movie", "title");
  if (clash) {
    return {
      status: 409,
      message: `${roomDoc.name} đã có suất "${clash.movie.title}" trùng giờ`,
    };
  }

  return {
    data: {
      movie,
      room,
      startTime: start,
      endTime: end,
      normalPrice: Number(normalPrice),
      vipPrice: Number(vipPrice),
    },
  };
}

router.get("/showtimes", async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

  const [items, total] = await Promise.all([
    Showtime.find()
      .populate("movie", "title duration")
      .populate("room", "name")
      .sort({ startTime: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Showtime.countDocuments(),
  ]);

  res.json({
    items,
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
});

router.post("/showtimes", async (req, res) => {
  const result = await prepareShowtime(req.body);
  if (!result.data)
    return res.status(result.status).json({ message: result.message });
  const showtime = await Showtime.create(result.data);
  res.status(201).json(showtime);
});

router.put("/showtimes/:id", async (req, res) => {
  if (await Booking.exists({ showtime: req.params.id, status: "confirmed" })) {
    return res
      .status(409)
      .json({ message: "Suất đã có người đặt vé, không thể sửa" });
  }
  const result = await prepareShowtime(req.body, req.params.id);
  if (!result.data)
    return res.status(result.status).json({ message: result.message });
  const showtime = await Showtime.findByIdAndUpdate(
    req.params.id,
    result.data,
    { new: true },
  );
  if (!showtime)
    return res.status(404).json({ message: "Không tìm thấy suất chiếu" });
  res.json(showtime);
});

router.delete("/showtimes/:id", async (req, res) => {
  if (await Booking.exists({ showtime: req.params.id, status: "confirmed" })) {
    return res
      .status(409)
      .json({ message: "Suất đã có người đặt vé, không thể xóa" });
  }
  const showtime = await Showtime.findByIdAndDelete(req.params.id);
  if (!showtime)
    return res.status(404).json({ message: "Không tìm thấy suất chiếu" });
  res.json({ message: "Đã xóa suất chiếu" });
});
export default router;
