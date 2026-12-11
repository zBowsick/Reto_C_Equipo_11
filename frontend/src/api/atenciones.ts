import api from "./client";
import type { Atencion, AtencionConHistorial, AtencionCreate, EstadoCaso } from "../types";

export const crearAtencion = async (body: AtencionCreate): Promise<Atencion> => {
  const { data } = await api.post("/atenciones/", body);
  return data;
};

export const listarAtenciones = async (params: {
  id_profesional?: number;
  id_coordinacion?: number;
  estado_caso?: EstadoCaso;
  fecha_desde?: string;
  fecha_hasta?: string;
  pagina?: number;
  tamano?: number;
}): Promise<Atencion[]> => {
  const { data } = await api.get("/atenciones/", { params });
  return data;
};

export const obtenerAtencionConHistorial = async (
  id: number
): Promise<AtencionConHistorial> => {
  const { data } = await api.get(`/atenciones/${id}`);
  return data;
};

export const actualizarAtencion = async (
  id: number,
  body: Partial<{ estado_caso: EstadoCaso; nivel_prioridad: string; observaciones: string }>
): Promise<Atencion> => {
  const { data } = await api.patch(`/atenciones/${id}`, body);
  return data;
};
