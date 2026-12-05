import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import axios from "axios";
import type { Movie } from "../../types";

export interface MovieFormData {
  title: string;
  description: string;
  genres: string[];
  duration: number;
  posterUrl: string;
  trailerUrl: string;
  releaseDate?: string;
  status: "now_showing" | "coming_soon";
}

interface Props {
  initial?: Movie | null;
  onSubmit: (data: MovieFormData) => Promise<void>;
  onCancel: () => void;
}

export default function MovieForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    genres: initial?.genres.join(", ") ?? "",
    duration: String(initial?.duration ?? ""),
    posterUrl: initial?.posterUrl ?? "",
    trailerUrl: initial?.trailerUrl ?? "",
    releaseDate: initial?.releaseDate ? initial.releaseDate.slice(0, 10) : "",
    status: initial?.status ?? "coming_soon",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.title.trim()) return setError("Tên phim không được để trống");
    if (!(Number(form.duration) > 0))
      return setError("Thời lượng phải lớn hơn 0");

    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description,
        genres: form.genres
          .split(",")
          .map((g) => g.trim())
          .filter(Boolean),
        duration: Number(form.duration),
        posterUrl: form.posterUrl,
        trailerUrl: form.trailerUrl,
        releaseDate: form.releaseDate || undefined,
        status: form.status as "now_showing" | "coming_soon",
      });
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? (err.response?.data?.message ?? "Có lỗi xảy ra")
          : "Có lỗi xảy ra",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <h3>{initial ? "Sửa phim" : "Thêm phim mới"}</h3>
      <label>
        Tên phim
        <input name="title" value={form.title} onChange={handleChange} />
      </label>
      <label>
        Mô tả
        <textarea
          name="description"
          rows={3}
          value={form.description}
          onChange={handleChange}
        />
      </label>
      <label>
        Thể loại (cách nhau bằng dấu phẩy)
        <input name="genres" value={form.genres} onChange={handleChange} />
      </label>
      <label>
        Thời lượng (phút)
        <input
          name="duration"
          type="number"
          value={form.duration}
          onChange={handleChange}
        />
      </label>
      <label>
        Link poster
        <input
          name="posterUrl"
          value={form.posterUrl}
          onChange={handleChange}
        />
      </label>
      <label>
        Link trailer
        <input
          name="trailerUrl"
          value={form.trailerUrl}
          onChange={handleChange}
        />
      </label>
      <label>
        Ngày khởi chiếu
        <input
          name="releaseDate"
          type="date"
          value={form.releaseDate}
          onChange={handleChange}
        />
      </label>
      <label>
        Trạng thái
        <select name="status" value={form.status} onChange={handleChange}>
          <option value="now_showing">Đang chiếu</option>
          <option value="coming_soon">Sắp chiếu</option>
        </select>
      </label>
      {error && <p className="admin-error">{error}</p>}
      <div className="admin-actions">
        <button type="submit" disabled={saving}>
          {saving ? "Đang lưu..." : "Lưu"}
        </button>
        <button type="button" onClick={onCancel}>
          Hủy
        </button>
      </div>
    </form>
  );
}
