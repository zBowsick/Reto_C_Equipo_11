/**
 * Formulario de registro de aprendiz con detección de duplicados no bloqueante.
 * PBI007: alerta preventiva con opción "Continuar de todas formas".
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { verificarDuplicado, crearAprendiz } from "../api/aprendices";
import AlertaDuplicado from "../components/ui/AlertaDuplicado";
import type { AprendizCreate, TipoDocumentoAprendiz, MedioComunicacion, Aprendiz } from "../types";
import toast from "react-hot-toast";

const TIPOS_DOC: TipoDocumentoAprendiz[] = ["CC", "TI", "CE", "PPT", "PAS"];
const MEDIOS: MedioComunicacion[] = ["LLAMADA", "WHATSAPP", "CORREO", "PRESENCIAL"];

const INICIAL: AprendizCreate = {
  id_coordinacion: 1,
  tipo_documento: "CC",
  numero_documento: "",
  nombres: "",
  apellidos: "",
  edad: 18,
  correo: "",
  telefono: "",
  medio_comunicacion_preferido: "LLAMADA",
  programa_formacion: "",
  ficha: "",
  sede: "",
  contacto_emergencia_nombre: "",
  contacto_emergencia_parentesco: "",
  contacto_emergencia_telefono: "",
};

export default function NuevoAprendiz() {
  const navigate = useNavigate();
  const [form, setForm] = useState<AprendizCreate>(INICIAL);
  const [cargando, setCargando] = useState(false);
  const [duplicado, setDuplicado] = useState<Aprendiz | null>(null);
  const [mensajeDup, setMensajeDup] = useState("");

  const set = (key: keyof AprendizCreate, value: unknown) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.correo && !form.telefono) {
      toast.error("Se requiere al menos un medio de contacto (correo o teléfono).");
      return;
    }
    setCargando(true);
    try {
      const check = await verificarDuplicado(form.tipo_documento, form.numero_documento);
      if (check.existe && check.aprendiz) {
        setDuplicado(check.aprendiz);
        setMensajeDup(check.mensaje);
        setCargando(false);
        return;
      }
      await guardar(false);
    } catch {
      toast.error("Error al verificar duplicado.");
      setCargando(false);
    }
  };

  const guardar = async (forzar: boolean) => {
    setCargando(true);
    try {
      const nuevo = await crearAprendiz(form, forzar);
      toast.success("Aprendiz registrado correctamente.");
      navigate(`/aprendices/${nuevo.id_aprendiz}`);
    } catch (err: unknown) {
      toast.error("Error al guardar el aprendiz.");
    } finally {
      setCargando(false);
    }
  };

  const campo = (
    label: string,
    key: keyof AprendizCreate,
    type = "text",
    required = false
  ) => (
    <div>
      <label className="block text-sm font-medium text-espresso mb-1">
        {label} {required && <span className="text-alerta">*</span>}
      </label>
      <input
        type={type}
        value={(form[key] as string) ?? ""}
        onChange={(e) => set(key, type === "number" ? Number(e.target.value) : e.target.value)}
        required={required}
        className="w-full border border-arena rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-terracota/40"
      />
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Alerta de duplicado */}
      {duplicado && (
        <AlertaDuplicado
          aprendiz={duplicado}
          mensaje={mensajeDup}
          onContinuar={() => { setDuplicado(null); guardar(true); }}
          onCancelar={() => setDuplicado(null)}
          cargando={cargando}
        />
      )}

      <div>
        <h2 className="font-serif text-2xl text-espresso font-bold">Nuevo aprendiz</h2>
        <p className="text-sm text-gray-500 mt-1">
          Todos los campos marcados con <span className="text-alerta">*</span> son obligatorios.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Identificación */}
        <section className="bg-white rounded-2xl border border-arena p-6 space-y-4">
          <h3 className="font-semibold text-espresso text-sm uppercase tracking-wide">
            Identificación
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-espresso mb-1">
                Tipo de documento <span className="text-alerta">*</span>
              </label>
              <select
                value={form.tipo_documento}
                onChange={(e) => set("tipo_documento", e.target.value as TipoDocumentoAprendiz)}
                className="w-full border border-arena rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-terracota/40"
              >
                {TIPOS_DOC.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            {campo("Número de documento", "numero_documento", "text", true)}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {campo("Nombres", "nombres", "text", true)}
            {campo("Apellidos", "apellidos", "text", true)}
          </div>
          {campo("Edad", "edad", "number", true)}
        </section>

        {/* Contacto */}
        <section className="bg-white rounded-2xl border border-arena p-6 space-y-4">
          <h3 className="font-semibold text-espresso text-sm uppercase tracking-wide">
            Contacto <span className="text-xs text-gray-400 normal-case font-normal">(al menos uno)</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {campo("Correo electrónico", "correo", "email")}
            {campo("Teléfono", "telefono", "text")}
          </div>
          <div>
            <label className="block text-sm font-medium text-espresso mb-1">
              Medio de comunicación preferido <span className="text-alerta">*</span>
            </label>
            <select
              value={form.medio_comunicacion_preferido}
              onChange={(e) => set("medio_comunicacion_preferido", e.target.value as MedioComunicacion)}
              className="w-full border border-arena rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-terracota/40"
            >
              {MEDIOS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </section>

        {/* Formación */}
        <section className="bg-white rounded-2xl border border-arena p-6 space-y-4">
          <h3 className="font-semibold text-espresso text-sm uppercase tracking-wide">
            Información de formación
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {campo("Programa de formación", "programa_formacion", "text", true)}
            {campo("Número de ficha", "ficha", "text", true)}
          </div>
          {campo("Sede", "sede", "text", true)}
        </section>

        {/* Contacto de emergencia */}
        <section className="bg-white rounded-2xl border border-arena p-6 space-y-4">
          <h3 className="font-semibold text-espresso text-sm uppercase tracking-wide">
            Contacto de emergencia
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {campo("Nombre completo", "contacto_emergencia_nombre", "text", true)}
            {campo("Parentesco", "contacto_emergencia_parentesco", "text", true)}
          </div>
          {campo("Teléfono de emergencia", "contacto_emergencia_telefono", "text", true)}
        </section>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex-1 border border-arena text-espresso rounded-xl py-3 text-sm font-medium hover:bg-crema transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={cargando}
            className="flex-1 bg-espresso text-pergamino rounded-xl py-3 text-sm font-semibold hover:bg-oxido transition-colors disabled:opacity-50"
          >
            {cargando ? "Guardando…" : "Registrar aprendiz"}
          </button>
        </div>
      </form>
    </div>
  );
}
