import axios from "axios";
import api from "./client";
import type {
  SesionUsuario,
  UsuarioPerfil,
  UsuarioPerfilUpdate,
  UsuarioRegistroAprendiz,
} from "../types";

export const login = async (
  correo: string,
  password: string
): Promise<SesionUsuario> => {
  // OAuth2PasswordRequestForm espera form-urlencoded
  const form = new URLSearchParams();
  form.append("username", correo);
  form.append("password", password);

  const { data } = await axios.post("/api/v1/auth/token", form, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return data;
};

export const registrarAprendiz = async (
  usuario: UsuarioRegistroAprendiz
): Promise<SesionUsuario> => {
  const { data } = await axios.post("/api/v1/auth/registro-aprendiz", usuario);
  return data;
};

export const obtenerMiPerfil = async (): Promise<UsuarioPerfil> => {
  const { data } = await api.get<UsuarioPerfil>("/auth/me");
  return data;
};

export const actualizarMiPerfil = async (
  cambios: UsuarioPerfilUpdate,
): Promise<UsuarioPerfil> => {
  const { data } = await api.patch<UsuarioPerfil>("/auth/me", cambios);
  return data;
};
