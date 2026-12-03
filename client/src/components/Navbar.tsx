import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { logout } from "../store/authSlice";
import { useTheme } from "../context/ThemeContext";

export default function Navbar() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  function handleLogout() {
    dispatch(logout());
    navigate("/");
  }

  return (
    <header>
      <nav className="navbar">
        <NavLink to="/" end>
          Rạp phim mini
        </NavLink>
        {user && <NavLink to="/my-tickets">Vé của tôi</NavLink>}
        {user?.role === "admin" && <NavLink to="/admin">Quản trị</NavLink>}
        <span style={{ marginLeft: "auto" }} />
        <button onClick={toggleTheme}>
          {theme === "light" ? "Chế độ tối" : "Chế độ sáng"}
        </button>
        {user ? (
          <>
            <Link to="/account">Xin chào, {user.name}</Link>
            <button onClick={handleLogout}>Đăng xuất</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Đăng nhập</NavLink>
            <NavLink to="/register">Đăng ký</NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
