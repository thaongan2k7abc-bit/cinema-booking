import { NavLink, Outlet } from "react-router-dom";
import "./admin.css";

export default function AdminDashboardPage() {
  return (
    <section>
      <h2>Trang quản trị</h2>
      <nav className="admin-tabs">
        <NavLink to="/admin/stats">Thống kê</NavLink>
        <NavLink to="/admin/movies">Phim</NavLink>
        <NavLink to="/admin/rooms">Phòng chiếu</NavLink>
        <NavLink to="/admin/showtimes">Suất chiếu</NavLink>
      </nav>
      <Outlet />
    </section>
  );
}
