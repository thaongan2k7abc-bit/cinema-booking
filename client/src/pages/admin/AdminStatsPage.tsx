import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";

interface MovieRevenue {
  _id: string;
  title: string;
  revenue: number;
  tickets: number;
  bookings: number;
}

const formatMoney = (n: number) => n.toLocaleString("vi-VN") + " VNĐ";

export default function AdminStatsPage() {
  const [rows, setRows] = useState<MovieRevenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<MovieRevenue[]>("/admin/stats/revenue-by-movie", {
        signal: controller.signal,
      })
      .then((res) => setRows(res.data))
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setError(err.response?.data?.message || "Không tải được thống kê");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const totalRevenue = useMemo(
    () => rows.reduce((sum, r) => sum + r.revenue, 0),
    [rows],
  );

  if (loading) return <p>Đang tải thống kê...</p>;
  if (error) return <p className="admin-error">{error}</p>;

  return (
    <div>
      <h3>Doanh thu theo phim</h3>
      {rows.length === 0 ? (
        <p>Chưa có vé nào được đặt.</p>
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
            {rows.map((r) => (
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
    </div>
  );
}
