import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import api from "../../api/axios";
import { errorMessage } from "./errorMessage";

interface RoomRow {
  _id: string;
  name: string;
  rows: number;
  seatsPerRow: number;
  vipRows: string[];
}

const EMPTY_FORM = { name: "", rows: "", seatsPerRow: "", vipRows: "" };

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<RoomRow[]>("/admin/rooms", { signal: controller.signal })
      .then((res) => setRooms(res.data))
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setError(errorMessage(err, "Không tải được danh sách phòng"));
      });
    return () => controller.abort();
  }, []);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const res = await api.post<RoomRow>("/admin/rooms", {
        name: form.name.trim(),
        rows: Number(form.rows),
        seatsPerRow: Number(form.seatsPerRow),
        vipRows: form.vipRows
          .split(",")
          .map((r) => r.trim().toUpperCase())
          .filter(Boolean),
      });
      setRooms((prev) =>
        [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(errorMessage(err, "Không thêm được phòng"));
    }
  }

  async function handleDelete(room: RoomRow) {
    if (!window.confirm(`Xóa ${room.name}?`)) return;
    setError("");
    try {
      await api.delete(`/admin/rooms/${room._id}`);
      setRooms((prev) => prev.filter((r) => r._id !== room._id));
    } catch (err) {
      setError(errorMessage(err, "Không xóa được phòng"));
    }
  }

  return (
    <div>
      <h3>Quản lý phòng chiếu</h3>

      <form className="admin-form" onSubmit={handleSubmit}>
        <label>
          Tên phòng
          <input name="name" value={form.name} onChange={handleChange} />
        </label>
        <label>
          Số hàng ghế (1 - 26)
          <input
            name="rows"
            type="number"
            value={form.rows}
            onChange={handleChange}
          />
        </label>
        <label>
          Số ghế mỗi hàng
          <input
            name="seatsPerRow"
            type="number"
            value={form.seatsPerRow}
            onChange={handleChange}
          />
        </label>
        <label>
          Các hàng VIP (ví dụ: D, E)
          <input name="vipRows" value={form.vipRows} onChange={handleChange} />
        </label>
        <div className="admin-actions">
          <button type="submit">+ Thêm phòng</button>
        </div>
      </form>

      {error && <p className="admin-error">{error}</p>}

      <table className="admin-table">
        <thead>
          <tr>
            <th>Tên phòng</th>
            <th>Số hàng</th>
            <th>Ghế mỗi hàng</th>
            <th>Tổng ghế</th>
            <th>Hàng VIP</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((r) => (
            <tr key={r._id}>
              <td>{r.name}</td>
              <td>{r.rows}</td>
              <td>{r.seatsPerRow}</td>
              <td>{r.rows * r.seatsPerRow}</td>
              <td>{r.vipRows.join(", ") || "-"}</td>
              <td className="admin-actions">
                <button onClick={() => handleDelete(r)}>Xóa</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
