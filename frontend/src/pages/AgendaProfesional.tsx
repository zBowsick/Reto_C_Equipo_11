import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import Icon from "../components/ui/Icon";
import {
  listarMiDisponibilidad,
  listarSolicitudesRecibidas,
  publicarDisponibilidad,
  responderSolicitud,
  retirarDisponibilidad,
} from "../api/citas";
import type { DisponibilidadCita, SolicitudCita } from "../types";

function fechaHora(fecha: string): string {
  return new Date(fecha).toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function hora(fecha: string): string {
  return new Date(fecha).toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const ETIQUETA_ESTADO: Record<SolicitudCita["estado"], string> = {
  PENDIENTE: "Pendiente",
  CONFIRMADA: "Confirmada",
  RECHAZADA: "Rechazada",
  CANCELADA: "Cancelada",
};

export default function AgendaProfesional() {
  const navigate = useNavigate();
  const [disponibilidad, setDisponibilidad] = useState<DisponibilidadCita[]>([]);
  const [solicitudes, setSolicitudes] = useState<SolicitudCita[]>([]);
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const cargarAgenda = useCallback(async () => {
    const [horarios, citas] = await Promise.all([
      listarMiDisponibilidad(),
      listarSolicitudesRecibidas(),
    ]);
    setDisponibilidad(horarios);
    setSolicitudes(citas);
  }, []);

  useEffect(() => {
    cargarAgenda()
      .catch(() => toast.error("No se pudo cargar tu agenda."))
      .finally(() => setCargando(false));
  }, [cargarAgenda]);

  const horariosOcupados = useMemo(
    () =>
      new Set(
        solicitudes
          .filter((solicitud) => ["PENDIENTE", "CONFIRMADA"].includes(solicitud.estado))
          .map((solicitud) => solicitud.id_disponibilidad),
      ),
    [solicitudes],
  );

  const publicarHorario = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!inicio || !fin || new Date(fin) <= new Date(inicio)) {
      toast.error("La hora de fin debe ser posterior a la de inicio.");
      return;
    }

    setGuardando(true);
    try {
      await publicarDisponibilidad({
        fecha_hora_inicio: new Date(inicio).toISOString(),
        fecha_hora_fin: new Date(fin).toISOString(),
      });
      setInicio("");
      setFin("");
      await cargarAgenda();
      toast.success("Horario publicado para solicitudes.");
    } catch {
      toast.error("No se pudo publicar el horario. Revisa que no se cruce con otro.");
    } finally {
      setGuardando(false);
    }
  };

  const retirarHorario = async (id: number) => {
    try {
      await retirarDisponibilidad(id);
      await cargarAgenda();
      toast.success("Horario retirado.");
    } catch {
      toast.error("No puedes retirar un horario con una cita pendiente o confirmada.");
    }
  };

  const responder = async (
    id: number,
    estado: "CONFIRMADA" | "RECHAZADA",
  ) => {
    try {
      await responderSolicitud(id, estado);
      await cargarAgenda();
      toast.success(estado === "CONFIRMADA" ? "Cita confirmada." : "Solicitud rechazada.");
    } catch {
      toast.error("No se pudo actualizar la solicitud.");
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow mb-1">Agenda interna</p>
        <h1 className="font-serif text-2xl font-bold text-espresso">Disponibilidad y citas</h1>
        <p className="mt-1 text-[11px] text-[#89776e]">
          Publica horarios y revisa las solicitudes asignadas a tu agenda.
        </p>
      </header>

      <section className="soft-card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7e5dc] text-terracota"><Icon name="chart" size={18} /></span>
          <div>
            <h2 className="font-serif text-[15px] font-bold text-espresso">Publicar disponibilidad</h2>
            <p className="text-[9px] text-[#958278]">Cada intervalo publicado aparece como un horario reservable.</p>
          </div>
        </div>
        <form onSubmit={publicarHorario} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block text-[10px] font-semibold text-espresso">
            Desde
            <input
              required
              type="datetime-local"
              value={inicio}
              onChange={(event) => setInicio(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[11px] font-normal outline-none focus:border-terracota"
            />
          </label>
          <label className="block text-[10px] font-semibold text-espresso">
            Hasta
            <input
              required
              type="datetime-local"
              value={fin}
              onChange={(event) => setFin(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[11px] font-normal outline-none focus:border-terracota"
            />
          </label>
          <button
            type="submit"
            disabled={guardando}
            className="flex h-10 items-center justify-center gap-2 rounded-lg bg-terracota px-4 text-[10px] font-bold text-white transition hover:bg-oxido disabled:opacity-60"
          >
            {guardando ? "Publicando..." : "Añadir horario"}
          </button>
        </form>
      </section>

      <section className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <article className="soft-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="eyebrow mb-1">Calendario</p>
              <h2 className="font-serif text-lg font-bold text-espresso">Mis horarios</h2>
            </div>
            <span className="rounded-full bg-[#f7e5dc] px-2.5 py-1 text-[9px] font-bold text-terracota">{disponibilidad.length}</span>
          </div>
          {cargando ? (
            <p className="text-[10px] text-[#89776e]">Cargando agenda...</p>
          ) : disponibilidad.length === 0 ? (
            <p className="rounded-xl bg-[#faf4ef] p-3 text-[10px] text-[#725d53]">Aún no has publicado horarios futuros.</p>
          ) : (
            <div className="space-y-2">
              {disponibilidad.map((slot) => (
                <div key={slot.id_disponibilidad} className="flex items-center justify-between gap-3 rounded-xl border border-[#eee5dd] bg-white p-3">
                  <div>
                    <p className="text-[10px] font-semibold text-espresso">{fechaHora(slot.fecha_hora_inicio)}</p>
                    <p className="mt-1 text-[9px] text-[#89776e]">
                      Hasta {hora(slot.fecha_hora_fin)}
                      {horariosOcupados.has(slot.id_disponibilidad) ? " · Reservado" : " · Disponible"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={horariosOcupados.has(slot.id_disponibilidad)}
                    onClick={() => void retirarHorario(slot.id_disponibilidad)}
                    className="shrink-0 rounded-lg border border-arena px-2.5 py-1.5 text-[9px] font-semibold text-[#725d53] hover:border-terracota hover:text-terracota disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Retirar
                  </button>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="soft-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="eyebrow mb-1">Solicitudes</p>
              <h2 className="font-serif text-lg font-bold text-espresso">Citas recibidas</h2>
            </div>
            <span className="rounded-full bg-[#f7e5dc] px-2.5 py-1 text-[9px] font-bold text-terracota">
              {solicitudes.filter((solicitud) => solicitud.estado === "PENDIENTE").length} pendientes
            </span>
          </div>
          {cargando ? (
            <p className="text-[10px] text-[#89776e]">Cargando solicitudes...</p>
          ) : solicitudes.length === 0 ? (
            <p className="rounded-xl bg-[#faf4ef] p-3 text-[10px] text-[#725d53]">No has recibido solicitudes de cita.</p>
          ) : (
            <div className="space-y-3">
              {solicitudes.map((solicitud) => (
                <div key={solicitud.id_solicitud} className="rounded-xl border border-[#eee5dd] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-espresso">{solicitud.nombre_aprendiz}</p>
                      <p className="mt-1 text-[9px] text-[#725d53]">
                        {solicitud.tipo_documento} {solicitud.numero_documento} · {solicitud.correo_institucional}
                      </p>
                      <p className="mt-1 text-[9px] text-[#725d53]">
                        {solicitud.telefono} · {solicitud.programa_formacion} · Ficha {solicitud.ficha}
                      </p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${
                      solicitud.estado === "CONFIRMADA"
                        ? "bg-[#e6f0e9] text-[#42634e]"
                        : solicitud.estado === "PENDIENTE"
                          ? "bg-[#fff2d6] text-[#80621f]"
                          : "bg-[#f3ece7] text-[#725d53]"
                    }`}>
                      {ETIQUETA_ESTADO[solicitud.estado]}
                    </span>
                  </div>
                  <p className="mt-3 text-[10px] font-semibold text-espresso">
                    {fechaHora(solicitud.fecha_hora_inicio)} – {hora(solicitud.fecha_hora_fin)}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-[#725d53]">{solicitud.motivo}</p>
                  {solicitud.estado === "PENDIENTE" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void responder(solicitud.id_solicitud, "CONFIRMADA")}
                        className="rounded-lg bg-[#557263] px-3 py-2 text-[9px] font-bold text-white hover:bg-[#405b4c]"
                      >
                        Confirmar cita
                      </button>
                      <button
                        type="button"
                        onClick={() => void responder(solicitud.id_solicitud, "RECHAZADA")}
                        className="rounded-lg border border-arena px-3 py-2 text-[9px] font-bold text-[#725d53] hover:border-alerta hover:text-alerta"
                      >
                        Rechazar
                      </button>
                    </div>
                  )}
                  {solicitud.estado === "CONFIRMADA" && (
                    <button
                      type="button"
                      onClick={() => navigate(`/agenda/historial/${solicitud.id_solicitud}`)}
                      className="mt-3 rounded-lg bg-[#557263] px-3 py-2 text-[9px] font-bold text-white hover:bg-[#405b4c]"
                    >
                      Historial y apuntes
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
