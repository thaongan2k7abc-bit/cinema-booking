import { useEffect, useState } from "react";
import axios from "axios";
import api from "../../api/axios";
import type { Movie } from "../../types";
import MovieForm from "./MovieForm";
import type { MovieFormData } from "./MovieForm";

function errorMessage(err: unknown, fallback: string) {
  return axios.isAxiosError(err)
    ? (err.response?.data?.message ?? fallback)
    : fallback;
}

export default function AdminMoviesPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Movie | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Movie[]>("/admin/movies", { signal: controller.signal })
      .then((res) => setMovies(res.data))
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setError(errorMessage(err, "Không tải được danh sách phim"));
      });
    return () => controller.abort();
  }, []);

  function openAdd() {
    setEditing(null);
    setShowForm(true);
  }

  function openEdit(movie: Movie) {
    setEditing(movie);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
  }

  async function handleSave(data: MovieFormData) {
    if (editing) {
      const res = await api.put<Movie>(`/admin/movies/${editing._id}`, data);
      setMovies((prev) =>
        prev.map((m) => (m._id === res.data._id ? res.data : m)),
      );
    } else {
      const res = await api.post<Movie>("/admin/movies", data);
      setMovies((prev) => [res.data, ...prev]);
    }
    closeForm();
  }

  async function handleDelete(movie: Movie) {
    if (!window.confirm(`Xóa phim "${movie.title}"?`)) return;
    setError("");
    try {
      await api.delete(`/admin/movies/${movie._id}`);
      setMovies((prev) => prev.filter((m) => m._id !== movie._id));
    } catch (err) {
      setError(errorMessage(err, "Không xóa được phim"));
    }
  }

  return (
    <div>
      <div className="admin-head">
        <h3>Quản lý phim</h3>
        {!showForm && <button onClick={openAdd}>+ Thêm phim</button>}
      </div>

      {error && <p className="admin-error">{error}</p>}

      {showForm && (
        <MovieForm
          key={editing?._id ?? "new"}
          initial={editing}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      <table className="admin-table">
        <thead>
          <tr>
            <th>Tên phim</th>
            <th>Thời lượng</th>
            <th>Trạng thái</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {movies.map((m) => (
            <tr key={m._id}>
              <td>{m.title}</td>
              <td>{m.duration} phút</td>
              <td>{m.status === "now_showing" ? "Đang chiếu" : "Sắp chiếu"}</td>
              <td className="admin-actions">
                <button onClick={() => openEdit(m)}>Sửa</button>
                <button onClick={() => handleDelete(m)}>Xóa</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
