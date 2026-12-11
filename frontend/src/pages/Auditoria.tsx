import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import type { RegistroAuditoria } from "../types";
import Icon from "../components/ui/Icon";
import toast from "react-hot-toast";

const COLORES_ACCION: Record<string, string> = {
  INSERT: "bg-[#e7eee8] text-[#557263]",
  UPDATE: "bg-[#e8edf2] text-[#557084]",
  DELETE: "bg-alerta-suave text-alerta",
  SELECT_HISTORIAL: "bg-[#f1e8df] text-[#725d53]",
  ACCESO_DENEGADO: "bg-red-100 text-red-700",
  EXPORTACION: "bg-[#eee9f4] text-[#705b83]",
  LOGIN: "bg-[#f6eee7] text-[#725d53]",
  LOGOUT: "bg-[#f0efed] text-[#736c67]",
  EMAIL_ENVIADO: "bg-[#e9f0f3] text-[#557084]",
};

const ROLES = [
  { codigo: "PS", titulo: "Profesional Psicosocial", detalle: "Atención, historial y seguimiento", tono: "bg-[#f7e1d5] text-[#a85032]" },
  { codigo: "CO", titulo: "Coordinador", detalle: "Indicadores y consulta de equipo", tono: "bg-[#e7eee8] text-[#557263]" },
  { codigo: "AD", titulo: "Administrador", detalle: "Configuración y auditoría", tono: "bg-[#eee4df] text-[#77594e]" },
];

