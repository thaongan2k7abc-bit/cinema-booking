import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

const API = "http://localhost:5000/api/movies";

interface Movie {
  _id: string;
  title: string;
  posterUrl?: string;
  genres: string[];
  duration: number;
  status?: string;
  description?: string;
}

interface Review {
  id: number;
  user: string;
  rating: number;
  comment: string;
  date: string;
}

const SAMPLE_REVIEWS: Record<number, Review[]> = {
  0: [
    {
      id: 1,
      user: "Minh Anh",
      rating: 5,
      comment: "Hình ảnh mãn nhãn, âm thanh rạp nghe cực đã!",
      date: "Hôm qua",
    },
    {
      id: 2,
      user: "Quốc Bảo",
      rating: 4,
      comment: "Mạch phim cuốn từ đầu đến cuối, rất đáng xem cuối tuần.",
      date: "2 ngày trước",
    },
    {
      id: 3,
      user: "Thanh Ngân",
      rating: 5,
      comment: "Diễn xuất tự nhiên, đoạn kết bất ngờ.",
      date: "3 ngày trước",
    },
  ],
  1: [
    {
      id: 4,
      user: "Hoàng Nam",
      rating: 5,
      comment: "Góc quay đẹp xuất sắc, nhạc phim chạm cảm xúc.",
      date: "Hôm nay",
    },
    {
      id: 5,
      user: "Lan Chi",
      rating: 4,
      comment: "Phim nhẹ nhàng nhưng đọng lại nhiều suy nghĩ.",
      date: "2 ngày trước",
    },
  ],
};

