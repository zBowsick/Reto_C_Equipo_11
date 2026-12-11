import api from "./client";
import type { Metricas } from "../types";

export const obtenerMetricas = async (params: {
  id_profesional?: number;
  id_coordinacion?: number;
  fecha_desde?: string;
  fecha_hasta?: string;
}): Promise<Metricas> => {
  const { data } = await api.get("/indicadores/", { params });
  return data;
};

export const descargarXlsx = async (params: {
  id_profesional?: number;
  id_coordinacion?: number;
  fecha_desde?: string;
  fecha_hasta?: string;
}): Promise<void> => {
  const response = await api.get("/indicadores/exportar/xlsx", {
    params,
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "atenciones_conecta.xlsx");
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
