import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { obtenerMetricas } from "../api/indicadores";
import { listarAtenciones } from "../api/atenciones";
import type { Metricas, Atencion, EstadoCaso } from "../types";
import { BadgePrioridad } from "../components/ui/Badge";
import Icon from "../components/ui/Icon";
import toast from "react-hot-toast";

const TARJETAS = [
  { key: "identificada", titulo: "Identificadas", color: "bg-[#d9c2ad]" },
  { key: "contactada", titulo: "Contactadas", color: "bg-[#987569]" },
  { key: "en_seguimiento", titulo: "En seguimiento", color: "bg-[#708a7e]" },
  { key: "pendiente_seguimiento", titulo: "Pendientes", color: "bg-terracota" },
  { key: "cerrada", titulo: "Cerradas", color: "bg-[#d5ccc2]" },
] as const;

const ETIQUETAS: { value: EstadoCaso | ""; label: string }[] = [
  { value: "", label: "Todos los procesos" },
  { value: "IDENTIFICADA", label: "Identificadas" },
  { value: "CONTACTADA", label: "Contactadas" },
  { value: "EN_SEGUIMIENTO", label: "En seguimiento" },
  { value: "PENDIENTE_SEGUIMIENTO", label: "Pendientes" },
  { value: "CERRADA", label: "Cerradas" },
];

