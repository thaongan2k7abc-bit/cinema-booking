import axios from "axios";

export function errorMessage(err: unknown, fallback: string) {
  return axios.isAxiosError(err)
    ? (err.response?.data?.message ?? fallback)
    : fallback;
}