export default function Auditoria() {
  const navigate = useNavigate();
  const [registros, setRegistros] = useState<RegistroAuditoria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [accion, setAccion] = useState("");

  const cargar = async () => {
    setCargando(true);
    try {
      const { data } = await api.get("/auditoria/", { params: { accion: accion || undefined, tamano: 50 } });
      setRegistros(data);
    } catch {
      toast.error("No se pudo cargar el registro de auditoría.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  return (
    <div className="space-y-4 md:space-y-5">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-2 flex items-center gap-2 before:h-px before:w-5 before:bg-terracota">Protección institucional</p>
          <h2 className="font-serif text-[26px] font-bold leading-tight text-espresso">Roles, permisos y trazabilidad</h2>
          <p className="mt-1 text-[11px] text-[#89776e]">Consulta quién accede a la información y revisa cada acción registrada.</p>
        </div>
        <button onClick={() => navigate("/usuarios")} className="inline-flex items-center gap-2 self-start rounded-lg bg-terracota px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-oxido sm:self-auto">
          <Icon name="plus" size={15} /> Añadir usuario
        </button>
      </section>

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.8fr)_minmax(220px,0.8fr)]">
        <article className="soft-card overflow-hidden">
          <div className="border-b border-[#eee5dd] px-4 py-3">
            <h3 className="font-serif text-[13px] font-bold text-espresso">Roles de acceso</h3>
            <p className="mt-0.5 text-[8px] text-[#98867b]">Permisos configurados para cada perfil</p>
          </div>
          <div className="divide-y divide-[#f1e8e0]">
            {ROLES.map((rol) => (
              <div key={rol.codigo} className="flex items-center gap-3 px-4 py-3">
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-[8px] font-bold ${rol.tono}`}>{rol.codigo}</span>
                <span className="min-w-0 flex-1">
                  <strong className="block text-[9px] font-semibold text-espresso">{rol.titulo}</strong>
                  <small className="mt-0.5 block text-[8px] text-[#98867b]">{rol.detalle}</small>
                </span>
                <Icon name="chevron" size={14} className="text-[#80695e]" />
              </div>
            ))}
          </div>
        </article>

        <aside className="rounded-2xl bg-espresso p-4 text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#e2a283]"><Icon name="shield" size={19} /></span>
          <h3 className="mt-3 font-serif text-[16px] font-bold">Protección activa</h3>
          <p className="mt-1 text-[9px] leading-4 text-white/60">La información sensible está protegida por autenticación institucional y permisos por rol.</p>
          <div className="mt-4 space-y-2.5">
            {["Acceso por roles", "Sesiones controladas", "Trazabilidad de acciones"].map((item) => (
              <p key={item} className="flex items-center gap-2 text-[9px] text-white/85">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-terracota text-[8px]">✓</span>{item}
              </p>
            ))}
          </div>
        </aside>
      </section>

      <section className="soft-card overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-[#eee5dd] px-4 py-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-serif text-[13px] font-bold text-espresso">Registro de auditoría</h3>
            <p className="mt-0.5 text-[8px] text-[#98867b]">Actividad reciente del sistema</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex h-8 items-center gap-1.5 rounded-lg border border-arena bg-white px-2.5">
              <Icon name="filter" size={13} className="text-[#8f7b70]" />
              <span className="sr-only">Filtrar por acción</span>
              <select aria-label="Filtrar por acción" value={accion} onChange={(e) => setAccion(e.target.value)} className="max-w-[150px] bg-transparent text-[9px] text-[#725d53] outline-none">
                <option value="">Todas las acciones</option>
                {Object.keys(COLORES_ACCION).map((a) => <option key={a} value={a}>{a.replace(/_/g, " ")}</option>)}
              </select>
            </label>
            <button onClick={cargar} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-arena px-3 text-[9px] font-semibold text-espresso hover:bg-crema">
              <Icon name="search" size={13} /> Filtrar
            </button>
          </div>
        </div>

        {cargando ? (
          <div className="space-y-2 p-4">{[1, 2, 3, 4].map((n) => <div key={n} className="h-10 animate-pulse rounded bg-crema" />)}</div>
        ) : registros.length ? (
          <>
            <div className="hidden grid-cols-[minmax(0,1fr)_120px_120px_140px] gap-3 border-b border-[#f1e8e0] bg-[#fbf8f5] px-4 py-2 text-[8px] font-semibold uppercase tracking-wide text-[#98867b] md:grid">
              <span>Actividad</span><span>Acción</span><span>Registro</span><span>Fecha</span>
            </div>
            <div className="divide-y divide-[#f1e8e0]">
              {registros.map((registro) => (
                <div key={registro.id_auditoria} className="grid grid-cols-1 gap-2 px-4 py-3 transition hover:bg-[#fcf8f4] md:grid-cols-[minmax(0,1fr)_120px_120px_140px] md:items-center md:gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f2e4d9] text-[8px] font-bold text-[#9b5b40]">
                      U{registro.id_usuario ?? "–"}
                    </span>
                    <span className="min-w-0">
                      <strong className="block truncate text-[9px] font-semibold text-espresso">Usuario {registro.id_usuario ? `#${registro.id_usuario}` : "del sistema"}</strong>
                      <small className="mt-0.5 block truncate text-[8px] text-[#98867b]">{registro.entidad_afectada} · {registro.accion.replace(/_/g, " ")}</small>
                    </span>
                  </div>
                  <span className={`w-fit rounded-full px-2 py-1 text-[8px] font-medium ${COLORES_ACCION[registro.accion] ?? "bg-gray-100 text-gray-600"}`}>
                    {registro.accion.replace(/_/g, " ")}
                  </span>
                  <span className="text-[8px] text-[#806d62]">#{registro.id_registro_afectado}</span>
                  <span className="text-[8px] text-[#98867b]">{new Date(registro.fecha_evento).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="px-4 py-12 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#f6eee7] text-[#9b887d]"><Icon name="file" size={18} /></span>
            <p className="mt-2 text-[10px] font-semibold text-espresso">No hay registros para mostrar</p>
            <p className="mt-1 text-[9px] text-[#98867b]">Cuando se registren acciones, aparecerán aquí.</p>
          </div>
        )}
      </section>
    </div>
  );
}
