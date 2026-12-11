import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { buscarAprendices, buscarCuentasAprendiz } from "../api/aprendices";
import type { Aprendiz, AprendizCuenta } from "../types";

export default function Aprendices() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [aprendices, setAprendices] = useState<Aprendiz[]>([]);
  const [cuentasAprendiz, setCuentasAprendiz] = useState<AprendizCuenta[]>([]);
  const [cargando, setCargando] = useState(false);

  const buscar = async (termino: string) => {
    setCargando(true);
    try {
      const filtro = termino.trim() || undefined;
      const [fichas, cuentas] = await Promise.all([
        buscarAprendices(filtro),
        buscarCuentasAprendiz(filtro),
      ]);
      setAprendices(fichas);
      setCuentasAprendiz(cuentas);
    } catch {
      toast.error("No se pudieron buscar aprendices. Inténtalo de nuevo.");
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
          placeholder="Buscar por nombre, documento o correo…"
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
      ) : aprendices.length === 0 && cuentasAprendiz.length === 0 ? (
        <div className="bg-white rounded-2xl border border-arena p-12 text-center">
          <p className="text-gray-400 text-sm">
            {q ? "No se encontraron aprendices con ese criterio." : "No hay aprendices registrados."}
          </p>
        </div>
      ) : (
        <>
          {aprendices.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-serif text-lg font-bold text-espresso">Fichas institucionales</h2>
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
                        <td className="px-5 py-3 font-medium text-espresso">{a.nombres} {a.apellidos}</td>
                        <td className="px-5 py-3 text-gray-500">{a.tipo_documento} · {a.numero_documento}</td>
                        <td className="px-5 py-3 text-gray-500 max-w-[200px] truncate">{a.programa_formacion}</td>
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
              <div className="md:hidden space-y-3">
                {aprendices.map((a) => (
                  <button
                    key={a.id_aprendiz}
                    onClick={() => navigate(`/aprendices/${a.id_aprendiz}`)}
                    className="w-full text-left bg-white rounded-xl border border-arena p-4 hover:bg-crema transition-colors"
                  >
                    <p className="font-medium text-espresso text-sm">{a.nombres} {a.apellidos}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{a.tipo_documento} · {a.numero_documento}</p>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">{a.programa_formacion}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {cuentasAprendiz.length > 0 && (
            <section className="space-y-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-espresso">Cuentas de aprendices</h2>
                <p className="mt-1 text-xs text-gray-500">Cuentas de acceso al portal, separadas de las fichas institucionales.</p>
              </div>
              <div className="hidden md:block bg-white rounded-2xl border border-arena overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-crema border-b border-arena">
                    <tr>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-espresso uppercase tracking-wide">Aprendiz</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-espresso uppercase tracking-wide">Documento</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-espresso uppercase tracking-wide">Correo</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-espresso uppercase tracking-wide">Programa / ficha</th>
                      <th className="text-left px-5 py-3 text-xs font-semibold text-espresso uppercase tracking-wide">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-arena/30">
                    {cuentasAprendiz.map((cuenta) => (
                      <tr key={cuenta.id_usuario} className="hover:bg-crema/50 transition-colors">
                        <td className="px-5 py-3 font-medium text-espresso">{cuenta.nombres} {cuenta.apellidos}</td>
                        <td className="px-5 py-3 text-gray-500">{cuenta.tipo_documento} · {cuenta.numero_documento}</td>
                        <td className="px-5 py-3 text-gray-500">{cuenta.correo_institucional}</td>
                        <td className="px-5 py-3 text-gray-500">{cuenta.programa_formacion ?? "—"} / {cuenta.ficha ?? "—"}</td>
                        <td className="px-5 py-3">
                          <span className={`rounded-full px-2 py-1 text-xs ${cuenta.activo ? "bg-[#e7eee8] text-[#557263]" : "bg-[#f0efed] text-[#736c67]"}`}>
                            {cuenta.activo ? "Activa" : "Inactiva"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="md:hidden space-y-3">
                {cuentasAprendiz.map((cuenta) => (
                  <article key={cuenta.id_usuario} className="bg-white rounded-xl border border-arena p-4">
                    <p className="font-medium text-espresso text-sm">{cuenta.nombres} {cuenta.apellidos}</p>
                    <p className="mt-1 text-xs text-gray-500">{cuenta.tipo_documento} · {cuenta.numero_documento}</p>
                    <p className="mt-1 text-xs text-gray-500">{cuenta.correo_institucional}</p>
                    <p className="mt-1 text-xs text-gray-400">{cuenta.programa_formacion ?? "—"} · {cuenta.ficha ?? "—"}</p>
                    <p className="mt-2 text-xs text-gray-500">{cuenta.activo ? "Cuenta activa" : "Cuenta inactiva"}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
