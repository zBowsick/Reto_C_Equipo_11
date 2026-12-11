import api from "./client";
import type { RolSistema, Usuario, UsuarioCreate, UsuarioUpdate } from "../types";

export const listarUsuarios = async (): Promise<Usuario[]> => {
  const { data } = await api.get("/usuarios/", { params: { tamano: 100 } });
  return data;
};

export const listarRoles = async (): Promise<RolSistema[]> => {
  const { data } = await api.get("/usuarios/roles");
  return data;
};

export const crearUsuario = async (usuario: UsuarioCreate): Promise<Usuario> => {
  const { data } = await api.post("/usuarios/", usuario);
  return data;
};

export const actualizarUsuario = async (
  idUsuario: number,
  cambios: UsuarioUpdate,
): Promise<Usuario> => {
  const { data } = await api.patch(`/usuarios/${idUsuario}`, cambios);
  return data;
};
