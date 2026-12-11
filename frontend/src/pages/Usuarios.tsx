import { useEffect, useMemo, useState } from "react";
import { actualizarUsuario, crearUsuario, listarRoles, listarUsuarios } from "../api/usuarios";
import type { RolSistema, Usuario, UsuarioCreate, UsuarioUpdate } from "../types";
import { cumpleCriteriosContrasena } from "../utils/password";
import Icon from "../components/ui/Icon";
import toast from "react-hot-toast";
import axios from "axios";

const ROLES_DOCUMENTO = ["CC", "CE", "TI", "PAS"];
const ROLES_GESTIONABLES = new Set(["ADMINISTRADOR", "COORDINADOR", "PROFESIONAL_PSICOSOCIAL"]);

const INICIAL: UsuarioCreate = {
  id_rol: 0,
  tipo_documento: "CC",
  numero_documento: "",
  nombres: "",
  apellidos: "",
  correo_institucional: "",
  telefono: "",
  cargo_especialidad: "",
  password: "",
};

function mensajeError(error: unknown): string {
  if (axios.isAxiosError<{ detail?: string }>(error)) {
    return error.response?.data?.detail ?? "No se pudo completar la solicitud.";
  }
  return "No se pudo completar la solicitud.";
}

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [roles, setRoles] = useState<RolSistema[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [form, setForm] = useState(INICIAL);
  const [error, setError] = useState("");
  const [editando, setEditando] = useState<Usuario | null>(null);
  const [formEdicion, setFormEdicion] = useState<UsuarioUpdate>({});
  const [errorEdicion, setErrorEdicion] = useState("");
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  const rolesPersonal = useMemo(
    () => roles.filter((rol) => ROLES_GESTIONABLES.has(rol.nombre)),
    [roles]
  );
  const nombresRol = useMemo(
    () => new Map(roles.map((rol) => [rol.id_rol, rol.nombre])),
    [roles]
  );

  const cargar = async () => {
    setCargando(true);
    try {
      const [listaUsuarios, listaRoles] = await Promise.all([listarUsuarios(), listarRoles()]);
      setUsuarios(listaUsuarios);
      setRoles(listaRoles);
      setForm((actual) => ({
        ...actual,
        id_rol: actual.id_rol || listaRoles.find((r) => ROLES_GESTIONABLES.has(r.nombre))?.id_rol || 0,
      }));
    } catch (err: unknown) {
      toast.error(mensajeError(err));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const actualizar = (campo: keyof UsuarioCreate, valor: string | number) => {
    setForm((actual) => ({ ...actual, [campo]: valor }));
    setError("");
  };

  const iniciarEdicion = (usuario: Usuario) => {
    setEditando(usuario);
    setErrorEdicion("");
    setFormEdicion({
      id_rol: usuario.id_rol,
      activo: usuario.activo,
      tipo_documento: usuario.tipo_documento,
      numero_documento: usuario.numero_documento,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      correo_institucional: usuario.correo_institucional,
      telefono: usuario.telefono,
      edad: usuario.edad,
      medio_comunicacion_preferido: usuario.medio_comunicacion_preferido,
      programa_formacion: usuario.programa_formacion,
      ficha: usuario.ficha,
      sede: usuario.sede,
      contacto_emergencia_nombre: usuario.contacto_emergencia_nombre,
      contacto_emergencia_parentesco: usuario.contacto_emergencia_parentesco,
      contacto_emergencia_telefono: usuario.contacto_emergencia_telefono,
      cargo_especialidad: usuario.cargo_especialidad,
    });
  };

  const actualizarEdicion = (
    campo: keyof UsuarioUpdate,
    valor: UsuarioUpdate[keyof UsuarioUpdate],
  ) => {
    setFormEdicion((actual) => ({ ...actual, [campo]: valor }));
    setErrorEdicion("");
  };

  const guardarEdicion = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editando) return;
    setGuardandoEdicion(true);
    setErrorEdicion("");
    try {
      await actualizarUsuario(editando.id_usuario, formEdicion);
      toast.success("Datos del usuario actualizados.");
      setEditando(null);
      await cargar();
    } catch (err: unknown) {
      setErrorEdicion(mensajeError(err));
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const enviar = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!cumpleCriteriosContrasena(form.password)) {
      setError("Usa al menos 8 caracteres, una mayúscula y un carácter especial.");
      return;
    }

    setGuardando(true);
    setError("");
    try {
      await crearUsuario(form);
      toast.success("Usuario creado correctamente.");
      setForm({ ...INICIAL, id_rol: rolesPersonal[0]?.id_rol ?? 0 });
      setMostrarFormulario(false);
      await cargar();
    } catch (err: unknown) {
      setError(mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow mb-2 flex items-center gap-2 before:h-px before:w-5 before:bg-terracota">Administración de cuentas</p>
          <h2 className="font-serif text-[26px] font-bold text-espresso">Usuarios del sistema</h2>
          <p className="mt-1 text-[11px] text-[#89776e]">Crea y consulta cuentas de administradores, coordinadores y profesionales.</p>
        </div>
        <button
          onClick={() => { setMostrarFormulario((visible) => !visible); setError(""); }}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-terracota px-4 py-2.5 text-[10px] font-bold text-white transition hover:bg-oxido sm:self-auto"
        >
          <Icon name={mostrarFormulario ? "chevron" : "plus"} size={15} />
          {mostrarFormulario ? "Cerrar formulario" : "Registrar usuario"}
        </button>
      </section>

      {mostrarFormulario && (
        <form onSubmit={enviar} className="soft-card space-y-4 p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f7e5dc] text-terracota"><Icon name="users" size={18} /></span>
            <div>
              <h3 className="font-serif text-[14px] font-bold text-espresso">Registrar cuenta de personal</h3>
              <p className="mt-0.5 text-[9px] text-[#958278]">El perfil determina sus permisos dentro de Conecta.</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-[9px] font-semibold text-espresso">
              Rol
              <select required value={form.id_rol} onChange={(e) => actualizar("id_rol", Number(e.target.value))} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota">
                <option value={0} disabled>Selecciona un perfil</option>
                {rolesPersonal.map((rol) => <option key={rol.id_rol} value={rol.id_rol}>{rol.nombre.replace(/_/g, " ")}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Tipo de documento
              <select value={form.tipo_documento} onChange={(e) => actualizar("tipo_documento", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota">
                {ROLES_DOCUMENTO.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Número de documento
              <input required minLength={4} maxLength={25} value={form.numero_documento} onChange={(e) => actualizar("numero_documento", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Nombres
              <input required minLength={2} maxLength={100} value={form.nombres} onChange={(e) => actualizar("nombres", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Apellidos
              <input required minLength={2} maxLength={100} value={form.apellidos} onChange={(e) => actualizar("apellidos", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Correo electrónico
              <input required type="email" maxLength={150} value={form.correo_institucional} onChange={(e) => actualizar("correo_institucional", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Teléfono <span className="font-normal text-[#98867b]">(opcional)</span>
              <input value={form.telefono ?? ""} onChange={(e) => actualizar("telefono", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Cargo o especialidad <span className="font-normal text-[#98867b]">(opcional)</span>
              <input value={form.cargo_especialidad ?? ""} onChange={(e) => actualizar("cargo_especialidad", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Contraseña temporal
              <span className="relative mt-1.5 block">
                <input required type={mostrarPassword ? "text" : "password"} minLength={8} maxLength={72} autoComplete="new-password" value={form.password} onChange={(e) => actualizar("password", e.target.value)} className="h-10 w-full rounded-lg border border-arena bg-white px-3 pr-10 text-[10px] font-normal outline-none focus:border-terracota" />
                <button type="button" onClick={() => setMostrarPassword((visible) => !visible)} aria-label={mostrarPassword ? "Ocultar contraseña temporal" : "Mostrar contraseña temporal"} className="absolute inset-y-0 right-2 flex items-center px-1 text-[#89776e] hover:text-terracota">
                  <Icon name={mostrarPassword ? "eyeOff" : "eye"} size={16} />
                </button>
              </span>
            </label>
          </div>

          <p className="text-[9px] text-[#89776e]">Contraseña: mínimo 8 caracteres, una mayúscula y un carácter especial; máximo 72 bytes.</p>
          {error && <p role="alert" className="rounded-lg border border-alerta/20 bg-alerta-suave px-3 py-2 text-[10px] text-alerta">{error}</p>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMostrarFormulario(false)} className="rounded-lg border border-arena px-4 py-2 text-[9px] font-semibold text-espresso hover:bg-crema">Cancelar</button>
            <button type="submit" disabled={guardando || !rolesPersonal.length} className="rounded-lg bg-terracota px-4 py-2 text-[9px] font-bold text-white hover:bg-oxido disabled:cursor-not-allowed disabled:opacity-60">{guardando ? "Guardando…" : "Crear usuario"}</button>
          </div>
        </form>
      )}

      {editando && (
        <form onSubmit={guardarEdicion} className="soft-card space-y-4 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow mb-1">Administración de cuentas</p>
              <h3 className="font-serif text-[16px] font-bold text-espresso">Editar a {editando.nombres} {editando.apellidos}</h3>
              <p className="mt-1 text-[9px] text-[#958278]">Puedes cambiar datos personales, rol y estado de la cuenta.</p>
            </div>
            <button type="button" onClick={() => setEditando(null)} aria-label="Cerrar edición" className="rounded-lg border border-arena px-3 py-1.5 text-[9px] font-semibold text-[#725d53] hover:text-terracota">Cerrar</button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-[9px] font-semibold text-espresso">
              Rol
              <select required value={formEdicion.id_rol ?? ""} onChange={(e) => actualizarEdicion("id_rol", Number(e.target.value))} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota">
                {roles.map((rol) => <option key={rol.id_rol} value={rol.id_rol}>{rol.nombre.replace(/_/g, " ")}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Estado de la cuenta
              <select required value={formEdicion.activo ? "true" : "false"} onChange={(e) => actualizarEdicion("activo", e.target.value === "true")} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota">
                <option value="true">Activo</option>
                <option value="false">Inactivo</option>
              </select>
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Tipo de documento
              <select required value={formEdicion.tipo_documento ?? ""} onChange={(e) => actualizarEdicion("tipo_documento", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota">
                {ROLES_DOCUMENTO.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Número de documento
              <input required minLength={4} maxLength={25} value={formEdicion.numero_documento ?? ""} onChange={(e) => actualizarEdicion("numero_documento", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Nombres
              <input required minLength={2} maxLength={100} value={formEdicion.nombres ?? ""} onChange={(e) => actualizarEdicion("nombres", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Apellidos
              <input required minLength={2} maxLength={100} value={formEdicion.apellidos ?? ""} onChange={(e) => actualizarEdicion("apellidos", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Correo electrónico
              <input required type="email" maxLength={150} value={formEdicion.correo_institucional ?? ""} onChange={(e) => actualizarEdicion("correo_institucional", e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Teléfono
              <input type="tel" value={formEdicion.telefono ?? ""} onChange={(e) => actualizarEdicion("telefono", e.target.value || null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Edad
              <input type="number" min={14} max={100} value={formEdicion.edad ?? ""} onChange={(e) => actualizarEdicion("edad", e.target.value ? Number(e.target.value) : null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Medio de comunicación preferido
              <select value={formEdicion.medio_comunicacion_preferido ?? ""} onChange={(e) => actualizarEdicion("medio_comunicacion_preferido", e.target.value ? e.target.value as UsuarioUpdate["medio_comunicacion_preferido"] : null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota">
                <option value="">Sin especificar</option>
                <option value="LLAMADA">Llamada</option>
                <option value="WHATSAPP">WhatsApp</option>
                <option value="CORREO">Correo</option>
                <option value="PRESENCIAL">Presencial</option>
              </select>
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Programa de formación
              <input value={formEdicion.programa_formacion ?? ""} onChange={(e) => actualizarEdicion("programa_formacion", e.target.value || null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Número de ficha
              <input value={formEdicion.ficha ?? ""} onChange={(e) => actualizarEdicion("ficha", e.target.value || null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Sede
              <input value={formEdicion.sede ?? ""} onChange={(e) => actualizarEdicion("sede", e.target.value || null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Contacto de emergencia
              <input value={formEdicion.contacto_emergencia_nombre ?? ""} onChange={(e) => actualizarEdicion("contacto_emergencia_nombre", e.target.value || null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Parentesco
              <input value={formEdicion.contacto_emergencia_parentesco ?? ""} onChange={(e) => actualizarEdicion("contacto_emergencia_parentesco", e.target.value || null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Teléfono de emergencia
              <input type="tel" value={formEdicion.contacto_emergencia_telefono ?? ""} onChange={(e) => actualizarEdicion("contacto_emergencia_telefono", e.target.value || null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
            <label className="text-[9px] font-semibold text-espresso">
              Cargo o especialidad
              <input value={formEdicion.cargo_especialidad ?? ""} onChange={(e) => actualizarEdicion("cargo_especialidad", e.target.value || null)} className="mt-1.5 h-10 w-full rounded-lg border border-arena bg-white px-3 text-[10px] font-normal outline-none focus:border-terracota" />
            </label>
          </div>

          {errorEdicion && <p role="alert" className="rounded-lg border border-alerta/20 bg-alerta-suave px-3 py-2 text-[10px] text-alerta">{errorEdicion}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditando(null)} className="rounded-lg border border-arena px-4 py-2 text-[9px] font-semibold text-espresso hover:bg-crema">Cancelar</button>
            <button type="submit" disabled={guardandoEdicion} className="rounded-lg bg-terracota px-4 py-2 text-[9px] font-bold text-white hover:bg-oxido disabled:cursor-not-allowed disabled:opacity-60">{guardandoEdicion ? "Guardando…" : "Guardar cambios"}</button>
          </div>
        </form>
      )}

      <section className="soft-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#eee5dd] px-4 py-3">
          <div>
            <h3 className="font-serif text-[13px] font-bold text-espresso">Cuentas registradas</h3>
            <p className="mt-0.5 text-[8px] text-[#98867b]">{usuarios.length} usuario{usuarios.length === 1 ? "" : "s"} en el sistema</p>
          </div>
          <span className="rounded-full bg-[#f5ece5] px-2.5 py-1 text-[8px] font-semibold text-[#725d53]">Solo administradores</span>
        </div>

        {cargando ? (
          <div className="space-y-2 p-4">{[1, 2, 3].map((n) => <div key={n} className="h-10 animate-pulse rounded bg-crema" />)}</div>
        ) : usuarios.length ? (
          <div className="divide-y divide-[#f1e8e0]">
            {usuarios.map((usuario) => {
              const nombreRol = nombresRol.get(usuario.id_rol) ?? "Rol";
              return (
                <div key={usuario.id_usuario} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f2e4d9] text-[9px] font-bold text-[#9b5b40]">
                    {`${usuario.nombres[0] ?? ""}${usuario.apellidos[0] ?? ""}`.toUpperCase()}
                  </span>
                  <div className="min-w-[150px] flex-1">
                    <p className="text-[10px] font-semibold text-espresso">{usuario.nombres} {usuario.apellidos}</p>
                    <p className="mt-0.5 text-[9px] text-[#98867b]">{usuario.correo_institucional}</p>
                  </div>
                  <span className="rounded-full bg-[#f6eee7] px-2.5 py-1 text-[8px] font-medium text-[#725d53]">{nombreRol.replace(/_/g, " ")}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[8px] font-medium ${usuario.activo ? "bg-[#e7eee8] text-[#557263]" : "bg-[#f0efed] text-[#736c67]"}`}>{usuario.activo ? "Activo" : "Inactivo"}</span>
                  <button type="button" onClick={() => iniciarEdicion(usuario)} className="rounded-lg border border-arena px-3 py-1.5 text-[9px] font-semibold text-[#725d53] hover:border-terracota hover:text-terracota">Editar</button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="px-4 py-10 text-center">
            <Icon name="users" size={22} className="mx-auto text-[#ad9a8d]" />
            <p className="mt-2 text-[10px] font-semibold text-espresso">Aún no hay cuentas registradas</p>
            <p className="mt-1 text-[9px] text-[#98867b]">Registra administradores, coordinadores o profesionales para empezar.</p>
          </div>
        )}
      </section>
    </div>
  );
}
