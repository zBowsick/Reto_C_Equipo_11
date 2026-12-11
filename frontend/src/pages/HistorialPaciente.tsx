import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { agregarApunteCita, obtenerHistorialPaciente } from "../api/citas";
import type { HistorialPaciente } from "../types";

function fechaHora(fecha: string): string {
  return new Date(fecha).toLocaleString("es-CO", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

export default function HistorialPacientePage() {
  const { idSolicitud } = useParams<{ idSolicitud: string }>();
  const [historial, setHistorial] = useState<HistorialPaciente | null>(null);
  const [cargando, setCargando] = useState(true);
  const [formularioAbierto, setFormularioAbierto] = useState<number | null>(null);
  const [borradores, setBorradores] = useState<Record<number, string>>({});
  const [guardando, setGuardando] = useState<number | null>(null);

  const cargarHistorial = useCallback(async () => {
    if (!idSolicitud) return;
    const data = await obtenerHistorialPaciente(Number(idSolicitud));
    setHistorial(data);
  }, [idSolicitud]);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    cargarHistorial()
      .catch(() => {
        if (vigente) toast.error("No se pudo cargar el historial del paciente.");
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => { vigente = false; };
  }, [cargarHistorial]);

  const guardarApunte = async (idCita: number) => {
    const contenido = (borradores[idCita] ?? "").trim();
    if (contenido.length < 10) {
      toast.error("El apunte debe tener al menos 10 caracteres.");
      return;
    }

    setGuardando(idCita);
    try {
      await agregarApunteCita(idCita, contenido);
      setBorradores((actuales) => ({ ...actuales, [idCita]: "" }));
      setFormularioAbierto(null);
      toast.success("Apunte agregado al historial.");
      try {
        await cargarHistorial();
      } catch {
        toast.error("El apunte se guardó, pero no se pudo actualizar el historial.");
      }
    } catch {
      toast.error("No se pudo guardar el apunte.");
    } finally {
      setGuardando(null);
    }
  };

  if (cargando) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white" />;
  }
  if (!historial) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-[#725d53]">No se encontró el historial de este paciente.</p>
        <Link to="/agenda" className="text-sm font-semibold text-terracota hover:underline">
          Volver a la agenda
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to="/agenda" className="text-[10px] font-semibold text-terracota hover:underline">
            ← Volver a la agenda
          </Link>
          <p className="eyebrow mb-1 mt-3">Registro confidencial</p>
          <h1 className="font-serif text-2xl font-bold text-espresso">Historial del paciente</h1>
          <p className="mt-1 text-sm text-[#725d53]">
            {historial.nombre_aprendiz} · {historial.tipo_documento} {historial.numero_documento}
          </p>
        </div>
        <span className="rounded-full bg-[#e6f0e9] px-3 py-1.5 text-[10px] font-semibold text-[#42634e]">
          {historial.citas.length} {historial.citas.length === 1 ? "cita confirmada" : "citas confirmadas"}
        </span>
      </header>

      <section aria-label="Historial cronológico de citas" className="space-y-4">
        {historial.citas.map((cita) => (
          <article key={cita.id_solicitud} className="soft-card space-y-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-espresso">{fechaHora(cita.fecha_hora_inicio)}</p>
                <p className="mt-1 text-[10px] text-[#89776e]">
                  Finaliza {fechaHora(cita.fecha_hora_fin)}
                </p>
              </div>
              <span className="rounded-full bg-[#e6f0e9] px-2.5 py-1 text-[9px] font-semibold text-[#42634e]">
                Confirmada
              </span>
            </div>

            <div className="rounded-xl bg-[#faf4ef] p-3">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-[#98867b]">Motivo de consulta</p>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-[#725d53]">{cita.motivo}</p>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-espresso">Apuntes de la cita</h2>
              {cita.apuntes.length === 0 ? (
                <p className="rounded-lg border border-dashed border-arena px-3 py-3 text-[10px] text-[#89776e]">
                  Aún no hay apuntes para esta cita.
                </p>
              ) : (
                cita.apuntes.map((apunte) => (
                  <div key={apunte.id_apunte} className="rounded-xl border border-arena bg-white p-3">
                    <p className="whitespace-pre-wrap text-xs leading-5 text-[#3d2b1f]">{apunte.contenido}</p>
                    <p className="mt-2 text-[9px] text-[#98867b]">
                      Registrado {fechaHora(apunte.fecha_registro)}
                    </p>
                  </div>
                ))
              )}
            </div>

            {formularioAbierto === cita.id_solicitud ? (
              <div className="space-y-2">
                <label htmlFor={`apunte-${cita.id_solicitud}`} className="block text-[10px] font-semibold text-espresso">
                  Nuevo apunte
                </label>
                <textarea
                  id={`apunte-${cita.id_solicitud}`}
                  maxLength={5000}
                  rows={4}
                  value={borradores[cita.id_solicitud] ?? ""}
                  onChange={(event) => setBorradores((actuales) => ({
                    ...actuales,
                    [cita.id_solicitud]: event.target.value,
                  }))}
                  placeholder="Registra los apuntes relevantes de esta cita..."
                  className="w-full rounded-xl border border-arena bg-white px-3 py-2.5 text-xs leading-5 text-espresso outline-none focus:border-terracota"
                />
                <p className="text-right text-[9px] text-[#98867b]">
                  {(borradores[cita.id_solicitud] ?? "").length}/5000
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFormularioAbierto(null)}
                    className="rounded-lg border border-arena px-3 py-2 text-[10px] font-semibold text-[#725d53]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={guardando === cita.id_solicitud}
                    onClick={() => void guardarApunte(cita.id_solicitud)}
                    className="rounded-lg bg-espresso px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-60"
                  >
                    {guardando === cita.id_solicitud ? "Guardando..." : "Guardar apunte"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setFormularioAbierto(cita.id_solicitud)}
                className="rounded-lg bg-espresso px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-oxido"
              >
                + Agregar apunte
              </button>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