export default function Dashboard() {
  const { sesion, esAdmin, esCoordinador } = useAuth();
  const navigate = useNavigate();
  const [metricas, setMetricas] = useState<Metricas | null>(null);
  const [atenciones, setAtenciones] = useState<Atencion[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState<EstadoCaso | "">("");
  const [ambito, setAmbito] = useState("");
  const [motivo, setMotivo] = useState("");
  const [prioridad, setPrioridad] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;
    const cargar = async () => {
      setCargando(true);
      const solicitudes: Promise<unknown>[] = [
        listarAtenciones({ tamano: 100, estado_caso: estado || undefined }),
      ];
      if (esAdmin || esCoordinador) solicitudes.push(obtenerMetricas({}));
      const resultados = await Promise.allSettled(solicitudes);
      if (!vigente) return;
      if (resultados[0].status === "fulfilled") {
        setAtenciones(resultados[0].value as Atencion[]);
      } else {
        toast.error("No se pudieron cargar las atenciones.");
        setAtenciones([]);
      }
      if (solicitudes.length > 1 && resultados[1].status === "fulfilled") {
        setMetricas(resultados[1].value as Metricas);
      } else {
        if (solicitudes.length > 1) toast.error("No se pudieron cargar los indicadores.");
        setMetricas(null);
      }
      setCargando(false);
    };
    cargar();
    return () => { vigente = false; };
  }, [estado, esAdmin, esCoordinador]);

  const resumen = useMemo(() => {
    if (metricas) return metricas;
    const conteo = (estado: EstadoCaso) => atenciones.filter((a) => a.estado_caso === estado).length;
    return {
      identificada: conteo("IDENTIFICADA"),
      contactada: conteo("CONTACTADA"),
      en_seguimiento: conteo("EN_SEGUIMIENTO"),
      pendiente_seguimiento: conteo("PENDIENTE_SEGUIMIENTO"),
      cerrada: conteo("CERRADA"),
      remitida: conteo("REMITIDA"),
      total: atenciones.length,
      vencidos: 0,
    };
  }, [atenciones, metricas]);

  const filtradas = atenciones.filter((atencion) =>
    (!ambito || atencion.ambito === ambito) &&
    (!motivo || atencion.motivo_consulta.toLocaleLowerCase().includes(motivo.toLocaleLowerCase())) &&
    (!prioridad || atencion.nivel_prioridad === prioridad)
  );
  const casosPrioritarios = filtradas.filter((a) => a.nivel_prioridad === "ALTA" || a.nivel_prioridad === "CRITICA").slice(0, 4);
  const recientes = filtradas.slice(0, 5);
  const tasaCierre = resumen.total ? Math.round((resumen.cerrada / resumen.total) * 100) : 0;
  const segmentos = [
    { value: resumen.en_seguimiento, color: "#789586" },
    { value: resumen.cerrada, color: "#6d4b43" },
    { value: resumen.contactada, color: "#d5a184" },
    { value: resumen.identificada, color: "#e5d6c9" },
    { value: resumen.pendiente_seguimiento, color: "#c24b25" },
    { value: resumen.remitida, color: "#b7a99e" },
  ];
  let avance = 0;
  const grafica = segmentos.map((item) => {
    const inicio = avance;
    avance += resumen.total ? (item.value / resumen.total) * 100 : 0;
    return `${item.color} ${inicio}% ${avance}%`;
  }).join(", ");

  return (
    <div className="space-y-4 md:space-y-5">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-2 flex items-center gap-2 before:h-px before:w-5 before:bg-terracota">Panorama de acompañamiento</p>
          <h2 className="font-serif text-[26px] font-bold leading-tight text-espresso">Buenos días, {sesion?.nombres}</h2>
          <p className="mt-1 text-[11px] text-[#89776e]">Aquí tienes una vista clara de los procesos que requieren tu atención.</p>
        </div>
        {!esCoordinador && (
          <button
            onClick={() => navigate("/aprendices/nuevo")}
            className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-terracota px-4 py-2.5 text-[10px] font-bold text-white shadow-[0_4px_12px_rgba(194,75,37,0.17)] transition hover:bg-oxido sm:self-auto"
          >
            <Icon name="plus" size={15} /> Registrar aprendiz
          </button>
        )}
      </section>

      <section className="soft-card p-3">
        <div className="flex flex-col gap-2.5 lg:flex-row">
          <div className="flex h-10 flex-1 items-center gap-2 rounded-lg border border-[#e9dfd6] bg-[#fdfbf9] px-3">
            <Icon name="search" size={16} className="shrink-0 text-[#9b887d]" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && busqueda.trim()) navigate(`/aprendices?q=${encodeURIComponent(busqueda.trim())}`);
              }}
              placeholder="Buscar por nombre o número de documento..."
              className="w-full bg-transparent text-[10px] text-espresso outline-none placeholder:text-[#b2a399]"
            />
            <kbd className="hidden rounded border border-arena px-1 text-[8px] text-[#9b887d] sm:inline">Enter</kbd>
          </div>
          <button
            onClick={() => busqueda.trim() && navigate(`/aprendices?q=${encodeURIComponent(busqueda.trim())}`)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#e9dfd6] px-3 text-[10px] font-semibold text-espresso transition hover:bg-crema lg:min-w-[90px]"
          >
            <Icon name="search" size={14} /> Buscar
          </button>
        </div>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select aria-label="Filtrar por estado" value={estado} onChange={(e) => setEstado(e.target.value as EstadoCaso | "")} className="h-9 rounded-lg border border-[#e9dfd6] bg-white px-2.5 text-[9px] text-[#77645a] outline-none focus:border-terracota">
            {ETIQUETAS.map((opcion) => <option key={opcion.value} value={opcion.value}>{opcion.label}</option>)}
          </select>
          <select aria-label="Filtrar por ámbito" value={ambito} onChange={(e) => setAmbito(e.target.value)} className="h-9 rounded-lg border border-[#e9dfd6] bg-white px-2.5 text-[9px] text-[#77645a] outline-none focus:border-terracota">
            <option value="">Ámbito: todos</option><option value="ACADEMICO">Académico</option><option value="PERSONAL">Personal</option>
          </select>
          <input aria-label="Filtrar por motivo de consulta" type="search" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo de consulta" className="h-9 rounded-lg border border-[#e9dfd6] bg-white px-2.5 text-[9px] text-[#77645a] outline-none placeholder:text-[#9b887d] focus:border-terracota" />
          <select aria-label="Filtrar por prioridad" value={prioridad} onChange={(e) => setPrioridad(e.target.value)} className="h-9 rounded-lg border border-[#e9dfd6] bg-white px-2.5 text-[9px] text-[#77645a] outline-none focus:border-terracota">
            <option value="">Prioridad: todas</option><option value="BAJA">Baja</option><option value="MEDIA">Media</option><option value="ALTA">Alta</option><option value="CRITICA">Crítica</option>
          </select>
        </div>
      </section>

      {cargando ? (
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-5">
          {TARJETAS.map((tarjeta) => <div key={tarjeta.key} className="h-[68px] animate-pulse rounded-xl bg-white" />)}
        </div>
      ) : (
        <section aria-label="Resumen de procesos" className="grid grid-cols-2 gap-2.5 md:grid-cols-5">
          {TARJETAS.map((tarjeta) => (
            <div key={tarjeta.key} className="soft-card flex min-h-[68px] items-center gap-2.5 px-3 py-2.5">
              <span className={`h-7 w-[5px] shrink-0 rounded-full ${tarjeta.color}`} />
              <div className="min-w-0 flex-1">
                <p className="font-serif text-[20px] font-bold leading-none text-espresso">{resumen[tarjeta.key]}</p>
                <p className="mt-1 truncate text-[8px] text-[#8d7a70]">{tarjeta.titulo}</p>
              </div>
              <Icon name="chevron" size={14} className="text-[#775e54]" />
            </div>
          ))}
        </section>
      )}

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.9fr)_minmax(220px,0.85fr)]">
        <div className="soft-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#eee5dd] px-4 py-3">
            <div>
              <h3 className="font-serif text-[13px] font-bold text-espresso">Seguimientos prioritarios</h3>
              <p className="mt-0.5 text-[8px] text-[#98867b]">Procesos que requieren acción próxima</p>
            </div>
            <button onClick={() => navigate("/aprendices")} className="inline-flex items-center gap-1 text-[8px] font-semibold text-terracota hover:underline">
              Ver aprendices <Icon name="arrow" size={12} />
            </button>
          </div>
          {cargando ? (
            <div className="space-y-2 p-4">{[1, 2, 3].map((n) => <div key={n} className="h-10 animate-pulse rounded bg-crema" />)}</div>
          ) : casosPrioritarios.length ? (
            <div className="divide-y divide-[#f0e7df]">
              {casosPrioritarios.map((atencion, index) => (
                <button key={atencion.id_atencion} onClick={() => navigate(`/atenciones/${atencion.id_atencion}`)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-[#fcf8f4]">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[8px] font-bold ${["bg-[#f0d7c7] text-[#9c4c30]", "bg-[#dce8df] text-[#557263]", "bg-[#e7e1eb] text-[#726181]", "bg-[#e7e2d5] text-[#766d53]"][index]}`}>
                    {atencion.codigo_caso.slice(-2)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-[9px] font-semibold text-espresso">{atencion.codigo_caso}</strong>
                    <small className="mt-0.5 block truncate text-[8px] text-[#958278]">{atencion.motivo_consulta}</small>
                  </span>
                  <BadgePrioridad prioridad={atencion.nivel_prioridad} />
                  <Icon name="chevron" size={13} className="shrink-0 text-[#80695e]" />
                </button>
              ))}
            </div>
          ) : (
            <div className="px-4 py-8 text-center">
              <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-[#f6eee7] text-[#9b887d]"><Icon name="shield" size={17} /></span>
              <p className="mt-2 text-[10px] font-semibold text-espresso">Sin seguimientos prioritarios</p>
              <p className="mt-1 text-[9px] text-[#98867b]">{filtradas.length ? "No hay casos prioritarios que coincidan con los filtros." : atenciones.length ? "No hay casos que coincidan con los filtros." : "Aún no hay atenciones registradas."}</p>
            </div>
          )}
          {recientes.length > 0 && (
            <div className="border-t border-[#eee5dd] px-4 py-2.5">
              <p className="mb-1.5 text-[8px] font-semibold uppercase tracking-wide text-[#98867b]">Actividad reciente</p>
              <div className="flex flex-wrap gap-1.5">
                {recientes.map((a) => <button key={a.id_atencion} onClick={() => navigate(`/atenciones/${a.id_atencion}`)} className="rounded-full bg-[#f6eee7] px-2 py-1 text-[8px] text-[#725d53] hover:bg-[#efe1d6]">{a.codigo_caso}</button>)}
              </div>
            </div>
          )}
        </div>

        <aside className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <div className="soft-card overflow-hidden">
            <div className="border-b border-[#eee5dd] px-4 py-3">
              <h3 className="font-serif text-[13px] font-bold text-espresso">Mi actividad</h3>
              <p className="mt-0.5 text-[8px] text-[#98867b]">Resumen de tus procesos visibles</p>
            </div>
            <div className="flex items-center justify-center gap-4 px-4 py-4">
              <div className="relative flex h-[82px] w-[82px] shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(${grafica || "#eaded3 0% 100%"})` }}>
                <div className="flex h-[60px] w-[60px] flex-col items-center justify-center rounded-full bg-white">
                  <strong className="font-serif text-[18px] leading-none text-espresso">{resumen.total}</strong>
                  <span className="mt-1 text-[7px] text-[#958278]">casos</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-[8px] text-[#756259]"><b className="mr-1 text-terracota">■</b>{resumen.en_seguimiento} En seguimiento</div>
                <div className="text-[8px] text-[#756259]"><b className="mr-1 text-[#6d4b43]">■</b>{resumen.cerrada} Cerradas</div>
                <div className="text-[8px] text-[#756259]"><b className="mr-1 text-[#d5a184]">■</b>{resumen.contactada} Contactadas</div>
              </div>
            </div>
            <div className="border-t border-[#f1e8e0] px-4 py-2 text-[8px] text-[#958278]">
              {resumen.vencidos} seguimientos vencidos · {tasaCierre}% casos cerrados
            </div>
          </div>

          <div className="soft-card p-3.5">
            <h3 className="font-serif text-[13px] font-bold text-espresso">Accesos rápidos</h3>
            <div className="mt-2 divide-y divide-[#f0e7df]">
              <button onClick={() => navigate("/aprendices/nuevo")} className="flex w-full items-center gap-2.5 py-2 text-left hover:text-terracota">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f6e8dd] text-terracota"><Icon name="plus" size={15} /></span>
                <span className="flex-1"><strong className="block text-[9px]">Nuevo aprendiz</strong><small className="text-[8px] text-[#98867b]">Registrar datos institucionales</small></span>
                <Icon name="chevron" size={13} />
              </button>
              <button onClick={() => navigate("/aprendices")} className="flex w-full items-center gap-2.5 py-2 text-left hover:text-terracota">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f6e8dd] text-terracota"><Icon name="search" size={15} /></span>
                <span className="flex-1"><strong className="block text-[9px]">Buscar antecedentes</strong><small className="text-[8px] text-[#98867b]">Consultar historial consolidado</small></span>
                <Icon name="chevron" size={13} />
              </button>
              <button onClick={() => navigate("/indicadores")} className="flex w-full items-center gap-2.5 py-2 text-left hover:text-terracota">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f6e8dd] text-terracota"><Icon name="chart" size={15} /></span>
                <span className="flex-1"><strong className="block text-[9px]">Consultar indicadores</strong><small className="text-[8px] text-[#98867b]">Ver resultados del período</small></span>
                <Icon name="chevron" size={13} />
              </button>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
