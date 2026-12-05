import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";
import { errorMessage } from "./errorMessage";

interface MovieOption {
  _id: string;
  title: string;
}
interface RoomOption {
  _id: string;
  name: string;
}
interface ShowtimeRow {
  _id: string;
  startTime: string;
  endTime: string;
  normalPrice: number;
  vipPrice: number;
  movie: MovieOption | null;
  room: RoomOption | null;
}
interface ShowtimePage {
  items: ShowtimeRow[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  movie: "",
  room: "",
  startTime: "",
  normalPrice: "80000",
  vipPrice: "120000",
};

const formatTime = (iso: string) => new Date(iso).toLocaleString("vi-VN");
const formatMoney = (n: number) => n.toLocaleString("vi-VN") + " VNĐ";

export default function AdminShowtimesPage() {
  const [showtimes, setShowtimes] = useState<ShowtimeRow[]>([]);
  const [movies, setMovies] = useState<MovieOption[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  // Tải danh sách phim và phòng cho ô chọn
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      api.get<MovieOption[]>("/admin/movies", { signal }),
      api.get<RoomOption[]>("/admin/rooms", { signal }),
    ])
      .then(([m, r]) => {
        setMovies(m.data);
        setRooms(r.data);
      })
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setError(errorMessage(err, "Không tải được danh sách phim, phòng"));
      });
    return () => controller.abort();
  }, []);

  // Tải suất chiếu theo trang
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<ShowtimePage>("/admin/showtimes", {
        params: { page, limit: PAGE_SIZE },
        signal: controller.signal,
      })
      .then((res) => {
        setShowtimes(res.data.items);
        setTotalPages(res.data.totalPages);
        setTotal(res.data.total);

        if (page > res.data.totalPages) setPage(res.data.totalPages);
      })
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setError(errorMessage(err, "Không tải được suất chiếu"));
      });
    return () => controller.abort();
  }, [page, reloadKey]);

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.movie || !form.room || !form.startTime) {
      return setError("Hãy chọn phim, phòng và giờ bắt đầu");
    }
    try {
      await api.post("/admin/showtimes", {
        movie: form.movie,
        room: form.room,
        startTime: new Date(form.startTime).toISOString(),
        normalPrice: Number(form.normalPrice),
        vipPrice: Number(form.vipPrice),
      });
      setForm(EMPTY_FORM);
      setPage(1);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err, "Không thêm được suất chiếu"));
    }
  }

  async function handleDelete(s: ShowtimeRow) {
    if (!window.confirm("Xóa suất chiếu này?")) return;
    setError("");
    try {
      await api.delete(`/admin/showtimes/${s._id}`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err, "Không xóa được suất chiếu"));
    }
  }

  return (
    <div>
      <h3>Quản lý suất chiếu</h3>

      <form className="admin-form" onSubmit={handleSubmit}>
        <label>
          Phim
          <select name="movie" value={form.movie} onChange={handleChange}>
            <option value="">-- Chọn phim --</option>
            {movies.map((m) => (
              <option key={m._id} value={m._id}>
                {m.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Phòng
          <select name="room" value={form.room} onChange={handleChange}>
            <option value="">-- Chọn phòng --</option>
            {rooms.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Giờ bắt đầu
          <input
            name="startTime"
            type="datetime-local"
            value={form.startTime}
            onChange={handleChange}
          />
        </label>
        <label>
          Giá ghế thường
          <input
            name="normalPrice"
            type="number"
            value={form.normalPrice}
            onChange={handleChange}
          />
        </label>
        <label>
          Giá ghế VIP
          <input
            name="vipPrice"
            type="number"
            value={form.vipPrice}
            onChange={handleChange}
          />
        </label>
        <div className="admin-actions">
          <button type="submit">+ Thêm suất chiếu</button>
        </div>
      </form>

      {error && <p className="admin-error">{error}</p>}

      <p>Tổng cộng: {total} suất chiếu</p>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Phim</th>
            <th>Phòng</th>
            <th>Bắt đầu</th>
            <th>Kết thúc</th>
            <th>Giá thường / VIP</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {showtimes.map((s) => (
            <tr key={s._id}>
              <td>{s.movie?.title ?? "(phim đã xóa)"}</td>
              <td>{s.room?.name ?? "(phòng đã xóa)"}</td>
              <td>{formatTime(s.startTime)}</td>
              <td>{formatTime(s.endTime)}</td>
              <td>
                {formatMoney(s.normalPrice)} / {formatMoney(s.vipPrice)}
              </td>
              <td className="admin-actions">
                <button onClick={() => handleDelete(s)}>Xóa</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
