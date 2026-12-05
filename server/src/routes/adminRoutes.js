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

// ----- THỐNG KÊ DOANH THU THEO PHIM  -----
router.get("/stats/revenue-by-movie", async (req, res) => {
  const result = await Booking.aggregate([
    { $match: { status: "confirmed" } },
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

export default router;
