import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import type { Booking, Showtime, Room } from "../../types";

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
type FilterStatus = "all" | "confirmed" | "cancelled";

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // State cho bộ lọc trạng thái và tìm kiếm
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const fetchMyTickets = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get<Booking[]>("/tickets/my-tickets");
      setTickets(data);
    } catch (err: any) {
      setError(err.response?.data?.message || "Không thể tải danh sách vé");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyTickets();
  }, []);

  const getCancelStatus = (booking: Booking) => {
    if (booking.status === "cancelled") {
      return { canCancel: false, reason: "Vé đã được hủy" };
    }

    const showtime =
      typeof booking.showtime === "object" ? booking.showtime : null;
    if (!showtime?.startTime) {
      return { canCancel: false, reason: "Không có thông tin giờ chiếu" };
    }

    const timeRemaining = new Date(showtime.startTime).getTime() - Date.now();
    if (timeRemaining <= 0) {
      return {
        canCancel: false,
        reason: "Suất chiếu đã bắt đầu hoặc kết thúc",
      };
    }
    if (timeRemaining <= TWO_HOURS_MS) {
      return {
        canCancel: false,
        reason: "Không thể hủy (còn dưới 2 tiếng trước giờ chiếu)",
      };
    }

    return { canCancel: true, reason: "" };
  };

  const handleCancelTicket = async (bookingId: string) => {
    const confirmed = window.confirm("Bạn có chắc chắn muốn hủy vé này không?");
    if (!confirmed) return;

    try {
      setCancellingId(bookingId);
      await api.patch(`/tickets/${bookingId}/cancel`);

      alert("Hủy vé thành công!");
      setTickets((prev) =>
        prev.map((item) =>
          item._id === bookingId
            ? {
                ...item,
                status: "cancelled",
                cancelledAt: new Date().toISOString(),
              }
            : item,
        ),
      );
    } catch (err: any) {
      alert(err.response?.data?.message || "Hủy vé thất bại");
    } finally {
      setCancellingId(null);
    }
  };

  // Đếm số lượng vé theo từng trạng thái
  const confirmedCount = tickets.filter((t) => t.status === "confirmed").length;
  const cancelledCount = tickets.filter((t) => t.status === "cancelled").length;

  // Lọc danh sách vé theo tab trạng thái và từ khóa tìm kiếm
  const filteredTickets = tickets.filter((booking) => {
    const matchesStatus =
      filterStatus === "all" ? true : booking.status === filterStatus;

    const showtime =
      typeof booking.showtime === "object"
        ? (booking.showtime as Showtime)
        : null;
    const movieTitle =
      showtime && typeof showtime.movie === "object"
        ? ((showtime.movie as any).title || "").toLowerCase()
        : "";
    const ticketCode = booking._id.slice(-6).toLowerCase();
    const keyword = searchTerm.trim().toLowerCase();

    const matchesSearch =
      !keyword || movieTitle.includes(keyword) || ticketCode.includes(keyword);

    return matchesStatus && matchesSearch;
  });

  if (loading)
    return <div style={{ padding: "24px" }}>Đang tải danh sách vé...</div>;
  if (error)
    return <div style={{ padding: "24px", color: "red" }}>{error}</div>;

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "24px" }}>
      <h1 style={{ marginBottom: "16px" }}>Vé của tôi</h1>

      {/* Thanh bộ lọc trạng thái & ô tìm kiếm */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={() => setFilterStatus("all")}
            style={{
              padding: "8px 14px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontWeight: filterStatus === "all" ? 700 : 400,
              cursor: "pointer",
            }}
          >
            Tất cả ({tickets.length})
          </button>
          <button
            onClick={() => setFilterStatus("confirmed")}
            style={{
              padding: "8px 14px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontWeight: filterStatus === "confirmed" ? 700 : 400,
              cursor: "pointer",
            }}
          >
            Đã xác nhận ({confirmedCount})
          </button>
          <button
            onClick={() => setFilterStatus("cancelled")}
            style={{
              padding: "8px 14px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              fontWeight: filterStatus === "cancelled" ? 700 : 400,
              cursor: "pointer",
            }}
          >
            Đã hủy ({cancelledCount})
          </button>
        </div>

        <input
          type="text"
          placeholder="Tìm theo tên phim hoặc mã vé..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: "6px",
            border: "1px solid #d1d5db",
            minWidth: "240px",
          }}
        />
      </div>

      {/* Danh sách vé */}
      {filteredTickets.length === 0 ? (
        <div style={{ padding: "20px 0" }}>
          <p style={{ marginBottom: "12px" }}>
            {tickets.length === 0
              ? "Bạn chưa đặt vé nào."
              : "Không tìm thấy vé phù hợp với bộ lọc."}
          </p>
          <Link to="/">← Xem danh sách phim đang chiếu</Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {filteredTickets.map((booking) => {
            const showtime =
              typeof booking.showtime === "object"
                ? (booking.showtime as Showtime)
                : null;
            const movieTitle =
              showtime && typeof showtime.movie === "object"
                ? (showtime.movie as any).title
                : "Phim đang cập nhật";
            const roomName =
              showtime && typeof showtime.room === "object"
                ? (showtime.room as Room).name
                : "Đang cập nhật";

            const { canCancel, reason } = getCancelStatus(booking);
            const isCancelled = booking.status === "cancelled";
            const isPastShowtime = showtime?.startTime
              ? new Date(showtime.startTime).getTime() <= Date.now()
              : false;
            const shortCode = `#${booking._id.slice(-6).toUpperCase()}`;

            return (
              <div
                key={booking._id}
                style={{
                  border: "1px solid #d1d5db",
                  borderRadius: "10px",
                  padding: "16px 20px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "16px",
                  opacity: isCancelled ? 0.7 : 1,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      marginBottom: "8px",
                    }}
                  >
                    <h3 style={{ margin: 0 }}>{movieTitle}</h3>
                    <span
                      style={{
                        fontSize: "13px",
                        color: "#6b7280",
                        fontWeight: 600,
                      }}
                    >
                      Mã vé: {shortCode}
                    </span>
                  </div>

                  <p style={{ margin: "4px 0" }}>
                    <strong>Phòng chiếu:</strong> {roomName}
                  </p>
                  <p style={{ margin: "4px 0" }}>
                    <strong>Suất chiếu:</strong>{" "}
                    {showtime?.startTime
                      ? new Date(showtime.startTime).toLocaleString("vi-VN")
                      : "Đang cập nhật"}
                  </p>
                  <p style={{ margin: "4px 0" }}>
                    <strong>Ghế đã đặt:</strong> {booking.seats.join(", ")}
                  </p>
                  <p style={{ margin: "4px 0" }}>
                    <strong>Tổng tiền:</strong>{" "}
                    {booking.totalPrice.toLocaleString("vi-VN")} VNĐ
                  </p>
                  <p style={{ margin: "4px 0" }}>
                    <strong>Trạng thái:</strong>{" "}
                    <span
                      style={{
                        color: isCancelled ? "#dc2626" : "#16a34a",
                        fontWeight: 600,
                      }}
                    >
                      {isCancelled
                        ? "Đã hủy"
                        : isPastShowtime
                          ? "Đã xác nhận (Đã chiếu)"
                          : "Đã xác nhận (Sắp chiếu)"}
                    </span>
                  </p>
                  {isCancelled && booking.cancelledAt && (
                    <p
                      style={{
                        margin: "4px 0",
                        fontSize: "13px",
                        color: "#6b7280",
                      }}
                    >
                      Hủy lúc:{" "}
                      {new Date(booking.cancelledAt).toLocaleString("vi-VN")}
                    </p>
                  )}
                </div>

                <div style={{ textAlign: "right", minWidth: "180px" }}>
                  {!isCancelled && (
                    <>
                      <button
                        onClick={() => handleCancelTicket(booking._id)}
                        disabled={!canCancel || cancellingId === booking._id}
                        style={{
                          backgroundColor: canCancel ? "#ef4444" : "#9ca3af",
                          color: "#ffffff",
                          border: "none",
                          padding: "10px 16px",
                          borderRadius: "6px",
                          cursor: canCancel ? "pointer" : "not-allowed",
                          fontWeight: 600,
                        }}
                      >
                        {cancellingId === booking._id
                          ? "Đang hủy..."
                          : "Hủy vé"}
                      </button>
                      {!canCancel && (
                        <p
                          style={{
                            marginTop: "6px",
                            fontSize: "12px",
                            color: "#dc2626",
                          }}
                        >
                          {reason}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
