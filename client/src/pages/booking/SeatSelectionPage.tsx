import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import api from "../../api/axios";
import type { Booking, Movie, Room, Showtime } from "../../types";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  MAX_SEATS,
  clearSeats,
  initSession,
  removeSeats,
  resetCountdown,
  tickCountdown,
  toggleSeat,
} from "../../store/seatSlice";
import "./SeatSelectionPage.css";

interface PopulatedShowtime extends Omit<Showtime, "movie" | "room"> {
  movie: Movie;
  room: Room;
}

interface ShowtimeSeatResponse {
  showtime: PopulatedShowtime;
  bookedSeats: string[];
}

interface CreateBookingResponse {
  message: string;
  booking: Booking;
}

interface ErrorResponseData {
  message?: string;
  conflictSeats?: string[];
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function formatCountdown(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function compareSeatCode(a: string, b: string) {
  const rowDiff = a.charCodeAt(0) - b.charCodeAt(0);
  if (rowDiff !== 0) return rowDiff;
  return Number(a.slice(1)) - Number(b.slice(1));
}

export default function SeatSelectionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const { selected, secondsLeft, expired } = useAppSelector(
    (state) => state.seats,
  );

  const [showtime, setShowtime] = useState<PopulatedShowtime | null>(null);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(
    null,
  );

  const fetchShowtimeSeats = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      try {
        const { data } = await api.get<ShowtimeSeatResponse>(
          `/bookings/showtime/${id}`,
        );
        setShowtime(data.showtime);
        setBookedSeats(data.bookedSeats);
        setError("");
      } catch (err) {
        if (axios.isAxiosError<ErrorResponseData>(err)) {
          setError(
            err.response?.data?.message ||
              "Không tải được thông tin suất chiếu",
          );
        } else {
          setError("Không tải được thông tin suất chiếu");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    if (!id) return;
    dispatch(initSession(id));
    setConfirmedBooking(null);
    setNotice("");
    fetchShowtimeSeats();

    return () => {
      dispatch(clearSeats());
    };
  }, [id, dispatch, fetchShowtimeSeats]);

  const isStarted = useMemo(() => {
    if (!showtime) return false;
    return new Date(showtime.startTime) <= new Date();
  }, [showtime]);

  useEffect(() => {
    if (loading || !showtime || isStarted || confirmedBooking || expired) {
      return;
    }
    const timer = window.setInterval(() => {
      dispatch(tickCountdown());
    }, 1000);

    return () => window.clearInterval(timer);
  }, [loading, showtime, isStarted, confirmedBooking, expired, dispatch]);

  useEffect(() => {
    if (expired && !confirmedBooking && showtime) {
      window.alert("Đã hết thời gian giữ ghế. Bạn sẽ được đưa về trang phim.");
      navigate(`/movies/${showtime.movie._id}`, { replace: true });
    }
  }, [expired, confirmedBooking, showtime, navigate]);

  const bookedSet = useMemo(() => new Set(bookedSeats), [bookedSeats]);
  const vipRowSet = useMemo(
    () => new Set(showtime?.room?.vipRows ?? []),
    [showtime],
  );

  const sortedSelected = useMemo(
    () => [...selected].sort(compareSeatCode),
    [selected],
  );

  const totalPrice = useMemo(() => {
    if (!showtime) return 0;
    return sortedSelected.reduce((sum, seat) => {
      const isVip = vipRowSet.has(seat[0]);
      return sum + (isVip ? showtime.vipPrice : showtime.normalPrice);
    }, 0);
  }, [showtime, sortedSelected, vipRowSet]);

  const handleSeatClick = (seatCode: string) => {
    if (bookedSet.has(seatCode) || isStarted || submitting) return;

    if (!selected.includes(seatCode) && selected.length >= MAX_SEATS) {
      setNotice(`Bạn chỉ được chọn tối đa ${MAX_SEATS} ghế trong một lần đặt.`);
      return;
    }

    setNotice("");
    dispatch(toggleSeat(seatCode));
  };

  const handleRestartTimer = () => {
    setNotice("");
    dispatch(resetCountdown());
    fetchShowtimeSeats(true);
  };

  const handleBookTickets = async () => {
    if (!id || sortedSelected.length === 0 || submitting) return;

    setSubmitting(true);
    setNotice("");

    try {
      const { data } = await api.post<CreateBookingResponse>("/bookings", {
        showtimeId: id,
        seats: sortedSelected,
      });
      dispatch(clearSeats());
      setConfirmedBooking(data.booking);
    } catch (err) {
      if (axios.isAxiosError<ErrorResponseData>(err)) {
        const resData = err.response?.data;
        setNotice(resData?.message || "Đặt vé thất bại, vui lòng thử lại.");

        if (err.response?.status === 409) {
          if (resData?.conflictSeats?.length) {
            dispatch(removeSeats(resData.conflictSeats));
          }
          await fetchShowtimeSeats(true);
        }
      } else {
        setNotice("Có lỗi xảy ra khi kết nối máy chủ.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <p>Đang tải sơ đồ ghế...</p>;
  }

  if (error || !showtime) {
    return (
      <div className="booking-page">
        <Link to="/" className="booking-back">
          ← Quay lại danh sách phim
        </Link>
        <div className="booking-alert error">
          <span>{error || "Không tìm thấy suất chiếu"}</span>
        </div>
      </div>
    );
  }

  if (confirmedBooking) {
    return (
      <div className="booking-page">
        <div className="booking-success-card">
          <h2>Đặt vé thành công!</h2>
          <div className="summary-row">
            <span>Mã vé</span>
            <strong>{confirmedBooking._id}</strong>
          </div>
          <div className="summary-row">
            <span>Phim</span>
            <strong>{showtime.movie.title}</strong>
          </div>
          <div className="summary-row">
            <span>Phòng chiếu</span>
            <strong>{showtime.room.name}</strong>
          </div>
          <div className="summary-row">
            <span>Suất chiếu</span>
            <strong>
              {new Date(showtime.startTime).toLocaleString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </strong>
          </div>
          <div className="summary-row">
            <span>Ghế đã đặt</span>
            <strong>{confirmedBooking.seats.join(", ")}</strong>
          </div>
          <div className="summary-row total">
            <span>Tổng thanh toán</span>
            <span>{confirmedBooking.totalPrice.toLocaleString("vi-VN")}đ</span>
          </div>

          <div className="success-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate("/my-tickets")}
            >
              Xem vé của tôi
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setConfirmedBooking(null);
                dispatch(resetCountdown());
                fetchShowtimeSeats();
              }}
            >
              Đặt thêm ghế cho suất này
            </button>
          </div>
        </div>
      </div>
    );
  }

  const rowLetters = ALPHABET.slice(0, showtime.room.rows).split("");
  const seatNumbers = Array.from(
    { length: showtime.room.seatsPerRow },
    (_, index) => index + 1,
  );

  return (
    <div className="booking-page">
      <Link to={`/movies/${showtime.movie._id}`} className="booking-back">
        ← Quay lại trang phim
      </Link>

      <div className="booking-header">
        <div>
          <h2>{showtime.movie.title}</h2>
          <p className="booking-meta">
            <strong>{showtime.room.name}</strong> •{" "}
            {new Date(showtime.startTime).toLocaleString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })}
          </p>
        </div>

        <div
          className={`countdown-box ${secondsLeft <= 60 ? "warning" : ""}`}
          aria-live="polite"
        >
          <span className="countdown-label">Thời gian giữ ghế</span>
          <span className="countdown-time">{formatCountdown(secondsLeft)}</span>
        </div>
      </div>

      {isStarted && (
        <div className="booking-alert error">
          <span>Suất chiếu này đã bắt đầu nên không thể đặt vé.</span>
        </div>
      )}

      {expired && !isStarted && (
        <div className="booking-alert warning">
          <span>
            Hết thời gian giữ ghế 5 phút. Các ghế bạn chọn đã được hủy và sơ đồ
            ghế đã được làm mới.
          </span>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleRestartTimer}
          >
            Chọn lại (5:00)
          </button>
        </div>
      )}

      {notice && (
        <div className="booking-alert error">
          <span>{notice}</span>
        </div>
      )}

      <div className="booking-layout">
        <section className="seat-map-card">
          <div className="screen-bar">MÀN HÌNH CHIẾU</div>

          <div className="seat-grid-wrapper">
            <div className="seat-grid">
              {rowLetters.map((rowLetter) => {
                const isVipRow = vipRowSet.has(rowLetter);
                return (
                  <div key={rowLetter} className="seat-row">
                    <span className="row-label">{rowLetter}</span>
                    {seatNumbers.map((num) => {
                      const seatCode = `${rowLetter}${num}`;
                      const isBooked = bookedSet.has(seatCode);
                      const isSelected = selected.includes(seatCode);

                      const seatClasses = [
                        "seat-btn",
                        isVipRow ? "vip" : "",
                        isSelected ? "selected" : "",
                        isBooked ? "booked" : "",
                      ]
                        .filter(Boolean)
                        .join(" ");

                      return (
                        <button
                          key={seatCode}
                          type="button"
                          className={seatClasses}
                          disabled={isBooked || isStarted}
                          onClick={() => handleSeatClick(seatCode)}
                          title={
                            isBooked
                              ? `${seatCode} - Đã có người đặt`
                              : `${seatCode} - ${isVipRow ? "Ghế VIP" : "Ghế thường"} (${(isVipRow
                                  ? showtime.vipPrice
                                  : showtime.normalPrice
                                ).toLocaleString("vi-VN")}đ)`
                          }
                        >
                          {seatCode}
                        </button>
                      );
                    })}
                    <span className="row-label">{rowLetter}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="seat-legend">
            <div className="legend-item">
              <span className="legend-box" />
              <span>
                Ghế thường ({showtime.normalPrice.toLocaleString("vi-VN")}đ)
              </span>
            </div>
            <div className="legend-item">
              <span className="legend-box vip" />
              <span>
                Ghế VIP ({showtime.vipPrice.toLocaleString("vi-VN")}đ)
              </span>
            </div>
            <div className="legend-item">
              <span className="legend-box selected" />
              <span>Đang chọn</span>
            </div>
            <div className="legend-item">
              <span className="legend-box booked" />
              <span>Đã đặt</span>
            </div>
          </div>
        </section>

        <aside className="summary-card">
          <h3>Thông tin đặt vé</h3>

          <div className="summary-row">
            <span>Số ghế đã chọn</span>
            <strong>
              {sortedSelected.length} / {MAX_SEATS}
            </strong>
          </div>

          <div className="summary-row">
            <span>Danh sách ghế</span>
            <div className="selected-tags">
              {sortedSelected.length === 0 ? (
                <span>Chưa chọn ghế</span>
              ) : (
                sortedSelected.map((seat) => (
                  <span
                    key={seat}
                    className={`seat-tag ${vipRowSet.has(seat[0]) ? "vip" : ""}`}
                  >
                    {seat}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="summary-row total">
            <span>Tổng tiền</span>
            <span>{totalPrice.toLocaleString("vi-VN")}đ</span>
          </div>

          <div className="summary-actions">
            <button
              type="button"
              className="btn-primary"
              disabled={sortedSelected.length === 0 || submitting || isStarted}
              onClick={handleBookTickets}
            >
              {submitting ? "Đang đặt vé..." : "Xác nhận đặt vé"}
            </button>

            <button
              type="button"
              className="btn-secondary"
              disabled={sortedSelected.length === 0 || submitting}
              onClick={() => {
                setNotice("");
                dispatch(clearSeats());
              }}
            >
              Bỏ chọn tất cả
            </button>

            <button
              type="button"
              className="btn-secondary"
              disabled={submitting}
              onClick={() => fetchShowtimeSeats(true)}
            >
              Làm mới sơ đồ ghế
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