function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function MovieListPage() {
  const [searchParams] = useSearchParams();

  // State cho phần mở đầu Phim nổi bật
  const [featuredMovies, setFeaturedMovies] = useState<Movie[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [reviewsMap, setReviewsMap] = useState<Record<string, Review[]>>({});
  const [newComment, setNewComment] = useState("");
  const [newRating, setNewRating] = useState(5);
  const carouselRef = useRef<HTMLDivElement>(null);

  // State cho phần Danh sách phim & bộ lọc bên dưới
  const [movies, setMovies] = useState<Movie[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState(
    searchParams.get("status") ?? "now_showing",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const debouncedSearch = useDebounce(search);

  useEffect(() => {
    fetch(`${API}/genres`)
      .then((r) => r.json())
      .then(setGenres)
      .catch(() => {});

    // Lấy toàn bộ phim và trộn xen kẽ Sắp chiếu + Đang chiếu (đảo ngược) để không trùng 6 phim đầu bên dưới
    fetch(API)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: Movie[]) => {
        if (!Array.isArray(data) || data.length === 0) return;

        const comingSoon = data.filter((m) => m.status === "coming_soon");
        const nowShowingReversed = data
          .filter((m) => m.status !== "coming_soon")
          .reverse();

        const curated: Movie[] = [];
        const maxLen = Math.max(comingSoon.length, nowShowingReversed.length);
        for (let i = 0; i < maxLen; i++) {
          if (comingSoon[i]) curated.push(comingSoon[i]);
          if (nowShowingReversed[i]) curated.push(nowShowingReversed[i]);
        }

        setFeaturedMovies(curated.slice(0, 6));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (genre) params.set("genre", genre);
    if (date) params.set("date", date);
    if (status) params.set("status", status);

    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(`${API}?${params}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setMovies)
      .catch((e) => {
        if (e?.name !== "AbortError") setError("Không tải được danh sách phim");
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [debouncedSearch, genre, date, status]);

  const reset = () => {
    setSearch("");
    setGenre("");
    setDate("");
    setStatus("now_showing");
  };

  const heroList =
    featuredMovies.length > 0
      ? featuredMovies
      : [...movies].reverse().slice(0, 6);
  const activeMovie = heroList[activeIndex];

  // Thu gọn lại tóm tắt mỗi khi chuyển sang phim khác
  useEffect(() => {
    setDescExpanded(false);
  }, [activeIndex]);

  const scrollToCard = (index: number) => {
    setActiveIndex(index);
    const container = carouselRef.current;
    if (container && container.children[index]) {
      const card = container.children[index] as HTMLElement;
      const targetLeft =
        card.offsetLeft - container.clientWidth / 2 + card.clientWidth / 2;
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
    }
  };

  // Tự động lướt ngang sau mỗi 3.5 giây (chỉ tạm dừng khi rê chuột vào dải poster/bình luận hoặc đang mở đọc tóm tắt)
  useEffect(() => {
    if (isPaused || descExpanded || heroList.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const nextIndex = (prev + 1) % heroList.length;
        const container = carouselRef.current;
        if (container && container.children[nextIndex]) {
          const card = container.children[nextIndex] as HTMLElement;
          const targetLeft =
            card.offsetLeft - container.clientWidth / 2 + card.clientWidth / 2;
          container.scrollTo({
            left: Math.max(0, targetLeft),
            behavior: "smooth",
          });
        }
        return nextIndex;
      });
    }, 3500);

    return () => window.clearInterval(timer);
  }, [isPaused, descExpanded, heroList.length]);

  const handlePrev = () => {
    if (heroList.length === 0) return;
    scrollToCard(activeIndex === 0 ? heroList.length - 1 : activeIndex - 1);
  };

  const handleNext = () => {
    if (heroList.length === 0) return;
    scrollToCard(activeIndex === heroList.length - 1 ? 0 : activeIndex + 1);
  };

  const activeMovieId = activeMovie?._id || String(activeIndex);
  const currentReviews =
    reviewsMap[activeMovieId] ||
    SAMPLE_REVIEWS[activeIndex % 2] ||
    SAMPLE_REVIEWS[0];

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    const added: Review = {
      id: Date.now(),
      user: "Khán giả rạp",
      rating: newRating,
      comment: newComment.trim(),
      date: "Vừa xong",
    };
    setReviewsMap((prev) => ({
      ...prev,
      [activeMovieId]: [added, ...currentReviews],
    }));
    setNewComment("");
  };

  const hasLongDescription = (activeMovie?.description?.length ?? 0) > 110;

  return (
    <div>
      {/* =========================================================
          PHẦN 1: MỞ ĐẦU PHIM NỔI BẬT (TỰ LƯỚT + NỀN MỜ + ĐÁNH GIÁ)
         ========================================================= */}
      {activeMovie && (
        <section className="hero-wrapper">
          {activeMovie.posterUrl && (
            <img
              src={activeMovie.posterUrl}
              alt=""
              className="hero-blurred-bg"
            />
          )}
          <div className="hero-bg-overlay" />

          <div className="container hero-content">
            <div className="hero-top-bar">
              <div className="hero-info">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <span className="hero-badge">
                    🔥 PHIM NỔI BẬT #{activeIndex + 1}
                  </span>
                  <span
                    className={`movie-status-badge ${
                      activeMovie.status === "coming_soon"
                        ? "is-coming-soon"
                        : "is-now-showing"
                    }`}
                  >
                    {activeMovie.status === "coming_soon"
                      ? "Sắp chiếu"
                      : "Đang chiếu"}
                  </span>
                </div>

                <h1 className="hero-title">{activeMovie.title}</h1>
                <p className="hero-meta">
                  🎭 {activeMovie.genres?.join(", ")} • ⏱️{" "}
                  {activeMovie.duration} phút
                </p>

                {activeMovie.description && (
                  <div className="hero-desc-wrap">
                    <p
                      className={`hero-desc ${descExpanded ? "expanded" : ""}`}
                    >
                      {activeMovie.description}
                    </p>
                    {hasLongDescription && (
                      <button
                        type="button"
                        className="btn-read-more"
                        onClick={() => setDescExpanded((prev) => !prev)}
                      >
                        {descExpanded ? "Thu gọn ▴" : "Xem thêm ▾"}
                      </button>
                    )}
                  </div>
                )}

                <div className="hero-actions">
                  <Link to={`/movies/${activeMovie._id}`}>
                    <button type="button">🎟️ Đặt vé ngay</button>
                  </Link>
                  <button
                    type="button"
                    className="btn-blue"
                    onClick={() =>
                      document
                        .getElementById("all-movies-section")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                  >
                    🎞️ Xem danh sách phim ↓
                  </button>
                </div>
              </div>

              <div
                className="hero-arrows"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
              >
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Phim trước"
                >
                  ◀
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Phim tiếp theo"
                >
                  ▶
                </button>
              </div>
            </div>

            {/* Dải poster dọc tự động lướt ngang — bấm vào poster chuyển thẳng sang trang đặt vé */}
            <div
              className="poster-carousel"
              ref={carouselRef}
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
              {heroList.map((m, idx) => (
                <Link
                  key={m._id}
                  to={`/movies/${m._id}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`poster-slide ${idx === activeIndex ? "active" : ""}`}
                >
                  {m.posterUrl ? (
                    <img src={m.posterUrl} alt={m.title} />
                  ) : (
                    <div style={{ height: 280, background: "#334155" }} />
                  )}
                  <div className="poster-slide-caption">
                    <div className="poster-slide-title">{m.title}</div>
                    <span className="poster-slide-sub">
                      {idx === activeIndex
                        ? "🎟️ Bấm để đặt vé"
                        : m.status === "coming_soon"
                          ? "Sắp chiếu"
                          : "Đang chiếu"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Đánh giá & bình luận khán giả */}
            <div
              className="reviews-box"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
              <div className="reviews-header">
                <h3>⭐ Đánh giá từ khán giả cho "{activeMovie.title}"</h3>
                <span className="reviews-count">
                  {currentReviews.length} bình luận
                </span>
              </div>

              <form onSubmit={handleAddReview} className="review-form">
                <select
                  value={newRating}
                  onChange={(e) => setNewRating(Number(e.target.value))}
                  aria-label="Chọn số sao"
                >
                  <option value={5}>⭐⭐⭐⭐⭐ (5/5)</option>
                  <option value={4}>⭐⭐⭐⭐ (4/5)</option>
                  <option value={3}>⭐⭐⭐ (3/5)</option>
                </select>
                <input
                  type="text"
                  placeholder={`Viết cảm nhận của bạn về "${activeMovie.title}"...`}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                />
                <button type="submit">Gửi đánh giá</button>
              </form>

              <div className="reviews-grid">
                {currentReviews.map((rev) => (
                  <div key={rev.id} className="review-item">
                    <div className="review-item-top">
                      <strong>{rev.user}</strong>
                      <span>{"⭐".repeat(rev.rating)}</span>
                    </div>
                    <p className="review-item-text">"{rev.comment}"</p>
                    <small className="review-item-date">{rev.date}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================
          PHẦN 2: DANH SÁCH PHIM CHI TIẾT & BỘ LỌC
         ========================================================= */}
      <div
        id="all-movies-section"
        className="container"
        style={{ padding: 24 }}
      >
        <h2>Danh sách phim</h2>

        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 20,
          }}
        >
          <input
            placeholder="Tìm theo tên phim..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="">Tất cả thể loại</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="now_showing">Đang chiếu</option>
            <option value="coming_soon">Sắp chiếu</option>
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <button onClick={reset}>Xóa lọc</button>
        </div>

        {loading && <p>Đang tải...</p>}
        {error && <p style={{ color: "red" }}>{error}</p>}
        {!loading && !error && movies.length === 0 && (
          <p>Không có phim phù hợp</p>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
            gap: 20,
          }}
        >
          {movies.map((m) => (
            <Link
              key={m._id}
              to={`/movies/${m._id}`}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <div
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                {m.posterUrl ? (
                  <img
                    src={m.posterUrl}
                    alt={m.title}
                    style={{
                      width: "100%",
                      aspectRatio: "2/3",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <div style={{ aspectRatio: "2/3", background: "#e5e7eb" }} />
                )}
                <div style={{ padding: 10 }}>
                  <b>{m.title}</b>
                  <div style={{ fontSize: 13, color: "#666" }}>
                    {m.genres?.join(", ")} • {m.duration} phút
                  </div>
                  <div
                    className={`movie-status-badge ${
                      m.status === "coming_soon"
                        ? "is-coming-soon"
                        : "is-now-showing"
                    }`}
                  >
                    {m.status === "coming_soon" ? "Sắp chiếu" : "Đang chiếu"}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
