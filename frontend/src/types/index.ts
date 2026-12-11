// ── Enumeraciones ─────────────────────────────────────────────

export type RolUsuario = "ADMINISTRADOR" | "COORDINADOR" | "PROFESIONAL_PSICOSOCIAL" | "APRENDIZ";

export interface RolSistema {
  id_rol: number;
  nombre: RolUsuario;
  descripcion: string;
}

export interface UsuarioCreate {
  id_rol: number;
  tipo_documento: string;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  correo_institucional: string;
  telefono?: string;
  cargo_especialidad?: string;
  password: string;
}

export interface UsuarioRegistroAprendiz {
  tipo_documento: string;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  correo_institucional: string;
  telefono?: string;
  edad: number;
  medio_comunicacion_preferido: MedioComunicacion;
  programa_formacion: string;
  ficha: string;
  sede: string;
  contacto_emergencia_nombre: string;
  contacto_emergencia_parentesco: string;
  contacto_emergencia_telefono: string;
  password: string;
}

export interface UsuarioPerfil {
  id_usuario: number;
  id_rol: number;
  tipo_documento: string;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  correo_institucional: string;
  telefono: string | null;
  edad: number | null;
  medio_comunicacion_preferido: MedioComunicacion | null;
  programa_formacion: string | null;
  ficha: string | null;
  sede: string | null;
  contacto_emergencia_nombre: string | null;
  contacto_emergencia_parentesco: string | null;
  contacto_emergencia_telefono: string | null;
}

export type UsuarioPerfilUpdate = Partial<
  Omit<UsuarioPerfil, "id_usuario" | "id_rol">
>;

export type UsuarioUpdate = Partial<
  Pick<
    Usuario,
    | "id_rol"
    | "tipo_documento"
    | "numero_documento"
    | "nombres"
    | "apellidos"
    | "correo_institucional"
    | "telefono"
    | "edad"
    | "medio_comunicacion_preferido"
    | "programa_formacion"
    | "ficha"
    | "sede"
    | "contacto_emergencia_nombre"
    | "contacto_emergencia_parentesco"
    | "contacto_emergencia_telefono"
    | "cargo_especialidad"
    | "activo"
  >
>;

export type TipoDocumentoAprendiz = "CC" | "TI" | "CE" | "PPT" | "PAS";

export type MedioComunicacion = "LLAMADA" | "WHATSAPP" | "CORREO" | "PRESENCIAL";

export type AmbitoAtencion = "ACADEMICO" | "PERSONAL";

export type NivelPrioridad = "BAJA" | "MEDIA" | "ALTA" | "CRITICA";

export type EstadoCaso =
  | "IDENTIFICADA"
  | "CONTACTADA"
  | "EN_SEGUIMIENTO"
  | "PENDIENTE_SEGUIMIENTO"
  | "CERRADA"
  | "REMITIDA";

export type TipoIntervencion =
  | "SESION_INDIVIDUAL"
  | "ORIENTACION"
  | "CONTACTO_TELEFONICO"
  | "REMISION_EXTERNA"
  | "INASISTENCIA";

export type EstadoProgramacion = "PENDIENTE" | "REALIZADA" | "VENCIDA" | "CANCELADA";

export type AccionAuditoria =
  | "INSERT"
  | "UPDATE"
  | "DELETE"
  | "SELECT_HISTORIAL"
  | "ACCESO_DENEGADO"
  | "EXPORTACION"
  | "LOGIN"
  | "LOGOUT"
  | "EMAIL_ENVIADO";

// ── Sesión ────────────────────────────────────────────────────

export interface SesionUsuario {
  access_token: string;
  token_type: string;
  id_usuario: number;
  rol: RolUsuario;
  nombres: string;
  apellidos: string;
}

// ── Coordinación ──────────────────────────────────────────────

export interface Coordinacion {
  id_coordinacion: number;
  codigo: string;
  nombre: string;
  sede: string;
  estado: boolean;
}

// ── Aprendiz ──────────────────────────────────────────────────

export interface Aprendiz {
  id_aprendiz: number;
  id_coordinacion: number;
  tipo_documento: TipoDocumentoAprendiz;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  edad: number;
  correo: string | null;
  telefono: string | null;
  medio_comunicacion_preferido: MedioComunicacion;
  programa_formacion: string;
  ficha: string;
  sede: string;
  contacto_emergencia_nombre: string;
  contacto_emergencia_parentesco: string;
  contacto_emergencia_telefono: string;
  fecha_registro: string;
}

export interface AprendizCuenta {
  id_usuario: number;
  tipo_documento: string;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  correo_institucional: string;
  telefono: string | null;
  edad: number | null;
  programa_formacion: string | null;
  ficha: string | null;
  sede: string | null;
  activo: boolean;
}

export interface DuplicadoCheckResponse {
  existe: boolean;
  aprendiz: Aprendiz | null;
  mensaje: string;
}

export interface AprendizCreate {
  id_coordinacion: number;
  tipo_documento: TipoDocumentoAprendiz;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  edad: number;
  correo?: string;
  telefono?: string;
  medio_comunicacion_preferido: MedioComunicacion;
  programa_formacion: string;
  ficha: string;
  sede: string;
  contacto_emergencia_nombre: string;
  contacto_emergencia_parentesco: string;
  contacto_emergencia_telefono: string;
}

// ── Atención ──────────────────────────────────────────────────

