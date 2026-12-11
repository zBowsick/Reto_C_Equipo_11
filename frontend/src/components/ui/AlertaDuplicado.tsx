/**
 * Alerta no bloqueante de duplicado de documento.
 * PBI007 criterio 3: advierte pero NO bloquea el guardado.
 * El usuario puede "Continuar de todas formas" o "Cancelar".
 */
import type { Aprendiz } from "../../types";

interface Props {
  aprendiz: Aprendiz;
  mensaje: string;
  onContinuar: () => void;
  onCancelar: () => void;
  cargando?: boolean;
}

export default function AlertaDuplicado({ aprendiz, mensaje, onContinuar, onCancelar, cargando }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/40 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
        {/* Encabezado */}
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <h2 className="font-serif text-espresso text-lg font-bold">
              Posible duplicado detectado
            </h2>
            <p className="text-sm text-gray-600 mt-1">{mensaje}</p>
          </div>
        </div>

        {/* Datos del aprendiz existente */}
        <div className="bg-crema border border-arena rounded-xl p-4 space-y-1">
          <p className="text-xs text-terracota font-semibold uppercase tracking-wide">
            Registro existente
          </p>
          <p className="text-sm font-medium text-espresso">
            {aprendiz.nombres} {aprendiz.apellidos}
          </p>
          <p className="text-xs text-gray-500">
            {aprendiz.tipo_documento} · {aprendiz.numero_documento}
          </p>
          <p className="text-xs text-gray-500">
            Programa: {aprendiz.programa_formacion}
          </p>
        </div>

        {/* Acciones */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <button
            onClick={onCancelar}
            className="flex-1 px-4 py-2.5 rounded-xl border border-arena text-espresso text-sm font-medium hover:bg-crema transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={onContinuar}
            disabled={cargando}
            className="flex-1 px-4 py-2.5 rounded-xl bg-espresso text-pergamino text-sm font-medium hover:bg-oxido transition-colors disabled:opacity-50"
          >
            {cargando ? "Guardando…" : "Continuar de todas formas"}
          </button>
        </div>
      </div>
    </div>
  );
}
