import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { buscarAprendices } from "../api/aprendices";
import type { Aprendiz } from "../types";

export default function Aprendices() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [aprendices, setAprendices] = useState<Aprendiz[]>([]);
  const [cargando, setCargando] = useState(false);

  const buscar = async (termino: string) => {
    setCargando(true);
    try {
      const res = await buscarAprendices(termino || undefined);
      setAprendices(res);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    buscar(q);
  }, []);

  return (
    <div className="space-y-6">
      {/* Barra de acciones */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && buscar(q)}
          placeholder="Buscar por nombre o número de documento…"
          className="flex-1 border border-arena rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-terracota/40"
        />
        <button
          onClick={() => buscar(q)}
          className="px-5 py-2.5 bg-espresso text-pergamino rounded-xl text-sm font-medium"
        >
          Buscar
        </button>
        <button
          onClick={() => navigate("/aprendices/nuevo")}
          className="px-5 py-2.5 bg-terracota text-white rounded-xl text-sm font-medium"
        >
          + Nuevo aprendiz
        </button>
      </div>

      {/* Tabla / cards */}
      {cargando ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-white rounded-xl animate-pulse" />
          ))}
        </div>
      ) : aprendices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-arena p-12 text-center">
          <p className="text-gray-400 text-sm">
            {q ? "No se encontraron aprendices con ese criterio." : "No hay aprendices registrados."}
          </p>
        </div>
      ) : (
        <>
          {/* Vista escritorio */}
          <div className="hidden md:block bg-white rounded-2xl border border-arena overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-crema border-b border-arena">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-espresso uppercase tracking-wide">Aprendiz</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-espresso uppercase tracking-wide">Documento</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-espresso uppercase tracking-wide">Programa</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-espresso uppercase tracking-wide">Ficha</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-arena/30">
                {aprendices.map((a) => (
                  <tr key={a.id_aprendiz} className="hover:bg-crema/50 transition-colors">
                    <td className="px-5 py-3 font-medium text-espresso">
                      {a.nombres} {a.apellidos}
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {a.tipo_documento} · {a.numero_documento}
                    </td>
                    <td className="px-5 py-3 text-gray-500 max-w-[200px] truncate">
                      {a.programa_formacion}
                    </td>
                    <td className="px-5 py-3 text-gray-500">{a.ficha}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => navigate(`/aprendices/${a.id_aprendiz}`)}
                        className="text-xs text-terracota hover:underline"
                      >
                        Ver ficha →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Vista móvil — tarjetas */}
          <div className="md:hidden space-y-3">
            {aprendices.map((a) => (
              <button
                key={a.id_aprendiz}
                onClick={() => navigate(`/aprendices/${a.id_aprendiz}`)}
                className="w-full text-left bg-white rounded-xl border border-arena p-4 hover:bg-crema transition-colors"
              >
                <p className="font-medium text-espresso text-sm">
                  {a.nombres} {a.apellidos}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {a.tipo_documento} · {a.numero_documento}
                </p>
                <p className="text-xs text-gray-400 mt-0.5 truncate">{a.programa_formacion}</p>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