export interface Atencion {
  id_atencion: number;
  codigo_caso: string;
  id_aprendiz: number;
  id_profesional_responsable: number;
  id_coordinacion: number;
  fecha_atencion: string;
  ambito: AmbitoAtencion;
  nivel_prioridad: NivelPrioridad;
  motivo_consulta: string;
  observaciones: string;
  estado_caso: EstadoCaso;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface AtencionConHistorial extends Atencion {
  aprendiz: Aprendiz | null;
  seguimientos: Seguimiento[];
  citaciones: Citacion[];
  programaciones: Programacion[];
}

export interface AtencionCreate {
  id_aprendiz: number;
  id_coordinacion: number;
  fecha_atencion: string;
  ambito: AmbitoAtencion;
  nivel_prioridad: NivelPrioridad;
  motivo_consulta: string;
  observaciones: string;
}

// ── Seguimiento ───────────────────────────────────────────────

export interface Seguimiento {
  id_seguimiento: number;
  id_atencion: number;
  id_profesional: number;
  numero_sesion: number;
  fecha_seguimiento: string;
  tipo_intervencion: TipoIntervencion;
  asistio_aprendiz: boolean;
  observaciones: string;
  estado_resultante: EstadoCaso;
  fecha_registro: string;
}

export interface SeguimientoCreate {
  id_atencion: number;
  fecha_seguimiento: string;
  tipo_intervencion: TipoIntervencion;
  asistio_aprendiz: boolean;
  observaciones: string;
  estado_resultante: EstadoCaso;
}

// ── Programación ──────────────────────────────────────────────

export interface Programacion {
  id_programacion: number;
  id_atencion: number;
  id_profesional_asignado: number;
  id_profesional_cierre: number | null;
  fecha_programada: string;
  estado_programacion: EstadoProgramacion;
  fecha_cierre: string | null;
  resultado_cierre: string | null;
  email_recordatorio_enviado: boolean;
  fecha_creacion: string;
}

export type EstadoSolicitudCita =
  | "PENDIENTE"
  | "CONFIRMADA"
  | "RECHAZADA"
  | "CANCELADA";

export interface ProfesionalCitas {
  id_usuario: number;
  nombres: string;
  apellidos: string;
  cargo_especialidad: string | null;
}

export interface DisponibilidadCita {
  id_disponibilidad: number;
  id_profesional: number;
  fecha_hora_inicio: string;
  fecha_hora_fin: string;
}

export interface SolicitudCita {
  id_solicitud: number;
  id_disponibilidad: number;
  nombre_aprendiz: string;
  tipo_documento: string;
  numero_documento: string;
  correo_institucional: string;
  telefono: string;
  programa_formacion: string;
  ficha: string;
  nombre_profesional: string;
  cargo_especialidad: string | null;
  fecha_hora_inicio: string;
  fecha_hora_fin: string;
  motivo: string;
  estado: EstadoSolicitudCita;
  fecha_solicitud: string;
  fecha_respuesta: string | null;
}

export interface ApunteCita {
  id_apunte: number;
  id_solicitud: number;
  id_profesional: number;
  contenido: string;
  fecha_registro: string;
}

export interface CitaHistorial {
  id_solicitud: number;
  fecha_hora_inicio: string;
  fecha_hora_fin: string;
  motivo: string;
  apuntes: ApunteCita[];
}

export interface HistorialPaciente {
  nombre_aprendiz: string;
  tipo_documento: string;
  numero_documento: string;
  citas: CitaHistorial[];
}

export interface SolicitudCitaCreate {
  id_disponibilidad: number;
  motivo: string;
  telefono: string;
  programa_formacion: string;
  ficha: string;
}

// ── Citación ──────────────────────────────────────────────────

export interface Citacion {
  id_citacion: number;
  id_atencion: number;
  id_profesional: number;
  asunto: string;
  contenido_borrador: string;
  estado_envio: "BORRADOR" | "REALIZADA" | "CANCELADA";
  canal_contacto: MedioComunicacion | null;
  correo_destino: string | null;
  fecha_realizacion: string | null;
  fecha_creacion: string;
}

export interface CitacionCreate {
  id_atencion: number;
  asunto: string;
  contenido_borrador: string;
  canal_contacto?: MedioComunicacion;
  correo_destino?: string;
}

// ── Indicadores ───────────────────────────────────────────────

export interface Metricas {
  identificada: number;
  contactada: number;
  en_seguimiento: number;
  pendiente_seguimiento: number;
  cerrada: number;
  remitida: number;
  total: number;
  vencidos: number;
}

// ── Auditoría ─────────────────────────────────────────────────

export interface RegistroAuditoria {
  id_auditoria: number;
  id_usuario: number | null;
  entidad_afectada: string;
  id_registro_afectado: string;
  accion: AccionAuditoria;
  datos_anteriores: Record<string, unknown> | null;
  datos_nuevos: Record<string, unknown> | null;
  ip_origen: string | null;
  fecha_evento: string;
}

// ── Usuario ───────────────────────────────────────────────────

export interface Usuario {
  id_usuario: number;
  id_rol: number;
  tipo_documento: string;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  correo_institucional: string;
  telefono: string | null;
  edad: number | null;
  medio_comunicacion_preferido: MedioComunicacion | null;
  programa_formacion: string | null;
  ficha: string | null;
  sede: string | null;
  contacto_emergencia_nombre: string | null;
  contacto_emergencia_parentesco: string | null;
  contacto_emergencia_telefono: string | null;
  cargo_especialidad: string | null;
  activo: boolean;
  fecha_creacion: string;
}
