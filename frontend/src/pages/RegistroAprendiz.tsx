import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { registrarAprendiz } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import type { UsuarioRegistroAprendiz } from "../types";
import { cumpleCriteriosContrasena } from "../utils/password";
import Icon from "../components/ui/Icon";

const INICIAL: UsuarioRegistroAprendiz = {
  tipo_documento: "TI",
  numero_documento: "",
  nombres: "",
  apellidos: "",
  correo_institucional: "",
  telefono: "",
  edad: 0,
  medio_comunicacion_preferido: "LLAMADA",
  programa_formacion: "",
  ficha: "",
  sede: "",
  contacto_emergencia_nombre: "",
  contacto_emergencia_parentesco: "",
  contacto_emergencia_telefono: "",
  password: "",
};

const MEDIOS = [
  ["LLAMADA", "Llamada"],
  ["WHATSAPP", "WhatsApp"],
  ["CORREO", "Correo"],
  ["PRESENCIAL", "Presencial"],
] as const;

export default function RegistroAprendiz() {
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(INICIAL);
  const [confirmacion, setConfirmacion] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const actualizar = (campo: keyof UsuarioRegistroAprendiz, valor: string | number) => {
    setForm((actual) => ({ ...actual, [campo]: valor }));
    setError("");
  };

  const enviar = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!cumpleCriteriosContrasena(form.password)) {
      setError("Usa al menos 8 caracteres, una mayúscula y un carácter especial.");
      return;
    }
    if (form.password !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setCargando(true);
    setError("");
    try {
      const sesion = await registrarAprendiz({
        ...form,
        telefono: form.telefono?.trim() || undefined,
      });
      iniciarSesion(sesion);
      navigate("/portal", { replace: true });
    } catch (err: unknown) {
      const detalle = axios.isAxiosError<{ detail?: string }>(err)
        ? err.response?.data?.detail
        : undefined;
      setError(detalle ?? "No se pudo crear la cuenta. Inténtalo de nuevo.");
    } finally {
      setCargando(false);
    }
  };

  const campoClase = "mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[11px] font-normal outline-none focus:border-terracota";

  return (
    <div className="min-h-screen bg-crema">
      <header className="flex h-[62px] items-center justify-between border-b border-arena/70 bg-[#fbf8f4] px-5 sm:px-8">
        <Link to="/login" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-terracota text-white"><Icon name="shield" size={18} /></span>
          <span>
            <strong className="block font-serif text-[17px] leading-none text-espresso">Conecta</strong>
            <small className="mt-1 block text-[8px] uppercase tracking-[0.14em] text-[#927f75]">Dimensión Psicosocial</small>
          </span>
        </Link>
        <Link to="/login" className="text-[10px] font-semibold text-espresso hover:text-terracota">Ya tengo cuenta</Link>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="mb-5">
          <p className="eyebrow mb-2">Cuenta de aprendiz</p>
          <h1 className="font-serif text-2xl font-bold text-espresso">Crear cuenta</h1>
          <p className="mt-1 text-[11px] leading-5 text-[#89776e]">
            Completa tus datos para crear tu espacio personal. El perfil se asigna automáticamente y no permite consultar notas clínicas.
          </p>
        </div>

        <form onSubmit={enviar} className="space-y-4">
          <section className="soft-card space-y-3 p-5 sm:p-6">
            <h2 className="text-[11px] font-bold uppercase tracking-wide text-espresso">Identificación</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[10px] font-semibold text-espresso">
                Tipo de documento *
                <select value={form.tipo_documento} onChange={(e) => actualizar("tipo_documento", e.target.value)} className={campoClase}>
                  <option value="CC">Cédula de ciudadanía (CC)</option>
                  <option value="TI">Tarjeta de identidad (TI)</option>
                  <option value="CE">Cédula de extranjería (CE)</option>
                  <option value="PAS">Pasaporte</option>
                </select>
              </label>
              <label className="block text-[10px] font-semibold text-espresso">
                Número de documento *
                <input required minLength={4} maxLength={25} value={form.numero_documento} onChange={(e) => actualizar("numero_documento", e.target.value)} className={campoClase} />
              </label>
              <label className="block text-[10px] font-semibold text-espresso">
                Nombres *
                <input required minLength={2} maxLength={100} value={form.nombres} onChange={(e) => actualizar("nombres", e.target.value)} className={campoClase} />
              </label>
              <label className="block text-[10px] font-semibold text-espresso">
                Apellidos *
                <input required minLength={2} maxLength={100} value={form.apellidos} onChange={(e) => actualizar("apellidos", e.target.value)} className={campoClase} />
              </label>
              <label className="block text-[10px] font-semibold text-espresso sm:col-span-2">
                Edad *
                <input required type="number" min={14} max={100} step={1} value={form.edad || ""} onChange={(e) => actualizar("edad", Number(e.target.value))} className={campoClase} />
              </label>
            </div>
          </section>

          <section className="soft-card space-y-3 p-5 sm:p-6">
            <h2 className="text-[11px] font-bold uppercase tracking-wide text-espresso">
              Contacto <span className="font-normal normal-case text-[#958278]">(teléfono opcional; correo requerido para iniciar sesión)</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[10px] font-semibold text-espresso">
                Correo electrónico *
                <input required type="email" maxLength={150} value={form.correo_institucional} onChange={(e) => actualizar("correo_institucional", e.target.value)} className={campoClase} />
              </label>
              <label className="block text-[10px] font-semibold text-espresso">
                Teléfono
                <input type="tel" minLength={7} maxLength={25} value={form.telefono ?? ""} onChange={(e) => actualizar("telefono", e.target.value)} className={campoClase} />
              </label>
              <label className="block text-[10px] font-semibold text-espresso sm:col-span-2">
                Medio de comunicación preferido *
                <select value={form.medio_comunicacion_preferido} onChange={(e) => actualizar("medio_comunicacion_preferido", e.target.value)} className={campoClase}>
                  {MEDIOS.map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
                </select>
              </label>
            </div>
          </section>

          <section className="soft-card space-y-3 p-5 sm:p-6">
            <h2 className="text-[11px] font-bold uppercase tracking-wide text-espresso">Información de formación</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[10px] font-semibold text-espresso">
                Programa de formación *
                <input required minLength={3} maxLength={180} value={form.programa_formacion} onChange={(e) => actualizar("programa_formacion", e.target.value)} className={campoClase} />
              </label>
              <label className="block text-[10px] font-semibold text-espresso">
                Número de ficha *
                <input required maxLength={25} value={form.ficha} onChange={(e) => actualizar("ficha", e.target.value)} className={campoClase} />
              </label>
              <label className="block text-[10px] font-semibold text-espresso sm:col-span-2">
                Sede *
                <input required minLength={2} maxLength={100} value={form.sede} onChange={(e) => actualizar("sede", e.target.value)} className={campoClase} />
              </label>
            </div>
          </section>

          <section className="soft-card space-y-3 p-5 sm:p-6">
            <h2 className="text-[11px] font-bold uppercase tracking-wide text-espresso">Contacto de emergencia</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[10px] font-semibold text-espresso">
                Nombre completo *
                <input required minLength={2} maxLength={150} value={form.contacto_emergencia_nombre} onChange={(e) => actualizar("contacto_emergencia_nombre", e.target.value)} className={campoClase} />
              </label>
              <label className="block text-[10px] font-semibold text-espresso">
                Parentesco *
                <input required minLength={2} maxLength={50} value={form.contacto_emergencia_parentesco} onChange={(e) => actualizar("contacto_emergencia_parentesco", e.target.value)} className={campoClase} />
              </label>
              <label className="block text-[10px] font-semibold text-espresso sm:col-span-2">
                Teléfono de emergencia *
                <input required type="tel" minLength={7} maxLength={25} value={form.contacto_emergencia_telefono} onChange={(e) => actualizar("contacto_emergencia_telefono", e.target.value)} className={campoClase} />
              </label>
            </div>
          </section>

          <section className="soft-card space-y-3 p-5 sm:p-6">
            <h2 className="text-[11px] font-bold uppercase tracking-wide text-espresso">Seguridad de la cuenta</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[10px] font-semibold text-espresso">
                Contraseña *
                <span className="relative mt-1.5 block">
                  <input required type={mostrarPassword ? "text" : "password"} minLength={8} maxLength={72} autoComplete="new-password" value={form.password} onChange={(e) => actualizar("password", e.target.value)} className={`${campoClase} pr-10`} />
                  <button type="button" onClick={() => setMostrarPassword((visible) => !visible)} aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"} className="absolute inset-y-0 right-2 flex items-center px-1 text-[#89776e] hover:text-terracota">
                    <Icon name={mostrarPassword ? "eyeOff" : "eye"} size={16} />
                  </button>
                </span>
              </label>
              <label className="block text-[10px] font-semibold text-espresso">
                Confirmar contraseña *
                <span className="relative mt-1.5 block">
                  <input required type={mostrarConfirmacion ? "text" : "password"} minLength={8} maxLength={72} autoComplete="new-password" value={confirmacion} onChange={(e) => { setConfirmacion(e.target.value); setError(""); }} className={`${campoClase} pr-10`} />
                  <button type="button" onClick={() => setMostrarConfirmacion((visible) => !visible)} aria-label={mostrarConfirmacion ? "Ocultar confirmación" : "Mostrar confirmación"} className="absolute inset-y-0 right-2 flex items-center px-1 text-[#89776e] hover:text-terracota">
                    <Icon name={mostrarConfirmacion ? "eyeOff" : "eye"} size={16} />
                  </button>
                </span>
              </label>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[9px] text-[#89776e]">
              <li className={form.password.length >= 8 ? "text-[#557263]" : ""}>{form.password.length >= 8 ? "✓" : "•"} Mínimo 8 caracteres</li>
              <li className={/[A-Z]/.test(form.password) ? "text-[#557263]" : ""}>{/[A-Z]/.test(form.password) ? "✓" : "•"} Una mayúscula</li>
              <li className={/[^A-Za-z0-9]/.test(form.password) ? "text-[#557263]" : ""}>{/[^A-Za-z0-9]/.test(form.password) ? "✓" : "•"} Un carácter especial</li>
              <li className={new TextEncoder().encode(form.password).length <= 72 ? "text-[#557263]" : "text-alerta"}>Máximo 72 bytes</li>
            </ul>
          </section>

          {error && <p role="alert" className="rounded-lg border border-alerta/20 bg-alerta-suave px-3 py-2 text-[10px] text-alerta">{error}</p>}

          <button type="submit" disabled={cargando} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-espresso text-[10px] font-bold text-white transition hover:bg-[#51352e] disabled:cursor-not-allowed disabled:opacity-60">
            {cargando ? "Creando cuenta…" : "Registrar aprendiz"}
            {!cargando && <Icon name="arrow" size={14} />}
          </button>
        </form>

        <p className="mt-4 text-center text-[9px] leading-4 text-[#958278]">
          Si ya tienes un proceso de acompañamiento, el equipo psicosocial te orientará sobre tu información y próximos pasos.
        </p>
      </main>
    </div>
  );
}
