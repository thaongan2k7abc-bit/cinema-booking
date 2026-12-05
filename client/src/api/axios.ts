import axios from "axios";
import { store } from "../store";
import { logout } from "../store/authSlice";

const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Server trả 401 (token hết hạn hoặc không hợp lệ) thì tự đăng xuất.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url: string = error.config?.url ?? "";
    const isAuthForm =
      url.includes("/auth/login") || url.includes("/auth/register");

    if (
      error.response?.status === 401 &&
      !isAuthForm &&
      store.getState().auth.token
    ) {
      store.dispatch(logout());
    }
    return Promise.reject(error);
  },
);

export default api;
