import axios from "axios";

const api = axios.create({
  baseURL: "/api/v1",
  headers: { "Content-Type": "application/json" },
});

// Inyecta el token JWT en cada petición
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("conecta_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Redirige al login si el token expira
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("conecta_token");
      localStorage.removeItem("conecta_sesion");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
