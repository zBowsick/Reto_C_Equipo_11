import { useEffect, useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import { obtenerMetricas, descargarXlsx } from "../api/indicadores";
import type { Metricas } from "../types";
import toast from "react-hot-toast";
import Icon from "../components/ui/Icon";

const ESTADOS = [
  { key: "en_seguimiento", label: "En seguimiento", color: "#789586" },
  { key: "cerrada", label: "Cerradas", color: "#6d4b43" },
  { key: "contactada", label: "Contactadas", color: "#d5a184" },
  { key: "identificada", label: "Identificadas", color: "#e5d6c9" },
  { key: "pendiente_seguimiento", label: "Pendientes", color: "#c24b25" },
  { key: "remitida", label: "Remitidas", color: "#b7a99e" },
] as const;

export default function Indicadores() {
  const [metricas, setMetricas] = useState<Metricas | null>(null);
  const [cargando, setCargando] = useState(true);
  const [descargando, setDescargando] = useState(false);
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const cargar = async () => {
    setCargando(true);
    try {
      const m = await obtenerMetricas({
        fecha_desde: fechaDesde || undefined,
        fecha_hasta: fechaHasta || undefined,
      });
      setMetricas(m);
    } catch {
      toast.error("No se pudieron cargar los indicadores.");
      setMetricas(null);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const handleDescargar = async () => {
    setDescargando(true);
    try {
      await descargarXlsx({ fecha_desde: fechaDesde || undefined, fecha_hasta: fechaHasta || undefined });
      toast.success("Archivo descargado.");
    } catch {
      toast.error("Error al generar el archivo.");
    } finally {
      setDescargando(false);
    }
  };

  const datos = useMemo(() => metricas ? ESTADOS.map((estado) => ({
    name: estado.label,
    total: metricas[estado.key],
    color: estado.color,
  })) : [], [metricas]);
  const activos = metricas
    ? metricas.total - metricas.cerrada - metricas.remitida
    : 0;
  const continuidad = metricas?.total ? Math.round((metricas.en_seguimiento / metricas.total) * 100) : 0;
  const tarjetas = metricas ? [
    { titulo: "Atenciones registradas", valor: metricas.total, detalle: "En el período seleccionado", icono: "users" as const, tono: "bg-[#f7e5dc] text-terracota" },
    { titulo: "Procesos activos", valor: activos, detalle: "En curso o pendientes", icono: "file" as const, tono: "bg-[#e7eee8] text-[#698575]" },
    { titulo: "En seguimiento", valor: `${continuidad}%`, detalle: `${metricas.en_seguimiento} casos activos`, icono: "chart" as const, tono: "bg-[#eee4df] text-[#876054]" },
    { titulo: "Seguimientos vencidos", valor: metricas.vencidos, detalle: "Requieren revisión", icono: "clock" as const, tono: "bg-[#f4ead8] text-[#a17e4b]" },
  ] : [];

  return (
    <div className="space-y-4 md:space-y-5">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-2 flex items-center gap-2 before:h-px before:w-5 before:bg-terracota">Gestión basada en evidencia</p>
          <h2 className="font-serif text-[26px] font-bold leading-tight text-espresso">Indicadores de acompañamiento</h2>
          <p className="mt-1 text-[11px] text-[#89776e]">Lectura consolidada de cobertura, continuidad y atención institucional.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleDescargar}
            disabled={descargando}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-terracota px-3 text-[9px] font-bold text-white transition hover:bg-oxido disabled:opacity-60"
          >
            <Icon name="download" size={14} /> {descargando ? "Generando…" : "Descargar reporte"}
          </button>
        </div>
      </section>

      <section className="soft-card flex flex-wrap items-end gap-2.5 p-3">
        <div className="mr-1">
          <p className="text-[9px] font-semibold text-espresso">Período de consulta</p>
          <p className="mt-0.5 text-[8px] text-[#98867b]">Filtra las métricas por fecha</p>
        </div>
        <label className="flex h-8 items-center gap-1.5 rounded-lg border border-arena bg-white px-2 text-[8px] text-[#77645a]">
          <Icon name="calendar" size={12} className="text-[#8f7b70]" />
          <span>Desde</span>
          <input aria-label="Fecha desde" type="date" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} className="w-[100px] bg-transparent text-[9px] outline-none" />
        </label>
        <label className="flex h-8 items-center gap-1.5 rounded-lg border border-arena bg-white px-2 text-[8px] text-[#77645a]">
          <Icon name="calendar" size={12} className="text-[#8f7b70]" />
          <span>Hasta</span>
          <input aria-label="Fecha hasta" type="date" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} className="w-[100px] bg-transparent text-[9px] outline-none" />
        </label>
        <button onClick={cargar} className="h-8 rounded-lg border border-arena bg-white px-3 text-[9px] font-semibold text-espresso hover:bg-[#faf6f2]">Aplicar período</button>
      </section>

      {cargando ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[1, 2, 3, 4].map((n) => <div key={n} className="h-[82px] animate-pulse rounded-2xl bg-white" />)}</div>
      ) : metricas ? (
        <>
          <section aria-label="Indicadores clave" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tarjetas.map((tarjeta) => (
              <article key={tarjeta.titulo} className="soft-card flex items-center gap-3 p-3.5">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tarjeta.tono}`}><Icon name={tarjeta.icono} size={19} /></span>
                <div className="min-w-0">
                  <p className="font-serif text-[22px] font-bold leading-none text-espresso">{tarjeta.valor}</p>
                  <p className="mt-1 truncate text-[9px] font-semibold text-espresso">{tarjeta.titulo}</p>
                  <p className="mt-0.5 truncate text-[8px] text-[#958278]">{tarjeta.detalle}</p>
                </div>
              </article>
            ))}
          </section>

          {metricas.vencidos > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-alerta/15 bg-alerta-suave px-4 py-3 text-[10px] text-alerta">
              <Icon name="clock" size={15} /> Hay {metricas.vencidos} seguimientos vencidos que requieren revisión.
            </div>
          )}

          <section className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.8fr)_minmax(230px,0.9fr)]">
            <article className="soft-card overflow-hidden">
              <div className="border-b border-[#eee5dd] px-4 py-3">
                <h3 className="font-serif text-[13px] font-bold text-espresso">Estado de los procesos</h3>
                <p className="mt-0.5 text-[8px] text-[#98867b]">Distribución por estado en el período seleccionado</p>
              </div>
              {metricas.total ? (
                <div className="px-3 pb-2 pt-4">
                  <ResponsiveContainer width="100%" height={230}>
                    <BarChart data={datos} margin={{ top: 4, right: 12, left: -20, bottom: 0 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#806f65" }} axisLine={{ stroke: "#eadfd6" }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "#a18f84" }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: "#faf6f2" }} contentStyle={{ borderRadius: 10, borderColor: "#eadfd6", fontSize: 11 }} />
                      <Bar dataKey="total" name="Atenciones" radius={[5, 5, 0, 0]} maxBarSize={38}>
                        {datos.map((item) => <Cell key={item.name} fill={item.color} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-[230px] items-center justify-center text-[10px] text-[#98867b]">Sin datos para el período seleccionado.</div>
              )}
            </article>

            <article className="soft-card overflow-hidden">
              <div className="border-b border-[#eee5dd] px-4 py-3">
                <h3 className="font-serif text-[13px] font-bold text-espresso">Distribución actual</h3>
                <p className="mt-0.5 text-[8px] text-[#98867b]">Estado de los casos registrados</p>
              </div>
              {metricas.total ? (
                <div className="flex flex-col items-center px-3 py-2">
                  <div className="relative h-[170px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={datos.filter((item) => item.total > 0)} dataKey="total" nameKey="name" cx="50%" cy="50%" innerRadius={49} outerRadius={70} paddingAngle={2} stroke="none">
                          {datos.filter((item) => item.total > 0).map((item) => <Cell key={item.name} fill={item.color} />)}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: 10, borderColor: "#eadfd6", fontSize: 10 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <strong className="font-serif text-[21px] text-espresso">{metricas.total}</strong>
                      <span className="text-[8px] text-[#958278]">total</span>
                    </div>
                  </div>
                  <div className="w-full space-y-1.5 px-2 pb-2">
                    {datos.map((item) => (
                      <div key={item.name} className="flex items-center gap-2 text-[8px] text-[#756259]">
                        <span className="h-1.5 w-1.5 rounded-[2px]" style={{ backgroundColor: item.color }} />
                        <span className="flex-1">{item.name}</span><strong className="text-espresso">{item.total}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              ) : <div className="flex h-[230px] items-center justify-center text-[10px] text-[#98867b]">Sin datos para el período seleccionado.</div>}
            </article>
          </section>

          <section className="soft-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#eee5dd] px-4 py-3">
              <div>
                <h3 className="font-serif text-[13px] font-bold text-espresso">Resumen por estado</h3>
                <p className="mt-0.5 text-[8px] text-[#98867b]">Conteo consolidado de atenciones</p>
              </div>
              <button onClick={handleDescargar} disabled={descargando} className="inline-flex items-center gap-1.5 rounded-lg border border-arena px-3 py-2 text-[8px] font-semibold text-espresso hover:bg-crema disabled:opacity-60">
                <Icon name="download" size={13} /> Exportar tabla
              </button>
            </div>
            <div className="divide-y divide-[#f1e8e0]">
              {datos.map((item) => (
                <div key={item.name} className="grid grid-cols-[minmax(0,1fr)_2fr_auto] items-center gap-3 px-4 py-2.5">
                  <span className="flex items-center gap-2 text-[9px] text-[#725d53]"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-[#f2ebe5]">
                    <span className="block h-full rounded-full" style={{ width: `${metricas.total ? (item.total / metricas.total) * 100 : 0}%`, backgroundColor: item.color }} />
                  </span>
                  <strong className="min-w-6 text-right text-[9px] text-espresso">{item.total}</strong>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <div className="soft-card p-10 text-center text-[10px] text-[#98867b]">No hay datos disponibles para mostrar.</div>
      )}
    </div>
  );
}
