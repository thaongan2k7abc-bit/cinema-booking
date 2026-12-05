import { useEffect, useState } from "react";
import api from "../../api/axios";
import type { Movie } from "../../types";

export default function AdminMoviesPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Movie[]>("/admin/movies", { signal: controller.signal })
      .then((res) => setMovies(res.data))
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setError(
          err.response?.data?.message || "Không tải được danh sách phim",
        );
      });
    return () => controller.abort();
  }, []);

  if (error) return <p className="admin-error">{error}</p>;

  return (
    <div>
      <h3>Quản lý phim</h3>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Tên phim</th>
            <th>Thời lượng</th>
            <th>Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {movies.map((m) => (
            <tr key={m._id}>
              <td>{m.title}</td>
              <td>{m.duration} phút</td>
              <td>{m.status === "now_showing" ? "Đang chiếu" : "Sắp chiếu"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
