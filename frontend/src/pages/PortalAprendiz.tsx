import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import Icon from "../components/ui/Icon";
import { useAuth } from "../context/AuthContext";
import { actualizarMiPerfil, obtenerMiPerfil } from "../api/auth";
import {
  cancelarSolicitud,
  listarHorariosDisponibles,
  listarMisSolicitudes,
  listarProfesionalesCitas,
  solicitarCita,
} from "../api/citas";
import type {
  DisponibilidadCita,
  ProfesionalCitas,
  SolicitudCita,
  UsuarioPerfil,
  UsuarioPerfilUpdate,
} from "../types";

const FECHA_INICIAL = {
  motivo: "",
  telefono: "",
  programa_formacion: "",
  ficha: "",
};

function claveFechaLocal(fecha: string): string {
  const date = new Date(fecha);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function etiquetaFecha(fecha: string): string {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function etiquetaHora(fecha: string): string {
  return new Date(fecha).toLocaleTimeString("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function etiquetaFechaHora(fecha: string): string {
  return new Date(fecha).toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const ESTADO_CITA: Record<SolicitudCita["estado"], string> = {
  PENDIENTE: "Pendiente de confirmación",
  CONFIRMADA: "Confirmada",
  RECHAZADA: "No confirmada",
  CANCELADA: "Cancelada",
};

export default function PortalAprendiz() {
  const { sesion, cerrarSesion } = useAuth();
  const [profesionales, setProfesionales] = useState<ProfesionalCitas[]>([]);
  const [disponibilidades, setDisponibilidades] = useState<DisponibilidadCita[]>([]);
  const [solicitudes, setSolicitudes] = useState<SolicitudCita[]>([]);
  const [idProfesional, setIdProfesional] = useState("");
  const [fechaElegida, setFechaElegida] = useState("");
  const [idDisponibilidad, setIdDisponibilidad] = useState("");
  const [form, setForm] = useState(FECHA_INICIAL);
  const [perfil, setPerfil] = useState<UsuarioPerfil | null>(null);
  const [formPerfil, setFormPerfil] = useState<UsuarioPerfilUpdate>({});
  const [editarPerfil, setEditarPerfil] = useState(false);
  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [cargandoHorarios, setCargandoHorarios] = useState(false);

  const cargarSolicitudes = useCallback(async () => {
    setSolicitudes(await listarMisSolicitudes());
  }, []);

  useEffect(() => {
    let vigente = true;
    obtenerMiPerfil()
      .then((datos) => {
        if (!vigente) return;
        setPerfil(datos);
        setFormPerfil({
          tipo_documento: datos.tipo_documento,
          numero_documento: datos.numero_documento,
          nombres: datos.nombres,
          apellidos: datos.apellidos,
          correo_institucional: datos.correo_institucional,
          telefono: datos.telefono,
          edad: datos.edad,
          medio_comunicacion_preferido: datos.medio_comunicacion_preferido,
          programa_formacion: datos.programa_formacion,
          ficha: datos.ficha,
          sede: datos.sede,
          contacto_emergencia_nombre: datos.contacto_emergencia_nombre,
          contacto_emergencia_parentesco: datos.contacto_emergencia_parentesco,
          contacto_emergencia_telefono: datos.contacto_emergencia_telefono,
        });
        setForm((actual) => ({
          ...actual,
          telefono: datos.telefono ?? actual.telefono,
          programa_formacion: datos.programa_formacion ?? actual.programa_formacion,
          ficha: datos.ficha ?? actual.ficha,
        }));
      })
      .catch(() => toast.error("No se pudo cargar tu perfil."));
    Promise.all([listarProfesionalesCitas(), listarMisSolicitudes()])
      .then(([listaProfesionales, listaSolicitudes]) => {
        if (!vigente) return;
        setProfesionales(listaProfesionales);
        setSolicitudes(listaSolicitudes);
      })
      .catch(() => toast.error("No se pudo cargar tu agenda."));
    return () => {
      vigente = false;
    };
  }, []);

  const actualizarCampoPerfil = <K extends keyof UsuarioPerfilUpdate,>(
    campo: K,
    valor: UsuarioPerfilUpdate[K],
  ) => {
    setFormPerfil((actual) => ({ ...actual, [campo]: valor }));
  };

  const guardarPerfil = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!perfil) return;
    setGuardandoPerfil(true);
    try {
      const datosActualizados = await actualizarMiPerfil({
        ...formPerfil,
        telefono: formPerfil.telefono?.trim() || null,
      });
      setPerfil(datosActualizados);
      setFormPerfil({
        tipo_documento: datosActualizados.tipo_documento,
        numero_documento: datosActualizados.numero_documento,
        nombres: datosActualizados.nombres,
        apellidos: datosActualizados.apellidos,
        correo_institucional: datosActualizados.correo_institucional,
        telefono: datosActualizados.telefono,
        edad: datosActualizados.edad,
        medio_comunicacion_preferido: datosActualizados.medio_comunicacion_preferido,
        programa_formacion: datosActualizados.programa_formacion,
        ficha: datosActualizados.ficha,
        sede: datosActualizados.sede,
        contacto_emergencia_nombre: datosActualizados.contacto_emergencia_nombre,
        contacto_emergencia_parentesco: datosActualizados.contacto_emergencia_parentesco,
        contacto_emergencia_telefono: datosActualizados.contacto_emergencia_telefono,
      });
      setForm((actual) => ({
        ...actual,
        telefono: datosActualizados.telefono ?? "",
        programa_formacion: datosActualizados.programa_formacion ?? "",
        ficha: datosActualizados.ficha ?? "",
      }));
      setEditarPerfil(false);
      toast.success("Tu perfil se actualizó correctamente.");
    } catch {
      toast.error("No se pudo actualizar tu perfil. Verifica los datos e inténtalo de nuevo.");
    } finally {
      setGuardandoPerfil(false);
    }
  };

  useEffect(() => {
    if (!idProfesional) {
      setDisponibilidades([]);
      setFechaElegida("");
      setIdDisponibilidad("");
      return;
    }

    let vigente = true;
    setCargandoHorarios(true);
    listarHorariosDisponibles(Number(idProfesional))
      .then((horarios) => {
        if (vigente) setDisponibilidades(horarios);
      })
      .catch(() => toast.error("No se pudieron consultar los horarios disponibles."))
      .finally(() => {
        if (vigente) setCargandoHorarios(false);
      });
    return () => {
      vigente = false;
    };
  }, [idProfesional]);

  const fechasDisponibles = useMemo(
    () => [...new Set(disponibilidades.map((slot) => claveFechaLocal(slot.fecha_hora_inicio)))],
    [disponibilidades],
  );
  const horariosDeLaFecha = useMemo(
    () =>
      disponibilidades.filter(
        (slot) => claveFechaLocal(slot.fecha_hora_inicio) === fechaElegida,
      ),
    [disponibilidades, fechaElegida],
  );

  useEffect(() => {
    if (!fechasDisponibles.includes(fechaElegida)) {
      setFechaElegida(fechasDisponibles[0] ?? "");
    }
  }, [fechasDisponibles, fechaElegida]);

  useEffect(() => {
    if (
      !horariosDeLaFecha.some(
        (slot) => String(slot.id_disponibilidad) === idDisponibilidad,
      )
    ) {
      setIdDisponibilidad("");
    }
  }, [horariosDeLaFecha, idDisponibilidad]);

  const enviarSolicitud = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!idDisponibilidad) {
      toast.error("Selecciona un horario disponible.");
      return;
    }

    setCargando(true);
    try {
      await solicitarCita({
        ...form,
        id_disponibilidad: Number(idDisponibilidad),
      });
      toast.success("Solicitud enviada. El especialista debe confirmarla.");
      setForm(FECHA_INICIAL);
      setIdDisponibilidad("");
      await Promise.all([
        cargarSolicitudes(),
        listarHorariosDisponibles(Number(idProfesional)).then(setDisponibilidades),
      ]);
    } catch {
      toast.error("No se pudo solicitar la cita. Actualiza los horarios e inténtalo de nuevo.");
    } finally {
      setCargando(false);
    }
  };

  const cancelar = async (id: number) => {
    try {
      await cancelarSolicitud(id);
      await Promise.all([
        cargarSolicitudes(),
        idProfesional
          ? listarHorariosDisponibles(Number(idProfesional)).then(setDisponibilidades)
          : Promise.resolve(),
      ]);
      toast.success("Solicitud cancelada.");
    } catch {
      toast.error("No se pudo cancelar la solicitud.");
    }
  };

  return (
    <div className="min-h-screen bg-crema">
      <header className="flex h-[62px] items-center justify-between border-b border-arena/70 bg-[#fffdfa] px-5 sm:px-8">
        <Link to="/portal" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-terracota text-white"><Icon name="shield" size={18} /></span>
          <span>
            <strong className="block font-serif text-[17px] leading-none text-espresso">Conecta</strong>
            <small className="mt-1 block text-[8px] uppercase tracking-[0.14em] text-[#927f75]">Espacio del aprendiz</small>
          </span>
        </Link>
        <button onClick={cerrarSesion} className="inline-flex items-center gap-2 text-[10px] font-semibold text-[#725d53] hover:text-terracota">
          <Icon name="logout" size={14} /> Cerrar sesión
        </button>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p className="eyebrow mb-2">Cuenta personal</p>
        <h1 className="font-serif text-2xl font-bold text-espresso">Hola, {perfil?.nombres ?? sesion?.nombres}</h1>
        <p className="mt-1 text-[11px] text-[#89776e]">Solicita una cita y consulta el estado de tus solicitudes.</p>

        <section className="mt-6 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
          <article className="soft-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f7e5dc] text-terracota"><Icon name="users" size={19} /></span>
              <div>
                <h2 className="font-serif text-[15px] font-bold text-espresso">Mi perfil</h2>
                <p className="text-[9px] text-[#958278]">Datos asociados a tu acceso</p>
              </div>
              </div>
              {!editarPerfil && (
                <button type="button" onClick={() => setEditarPerfil(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-arena px-3 py-2 text-[9px] font-semibold text-[#725d53] hover:border-terracota hover:text-terracota">
                  Editar perfil
                </button>
              )}
            </div>
            {editarPerfil ? (
              <form onSubmit={guardarPerfil} className="mt-4 border-t border-[#eee5dd] pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-[9px] font-semibold text-espresso">Tipo de documento
                    <select required value={formPerfil.tipo_documento ?? ""} onChange={(e) => actualizarCampoPerfil("tipo_documento", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota">
                      <option value="CC">CC</option><option value="TI">TI</option><option value="CE">CE</option><option value="PAS">PAS</option>
                    </select>
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Número de documento
                    <input required minLength={4} maxLength={25} value={formPerfil.numero_documento ?? ""} onChange={(e) => actualizarCampoPerfil("numero_documento", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Nombres
                    <input required minLength={2} maxLength={100} value={formPerfil.nombres ?? ""} onChange={(e) => actualizarCampoPerfil("nombres", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Apellidos
                    <input required minLength={2} maxLength={100} value={formPerfil.apellidos ?? ""} onChange={(e) => actualizarCampoPerfil("apellidos", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Correo electrónico
                    <input required type="email" maxLength={150} value={formPerfil.correo_institucional ?? ""} onChange={(e) => actualizarCampoPerfil("correo_institucional", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Teléfono
                    <input type="tel" minLength={7} maxLength={25} value={formPerfil.telefono ?? ""} onChange={(e) => actualizarCampoPerfil("telefono", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Edad
                    <input required type="number" min={14} max={100} value={formPerfil.edad ?? ""} onChange={(e) => actualizarCampoPerfil("edad", e.target.value ? Number(e.target.value) : null)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Medio de comunicación preferido
                    <select required value={formPerfil.medio_comunicacion_preferido ?? ""} onChange={(e) => actualizarCampoPerfil("medio_comunicacion_preferido", e.target.value as UsuarioPerfilUpdate["medio_comunicacion_preferido"])} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota">
                      <option value="LLAMADA">Llamada</option><option value="WHATSAPP">WhatsApp</option><option value="CORREO">Correo</option><option value="PRESENCIAL">Presencial</option>
                    </select>
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Programa de formación
                    <input required minLength={3} maxLength={180} value={formPerfil.programa_formacion ?? ""} onChange={(e) => actualizarCampoPerfil("programa_formacion", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Número de ficha
                    <input required maxLength={25} value={formPerfil.ficha ?? ""} onChange={(e) => actualizarCampoPerfil("ficha", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Sede
                    <input required minLength={2} maxLength={100} value={formPerfil.sede ?? ""} onChange={(e) => actualizarCampoPerfil("sede", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Contacto de emergencia
                    <input required minLength={2} maxLength={150} value={formPerfil.contacto_emergencia_nombre ?? ""} onChange={(e) => actualizarCampoPerfil("contacto_emergencia_nombre", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso">Parentesco
                    <input required minLength={2} maxLength={50} value={formPerfil.contacto_emergencia_parentesco ?? ""} onChange={(e) => actualizarCampoPerfil("contacto_emergencia_parentesco", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                  <label className="text-[9px] font-semibold text-espresso sm:col-span-2">Teléfono de emergencia
                    <input required type="tel" minLength={7} maxLength={25} value={formPerfil.contacto_emergencia_telefono ?? ""} onChange={(e) => actualizarCampoPerfil("contacto_emergencia_telefono", e.target.value)} className="mt-1.5 h-9 w-full rounded-lg border border-arena bg-white px-2.5 text-[10px] font-normal outline-none focus:border-terracota" />
                  </label>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <button type="button" onClick={() => setEditarPerfil(false)} className="rounded-lg border border-arena px-3 py-2 text-[9px] font-semibold text-[#725d53] hover:bg-crema">Cancelar</button>
                  <button type="submit" disabled={guardandoPerfil} className="rounded-lg bg-terracota px-3 py-2 text-[9px] font-bold text-white hover:bg-oxido disabled:opacity-60">{guardandoPerfil ? "Guardando..." : "Guardar perfil"}</button>
                </div>
              </form>
            ) : (
              <dl className="mt-5 grid gap-x-4 gap-y-3 border-t border-[#eee5dd] pt-4 sm:grid-cols-2">
                <div><dt className="text-[8px] uppercase tracking-wide text-[#98867b]">Nombre</dt><dd className="mt-1 text-[10px] font-semibold text-espresso">{perfil?.nombres ?? sesion?.nombres} {perfil?.apellidos ?? sesion?.apellidos}</dd></div>
                <div><dt className="text-[8px] uppercase tracking-wide text-[#98867b]">Documento</dt><dd className="mt-1 text-[10px] font-semibold text-espresso">{perfil?.tipo_documento ?? "—"} {perfil?.numero_documento ?? ""}</dd></div>
                <div><dt className="text-[8px] uppercase tracking-wide text-[#98867b]">Correo</dt><dd className="mt-1 break-all text-[10px] font-semibold text-espresso">{perfil?.correo_institucional ?? "—"}</dd></div>
                <div><dt className="text-[8px] uppercase tracking-wide text-[#98867b]">Teléfono</dt><dd className="mt-1 text-[10px] font-semibold text-espresso">{perfil?.telefono || "No registrado"}</dd></div>
                <div><dt className="text-[8px] uppercase tracking-wide text-[#98867b]">Edad</dt><dd className="mt-1 text-[10px] font-semibold text-espresso">{perfil?.edad ?? "—"}</dd></div>
                <div><dt className="text-[8px] uppercase tracking-wide text-[#98867b]">Formación / ficha</dt><dd className="mt-1 text-[10px] font-semibold text-espresso">{perfil?.programa_formacion ?? "—"} · {perfil?.ficha ?? "—"}</dd></div>
                <div><dt className="text-[8px] uppercase tracking-wide text-[#98867b]">Sede</dt><dd className="mt-1 text-[10px] font-semibold text-espresso">{perfil?.sede ?? "—"}</dd></div>
                <div><dt className="text-[8px] uppercase tracking-wide text-[#98867b]">Contacto de emergencia</dt><dd className="mt-1 text-[10px] font-semibold text-espresso">{perfil?.contacto_emergencia_nombre ?? "—"} {perfil?.contacto_emergencia_telefono ? `· ${perfil.contacto_emergencia_telefono}` : ""}</dd></div>
              </dl>
            )}
          </article>

          <aside className="rounded-2xl bg-espresso p-5 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#e2a283]"><Icon name="lock" size={18} /></span>
            <h2 className="mt-3 font-serif text-[15px] font-bold">Tu privacidad importa</h2>
            <p className="mt-2 text-[10px] leading-5 text-white/70">
              Tus datos de cuenta se usan automáticamente. Solo el especialista asignado podrá consultar los datos y el motivo de esta solicitud.
            </p>
          </aside>
        </section>

        <section className="soft-card mt-5 p-5 sm:p-6">
          <div className="mb-5">
            <p className="eyebrow mb-1">Agenda interna</p>
            <h2 className="font-serif text-xl font-bold text-espresso">Solicitar una cita</h2>
            <p className="mt-1 text-[10px] leading-5 text-[#89776e]">
              Elige un horario publicado por el especialista. La solicitud reserva temporalmente ese espacio y queda pendiente de confirmación.
            </p>
          </div>

          {profesionales.length === 0 ? (
            <p className="rounded-xl bg-[#faf4ef] p-4 text-[11px] text-[#725d53]">
              Por ahora no hay especialistas disponibles para agendar.
            </p>
          ) : (
            <form onSubmit={enviarSolicitud} className="grid gap-4 md:grid-cols-2">
              <label className="block text-[10px] font-semibold text-espresso">
                Especialista
                <select
                  required
                  value={idProfesional}
                  onChange={(event) => {
                    setIdProfesional(event.target.value);
                    setDisponibilidades([]);
                    setFechaElegida("");
                    setIdDisponibilidad("");
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[11px] font-normal outline-none focus:border-terracota"
                >
                  <option value="">Selecciona un especialista</option>
                  {profesionales.map((profesional) => (
                    <option key={profesional.id_usuario} value={profesional.id_usuario}>
                      {profesional.nombres} {profesional.apellidos}
                      {profesional.cargo_especialidad ? ` · ${profesional.cargo_especialidad}` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[10px] font-semibold text-espresso">
                Fecha disponible
                <select
                  required
                  value={fechaElegida}
                  onChange={(event) => {
                    setFechaElegida(event.target.value);
                    setIdDisponibilidad("");
                  }}
                  disabled={!fechasDisponibles.length}
                  className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[11px] font-normal outline-none focus:border-terracota disabled:bg-[#f5f0eb]"
                >
                  <option value="">
                    {cargandoHorarios ? "Consultando agenda..." : "No hay fechas disponibles"}
                  </option>
                  {fechasDisponibles.map((fecha) => (
                    <option key={fecha} value={fecha}>{etiquetaFecha(fecha)}</option>
                  ))}
                </select>
              </label>

              <label className="block text-[10px] font-semibold text-espresso">
                Horario
                <select
                  required
                  value={idDisponibilidad}
                  onChange={(event) => setIdDisponibilidad(event.target.value)}
                  disabled={!horariosDeLaFecha.length}
                  className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[11px] font-normal outline-none focus:border-terracota disabled:bg-[#f5f0eb]"
                >
                  <option value="">Selecciona un horario</option>
                  {horariosDeLaFecha.map((slot) => (
                    <option key={slot.id_disponibilidad} value={slot.id_disponibilidad}>
                      {etiquetaHora(slot.fecha_hora_inicio)} – {etiquetaHora(slot.fecha_hora_fin)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[10px] font-semibold text-espresso">
                Teléfono de contacto
                <input
                  required
                  minLength={7}
                  maxLength={25}
                  value={form.telefono}
                  onChange={(event) => setForm({ ...form, telefono: event.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[11px] font-normal outline-none focus:border-terracota"
                />
              </label>

              <label className="block text-[10px] font-semibold text-espresso">
                Programa de formación
                <input
                  required
                  minLength={3}
                  maxLength={180}
                  value={form.programa_formacion}
                  onChange={(event) => setForm({ ...form, programa_formacion: event.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[11px] font-normal outline-none focus:border-terracota"
                />
              </label>

              <label className="block text-[10px] font-semibold text-espresso">
                Número de ficha
                <input
                  required
                  maxLength={25}
                  value={form.ficha}
                  onChange={(event) => setForm({ ...form, ficha: event.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[11px] font-normal outline-none focus:border-terracota"
                />
              </label>

              <label className="block text-[10px] font-semibold text-espresso md:col-span-2">
                Motivo de la cita
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={4}
                  value={form.motivo}
                  onChange={(event) => setForm({ ...form, motivo: event.target.value })}
                  placeholder="Cuéntanos brevemente el motivo por el que solicitas acompañamiento."
                  className="mt-1.5 w-full resize-y rounded-lg border border-arena bg-white px-3 py-2.5 text-[11px] font-normal outline-none focus:border-terracota"
                />
              </label>

              <p className="text-[9px] leading-4 text-[#89776e] md:col-span-2">
                Tu nombre, documento y correo se toman de tu cuenta. El motivo y los datos de contacto solo se comparten con el especialista asignado.
              </p>

              <button
                type="submit"
                disabled={cargando || !idDisponibilidad}
                className="flex h-10 items-center justify-center gap-2 rounded-lg bg-terracota px-4 text-[10px] font-bold text-white transition hover:bg-oxido disabled:cursor-not-allowed disabled:opacity-60 md:col-span-2"
              >
                {cargando ? "Enviando solicitud..." : "Solicitar cita"}
                {!cargando && <Icon name="arrow" size={14} />}
              </button>
            </form>
          )}
        </section>

        <section className="soft-card mt-5 p-5 sm:p-6">
          <div className="mb-4">
            <p className="eyebrow mb-1">Seguimiento</p>
            <h2 className="font-serif text-lg font-bold text-espresso">Mis solicitudes</h2>
          </div>
          {solicitudes.length === 0 ? (
            <p className="text-[10px] text-[#89776e]">Aún no tienes solicitudes de cita.</p>
          ) : (
            <div className="space-y-3">
              {solicitudes.map((solicitud) => (
                <article key={solicitud.id_solicitud} className="rounded-xl border border-[#eee5dd] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-espresso">{solicitud.nombre_profesional}</p>
                      <p className="mt-1 text-[10px] text-[#725d53]">
                        {etiquetaFechaHora(solicitud.fecha_hora_inicio)} – {etiquetaHora(solicitud.fecha_hora_fin)}
                      </p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${
                      solicitud.estado === "CONFIRMADA"
                        ? "bg-[#e6f0e9] text-[#42634e]"
                        : solicitud.estado === "PENDIENTE"
                          ? "bg-[#fff2d6] text-[#80621f]"
                          : "bg-[#f3ece7] text-[#725d53]"
                    }`}>
                      {ESTADO_CITA[solicitud.estado]}
                    </span>
                  </div>
                  <p className="mt-3 text-[10px] leading-5 text-[#725d53]">{solicitud.motivo}</p>
                  {(solicitud.estado === "PENDIENTE" || solicitud.estado === "CONFIRMADA") && (
                    <button
                      type="button"
                      onClick={() => void cancelar(solicitud.id_solicitud)}
                      className="mt-3 text-[9px] font-semibold text-terracota hover:underline"
                    >
                      Cancelar solicitud
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
