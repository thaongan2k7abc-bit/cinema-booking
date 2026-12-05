import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import api from "../../api/axios";
import { errorMessage } from "./errorMessage";

interface MovieRevenue {
  _id: string;
  title: string;
  revenue: number;
  tickets: number;
  bookings: number;
}
interface DayRevenue {
  _id: string | null;
  revenue: number;
  tickets: number;
  bookings: number;
}

const formatMoney = (n: number) => n.toLocaleString("vi-VN") + " VNĐ";
const formatDay = (d: string | null) =>
  d ? new Date(`${d}T00:00:00`).toLocaleDateString("vi-VN") : "Không rõ ngày";

export default function AdminStatsPage() {
  const [byMovie, setByMovie] = useState<MovieRevenue[]>([]);
  const [byDay, setByDay] = useState<DayRevenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({ from: "", to: "" });
  const [filter, setFilter] = useState({ from: "", to: "" });

  useEffect(() => {
    const controller = new AbortController();
    const params = {
      from: filter.from || undefined,
      to: filter.to || undefined,
    };
    const { signal } = controller;
    setLoading(true);
    setError("");
    Promise.all([
      api.get<MovieRevenue[]>("/admin/stats/revenue-by-movie", {
        params,
        signal,
      }),
      api.get<DayRevenue[]>("/admin/stats/revenue-by-day", { params, signal }),
    ])
      .then(([m, d]) => {
        setByMovie(m.data);
        setByDay(d.data);
      })
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setError(errorMessage(err, "Không tải được thống kê"));
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    // dọn dẹp: hủy request khi đổi bộ lọc hoặc rời trang
    return () => controller.abort();
  }, [filter]);

  const totalRevenue = useMemo(
    () => byMovie.reduce((sum, r) => sum + r.revenue, 0),
    [byMovie],
  );

  function handleFilter(e: FormEvent) {
    e.preventDefault();
    setFilter(draft);
  }

  function clearFilter() {
    const empty = { from: "", to: "" };
    setDraft(empty);
    setFilter(empty);
  }

  return (
    <div>
      <h3>Thống kê doanh thu</h3>

      <form className="admin-filter" onSubmit={handleFilter}>
        <label>
          Từ ngày
          <input
            type="date"
            value={draft.from}
            onChange={(e) => setDraft({ ...draft, from: e.target.value })}
          />
        </label>
        <label>
          Đến ngày
          <input
            type="date"
            value={draft.to}
            onChange={(e) => setDraft({ ...draft, to: e.target.value })}
          />
        </label>
        <button type="submit">Xem</button>
        <button type="button" onClick={clearFilter}>
          Xóa lọc
        </button>
      </form>

      {error && <p className="admin-error">{error}</p>}
      {loading && <p>Đang tải thống kê...</p>}

      {!loading && !error && (
        <>
          <h4>Theo phim</h4>
          {byMovie.length === 0 ? (
            <p>Không có vé nào trong khoảng này.</p>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Phim</th>
                  <th>Số đơn</th>
                  <th>Số vé</th>
                  <th>Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                {byMovie.map((r) => (
                  <tr key={r._id}>
                    <td>{r.title}</td>
                    <td>{r.bookings}</td>
                    <td>{r.tickets}</td>
                    <td>{formatMoney(r.revenue)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>Tổng cộng</td>
                  <td>{formatMoney(totalRevenue)}</td>
                </tr>
              </tfoot>
            </table>
          )}

          <h4>Theo ngày đặt vé</h4>
          {byDay.length === 0 ? (
            <p>Không có vé nào trong khoảng này.</p>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ngày</th>
                  <th>Số đơn</th>
                  <th>Số vé</th>
                  <th>Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                {byDay.map((r) => (
                  <tr key={r._id ?? "unknown"}>
                    <td>{formatDay(r._id)}</td>
                    <td>{r.bookings}</td>
                    <td>{r.tickets}</td>
                    <td>{formatMoney(r.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}
