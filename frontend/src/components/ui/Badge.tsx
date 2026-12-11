import type { EstadoCaso, NivelPrioridad, EstadoProgramacion } from "../../types";

// Colores para estados de caso
const ESTADO_ESTILOS: Record<EstadoCaso, string> = {
  IDENTIFICADA:          "bg-arena text-espresso",
  CONTACTADA:            "bg-blue-100 text-blue-800",
  EN_SEGUIMIENTO:        "bg-salvia/20 text-green-800",
  PENDIENTE_SEGUIMIENTO: "bg-yellow-100 text-yellow-800",
  CERRADA:               "bg-gray-100 text-gray-600",
  REMITIDA:              "bg-purple-100 text-purple-800",
};

const ESTADO_LABELS: Record<EstadoCaso, string> = {
  IDENTIFICADA:          "Identificada",
  CONTACTADA:            "Contactada",
  EN_SEGUIMIENTO:        "En seguimiento",
  PENDIENTE_SEGUIMIENTO: "Pendiente",
  CERRADA:               "Cerrada",
  REMITIDA:              "Remitida",
};

// Colores para prioridad
const PRIORIDAD_ESTILOS: Record<NivelPrioridad, string> = {
  BAJA:    "bg-gray-100 text-gray-600",
  MEDIA:   "bg-arena text-espresso",
  ALTA:    "bg-orange-100 text-orange-800",
  CRITICA: "bg-alerta-suave text-alerta",
};

// Colores para estado de programación
const PROG_ESTILOS: Record<EstadoProgramacion, string> = {
  PENDIENTE: "bg-arena text-espresso",
  REALIZADA: "bg-salvia/20 text-green-800",
  VENCIDA:   "bg-alerta-suave text-alerta",
  CANCELADA: "bg-gray-100 text-gray-500",
};

export function BadgeEstado({ estado }: { estado: EstadoCaso }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_ESTILOS[estado]}`}>
      {ESTADO_LABELS[estado]}
    </span>
  );
}

export function BadgePrioridad({ prioridad }: { prioridad: NivelPrioridad }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${PRIORIDAD_ESTILOS[prioridad]}`}>
      {prioridad}
    </span>
  );
}

export function BadgeProgramacion({ estado, fechaVence }: { estado: EstadoProgramacion; fechaVence?: string }) {
  const esVencido = estado === "VENCIDA";
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${PROG_ESTILOS[estado]}`}>
      {esVencido && "⚠ "}
      {estado}
      {fechaVence && ` · ${new Date(fechaVence).toLocaleDateString("es-CO")}`}
    </span>
  );
}
