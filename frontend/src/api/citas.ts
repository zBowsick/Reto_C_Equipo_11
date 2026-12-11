import api from "./client";
import type {
  DisponibilidadCita,
  ApunteCita,
  HistorialPaciente,
  ProfesionalCitas,
  SolicitudCita,
  SolicitudCitaCreate,
  EstadoSolicitudCita,
} from "../types";

export async function listarProfesionalesCitas(): Promise<ProfesionalCitas[]> {
  const { data } = await api.get<ProfesionalCitas[]>("/citas/profesionales");
  return data;
}

export async function listarHorariosDisponibles(
  idProfesional: number,
): Promise<DisponibilidadCita[]> {
  const { data } = await api.get<DisponibilidadCita[]>(
    `/citas/profesionales/${idProfesional}/disponibilidad`,
  );
  return data;
}

export async function solicitarCita(
  body: SolicitudCitaCreate,
): Promise<SolicitudCita> {
  const { data } = await api.post<SolicitudCita>("/citas/", body);
  return data;
}

export async function listarMisSolicitudes(): Promise<SolicitudCita[]> {
  const { data } = await api.get<SolicitudCita[]>("/citas/mis-solicitudes");
  return data;
}

export async function cancelarSolicitud(id: number): Promise<SolicitudCita> {
  const { data } = await api.patch<SolicitudCita>(
    `/citas/mis-solicitudes/${id}/cancelar`,
  );
  return data;
}

export async function listarMiDisponibilidad(): Promise<DisponibilidadCita[]> {
  const { data } = await api.get<DisponibilidadCita[]>(
    "/citas/agenda/disponibilidad",
  );
  return data;
}

export async function publicarDisponibilidad(body: {
  fecha_hora_inicio: string;
  fecha_hora_fin: string;
}): Promise<DisponibilidadCita> {
  const { data } = await api.post<DisponibilidadCita>(
    "/citas/agenda/disponibilidad",
    body,
  );
  return data;
}

export async function retirarDisponibilidad(id: number): Promise<void> {
  await api.patch(`/citas/agenda/disponibilidad/${id}/desactivar`);
}

export async function listarSolicitudesRecibidas(): Promise<SolicitudCita[]> {
  const { data } = await api.get<SolicitudCita[]>("/citas/agenda/solicitudes");
  return data;
}

export async function responderSolicitud(
  id: number,
  estado: Extract<EstadoSolicitudCita, "CONFIRMADA" | "RECHAZADA">,
): Promise<SolicitudCita> {
  const { data } = await api.patch<SolicitudCita>(
    `/citas/agenda/solicitudes/${id}`,
    { estado },
  );
  return data;
}

export async function obtenerHistorialPaciente(
  idSolicitud: number,
): Promise<HistorialPaciente> {
  const { data } = await api.get<HistorialPaciente>(
    `/citas/agenda/solicitudes/${idSolicitud}/historial`,
  );
  return data;
}

export async function agregarApunteCita(
  idSolicitud: number,
  contenido: string,
): Promise<ApunteCita> {
  const { data } = await api.post<ApunteCita>(
    `/citas/agenda/solicitudes/${idSolicitud}/apuntes`,
    { contenido },
  );
  return data;
}
