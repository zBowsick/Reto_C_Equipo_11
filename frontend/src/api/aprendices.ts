import api from "./client";
import type {
  Aprendiz,
  AprendizCuenta,
  AprendizCreate,
  DuplicadoCheckResponse,
  TipoDocumentoAprendiz,
} from "../types";

export const verificarDuplicado = async (
  tipo_documento: TipoDocumentoAprendiz,
  numero_documento: string
): Promise<DuplicadoCheckResponse> => {
  const { data } = await api.get("/aprendices/verificar-duplicado", {
    params: { tipo_documento, numero_documento },
  });
  return data;
};

export const crearAprendiz = async (
  body: AprendizCreate,
  forzar = false
): Promise<Aprendiz> => {
  const { data } = await api.post(`/aprendices/?forzar=${forzar}`, body);
  return data;
};

export const buscarAprendices = async (
  q?: string,
  coordinacion_id?: number,
  pagina = 1,
  tamano = 20
): Promise<Aprendiz[]> => {
  const { data } = await api.get("/aprendices/", {
    params: { q, coordinacion_id, pagina, tamano },
  });
  return data;
};

export const buscarCuentasAprendiz = async (
  q?: string,
  pagina = 1,
  tamano = 20,
): Promise<AprendizCuenta[]> => {
  const { data } = await api.get("/aprendices/cuentas", {
    params: { q, pagina, tamano },
  });
  return data;
};

export const obtenerAprendiz = async (id: number): Promise<Aprendiz> => {
  const { data } = await api.get(`/aprendices/${id}`);
  return data;
};
