/**
 * Ficha completa de una atención:
 * - Tab "Historial y seguimiento": línea de tiempo cronológica + programación
 * - Tab "Citación y orientación": borrador editable + envío real con confirmación explícita
 */
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { obtenerAtencionConHistorial } from "../api/atenciones";
import api from "../api/client";
import type {
  AtencionConHistorial, SeguimientoCreate, CitacionCreate,
  TipoIntervencion, EstadoCaso, MedioComunicacion,
} from "../types";
import { BadgeEstado, BadgePrioridad, BadgeProgramacion } from "../components/ui/Badge";
import toast from "react-hot-toast";

type Tab = "historial" | "citacion";

const TIPOS_INTERVENCION: TipoIntervencion[] = [
  "SESION_INDIVIDUAL", "ORIENTACION", "CONTACTO_TELEFONICO",
  "REMISION_EXTERNA", "INASISTENCIA",
];
const ESTADOS_CASO: EstadoCaso[] = [
  "IDENTIFICADA", "CONTACTADA", "EN_SEGUIMIENTO",
  "PENDIENTE_SEGUIMIENTO", "CERRADA", "REMITIDA",
];

export default function FichaAtencion() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<AtencionConHistorial | null>(null);
  const [tab, setTab] = useState<Tab>("historial");
  const [cargando, setCargando] = useState(true);

  // Seguimiento
  const [showFormSeg, setShowFormSeg] = useState(false);
  const [seg, setSeg] = useState<SeguimientoCreate>({
    id_atencion: Number(id),
    fecha_seguimiento: new Date().toISOString().slice(0, 16),
    tipo_intervencion: "SESION_INDIVIDUAL",
    asistio_aprendiz: true,
    observaciones: "",
    estado_resultante: "EN_SEGUIMIENTO",
  });

  // Citación
  const [cit, setCit] = useState<CitacionCreate>({
    id_atencion: Number(id),
    asunto: "",
    contenido_borrador: "",
    correo_destino: "",
  });
  const [idCitacion, setIdCitacion] = useState<number | null>(null);
  const [confirmandoEnvio, setConfirmandoEnvio] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const cargar = async () => {
    if (!id) return;
    setCargando(true);
    try {
      const res = await obtenerAtencionConHistorial(Number(id));
      setData(res);
      // Precargar borrador de citación
      if (res.aprendiz) {
        setCit((prev) => ({
          ...prev,
          asunto: `Citación — ${res.aprendiz!.nombres} ${res.aprendiz!.apellidos}`,
          contenido_borrador: `Se le cita a la sesión de seguimiento psicosocial correspondiente al caso ${res.codigo_caso}.`,
          correo_destino: res.aprendiz!.correo ?? "",
        }));
      }
    } catch {
      toast.error("No se pudo cargar la atención.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, [id]);

  const guardarSeguimiento = async () => {
    try {
      await api.post("/seguimientos", seg);
      toast.success("Seguimiento registrado.");
      setShowFormSeg(false);
      cargar();
    } catch {
      toast.error("Error al guardar el seguimiento.");
    }
  };

  const guardarBorrador = async () => {
    try {
      if (idCitacion) {
        await api.patch(`/citaciones/${idCitacion}`, cit);
        toast.success("Borrador actualizado.");
      } else {
        const { data: nueva } = await api.post("/citaciones/", cit);
        setIdCitacion(nueva.id_citacion);
        toast.success("Borrador creado.");
      }
      cargar();
    } catch {
      toast.error("Error al guardar el borrador.");
    }
  };

  const enviarCitacion = async () => {
    if (!idCitacion) {
      toast.error("Guarde el borrador primero.");
      return;
    }
    setEnviando(true);
    try {
      await api.post(`/citaciones/${idCitacion}/enviar`, { confirmar_envio: true });
      toast.success("Citación enviada correctamente.");
      setConfirmandoEnvio(false);
      cargar();
    } catch {
      toast.error("Error al enviar la citación.");
    } finally {
      setEnviando(false);
    }
  };

  if (cargando) {
    return <div className="animate-pulse h-96 bg-white rounded-2xl" />;
  }
  if (!data) return <p className="text-sm text-gray-400">Atención no encontrada.</p>;

  const ap = data.aprendiz;
  const ahora = new Date();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Encabezado de ficha */}
      <div className="bg-espresso rounded-2xl p-6 text-pergamino">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="w-14 h-14 rounded-full bg-terracota/30 flex items-center justify-center text-2xl font-bold font-serif shrink-0">
            {ap?.nombres?.charAt(0) ?? "A"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-xl font-bold">
                {ap?.nombres} {ap?.apellidos}
              </h2>
              <BadgePrioridad prioridad={data.nivel_prioridad} />
            </div>
            <p className="text-arena text-sm mt-1">
              {ap?.tipo_documento} · {ap?.numero_documento} · {ap?.edad} años
            </p>
            <p className="text-arena/70 text-xs mt-0.5">{ap?.programa_formacion} · Ficha {ap?.ficha}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <BadgeEstado estado={data.estado_caso} />
          </div>
        </div>

        {/* Metadatos */}
        <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div>
            <p className="text-arena/50">Caso</p>
            <p className="font-mono font-medium">{data.codigo_caso}</p>
          </div>
          <div>
            <p className="text-arena/50">Ámbito</p>
            <p>{data.ambito}</p>
          </div>
          <div>
            <p className="text-arena/50">Fecha atención</p>
            <p>{new Date(data.fecha_atencion).toLocaleDateString("es-CO")}</p>
          </div>
          <div>
            <p className="text-arena/50">Contacto</p>
            <p>{ap?.correo ?? ap?.telefono ?? "—"}</p>
          </div>
        </div>
      </div>

      {/* Pestañas */}
      <div className="flex border-b border-arena">
        {(["historial", "citacion"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 ${
              tab === t
                ? "border-espresso text-espresso"
                : "border-transparent text-gray-400 hover:text-espresso"
            }`}
          >
            {t === "historial" ? "Historial y seguimiento" : "Citación y orientación"}
          </button>
        ))}
      </div>

      {/* ── Pestaña: Historial ───────────────────────────────── */}
      {tab === "historial" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="font-serif text-espresso font-semibold">Historial de sesiones</h3>
            <button
              onClick={() => setShowFormSeg(true)}
              className="inline-flex items-center gap-2 bg-espresso text-pergamino px-4 py-2 rounded-xl text-sm font-medium"
            >
              + Nueva sesión
            </button>
          </div>

          {/* Formulario de seguimiento */}
          {showFormSeg && (
            <div className="bg-white rounded-2xl border border-arena p-5 space-y-4">
              <h4 className="font-semibold text-espresso text-sm">Registrar sesión de seguimiento</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-espresso mb-1">Fecha y hora</label>
                  <input
                    type="datetime-local"
                    value={seg.fecha_seguimiento}
                    onChange={(e) => setSeg((s) => ({ ...s, fecha_seguimiento: e.target.value }))}
                    className="w-full border border-arena rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-espresso mb-1">Tipo de intervención</label>
                  <select
                    value={seg.tipo_intervencion}
                    onChange={(e) => setSeg((s) => ({ ...s, tipo_intervencion: e.target.value as TipoIntervencion }))}
                    className="w-full border border-arena rounded-xl px-3 py-2 text-sm"
                  >
                    {TIPOS_INTERVENCION.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso mb-1">Observaciones</label>
                <textarea
                  rows={3}
                  value={seg.observaciones}
                  onChange={(e) => setSeg((s) => ({ ...s, observaciones: e.target.value }))}
                  className="w-full border border-arena rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <label className="flex items-center gap-2 text-sm text-espresso">
                  <input
                    type="checkbox"
                    checked={seg.asistio_aprendiz}
                    onChange={(e) => setSeg((s) => ({ ...s, asistio_aprendiz: e.target.checked }))}
                    className="accent-espresso"
                  />
                  Aprendiz asistió a la sesión
                </label>
                <div>
                  <label className="block text-xs font-medium text-espresso mb-1">Estado resultante</label>
                  <select
                    value={seg.estado_resultante}
                    onChange={(e) => setSeg((s) => ({ ...s, estado_resultante: e.target.value as EstadoCaso }))}
                    className="w-full border border-arena rounded-xl px-3 py-2 text-sm"
                  >
                    {ESTADOS_CASO.map((e) => <option key={e} value={e}>{e.replace("_", " ")}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowFormSeg(false)} className="flex-1 border border-arena rounded-xl py-2 text-sm text-espresso">
                  Cancelar
                </button>
                <button onClick={guardarSeguimiento} className="flex-1 bg-espresso text-pergamino rounded-xl py-2 text-sm font-medium">
                  Guardar sesión
                </button>
              </div>
            </div>
          )}

          {/* Línea de tiempo */}
          {data.seguimientos.length === 0 ? (
            <div className="bg-white rounded-2xl border border-arena p-8 text-center text-sm text-gray-400">
              No hay sesiones de seguimiento registradas aún.
            </div>
          ) : (
            <div className="space-y-3">
              {data.seguimientos.map((s) => {
                const vencido = !s.asistio_aprendiz;
                return (
                  <div
                    key={s.id_seguimiento}
                    className={`bg-white rounded-xl border p-4 ${vencido ? "border-yellow-300" : "border-arena"}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono bg-crema px-2 py-0.5 rounded text-espresso">
                        Sesión #{s.numero_sesion}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(s.fecha_seguimiento).toLocaleDateString("es-CO")}
                      </span>
                      <BadgeEstado estado={s.estado_resultante} />
                      {vencido && (
                        <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">
                          Sin asistencia → Pendiente seguimiento
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-terracota mt-1.5">{s.tipo_intervencion.replace("_", " ")}</p>
                    <p className="text-sm text-espresso mt-1">{s.observaciones}</p>
                    <p className="text-xs text-gray-400 mt-1">Profesional #{s.id_profesional}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Programaciones próximas */}
          {data.programaciones.length > 0 && (
            <div>
              <h4 className="font-semibold text-espresso text-sm mb-3">Próximas sesiones programadas</h4>
              <div className="space-y-2">
                {data.programaciones.map((p) => {
                  const esVencido = p.estado_programacion === "VENCIDA" ||
                    (p.estado_programacion === "PENDIENTE" && new Date(p.fecha_programada) < ahora);
                  return (
                    <div
                      key={p.id_programacion}
                      className={`rounded-xl border p-3 flex items-center justify-between ${
                        esVencido ? "bg-alerta-suave border-alerta/20" : "bg-white border-arena"
                      }`}
                    >
                      <div>
                        <BadgeProgramacion
                          estado={esVencido ? "VENCIDA" : p.estado_programacion}
                          fechaVence={p.fecha_programada}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Profesional asignado #{p.id_profesional_asignado}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Pestaña: Citación ────────────────────────────────── */}
      {tab === "citacion" && (
        <div className="space-y-5">
          <div>
            <h3 className="font-serif text-espresso font-semibold">Citación y orientación</h3>
            <p className="text-xs text-gray-500 mt-1">
              Redacte la comunicación. El correo <strong>no se envía</strong> hasta que confirme explícitamente.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-arena p-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-espresso mb-1">Asunto</label>
              <input
                type="text"
                value={cit.asunto}
                onChange={(e) => setCit((c) => ({ ...c, asunto: e.target.value }))}
                className="w-full border border-arena rounded-xl px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-espresso mb-1">
                Contenido (editable libremente)
              </label>
              <textarea
                rows={8}
                value={cit.contenido_borrador}
                onChange={(e) => setCit((c) => ({ ...c, contenido_borrador: e.target.value }))}
                className="w-full border border-arena rounded-xl px-4 py-2.5 text-sm font-serif"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-espresso mb-1">
                Correo destino
              </label>
              <input
                type="email"
                value={cit.correo_destino ?? ""}
                onChange={(e) => setCit((c) => ({ ...c, correo_destino: e.target.value }))}
                className="w-full border border-arena rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={guardarBorrador}
                className="flex-1 border border-espresso text-espresso rounded-xl py-2.5 text-sm font-medium hover:bg-crema transition-colors"
              >
                💾 Guardar borrador
              </button>
              <button
                onClick={() => setConfirmandoEnvio(true)}
                className="flex-1 bg-espresso text-pergamino rounded-xl py-2.5 text-sm font-semibold hover:bg-oxido transition-colors"
              >
                ✉ Enviar por correo
              </button>
            </div>
          </div>

          {/* Historial de citaciones enviadas */}
          {data.citaciones.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-espresso mb-3">Comunicaciones anteriores</h4>
              <div className="space-y-2">
                {data.citaciones.map((c) => (
                  <div key={c.id_citacion} className="bg-white rounded-xl border border-arena p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-espresso">{c.asunto}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        c.estado_envio === "REALIZADA"
                          ? "bg-salvia/20 text-green-800"
                          : c.estado_envio === "CANCELADA"
                          ? "bg-alerta-suave text-alerta"
                          : "bg-arena text-espresso"
                      }`}>
                        {c.estado_envio}
                      </span>
                    </div>
                    {c.fecha_realizacion && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        Enviado: {new Date(c.fecha_realizacion).toLocaleDateString("es-CO")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal de confirmación de envío */}
      {confirmandoEnvio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="font-serif text-espresso text-lg font-bold">Confirmar envío</h3>
            <p className="text-sm text-gray-600">
              ¿Confirma que desea enviar esta citación por correo electrónico a{" "}
              <strong>{cit.correo_destino}</strong>?
              Esta acción quedará registrada en la bitácora de auditoría.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmandoEnvio(false)}
                className="flex-1 border border-arena rounded-xl py-2.5 text-sm text-espresso"
              >
                Cancelar
              </button>
              <button
                onClick={enviarCitacion}
                disabled={enviando}
                className="flex-1 bg-espresso text-pergamino rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50"
              >
                {enviando ? "Enviando…" : "Sí, enviar ahora"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
