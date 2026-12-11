import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Icon from "../ui/Icon";

const NAV = [
  { to: "/", label: "Panel principal", icon: "home" as const },
  { to: "/aprendices", label: "Aprendices", icon: "users" as const },
  { to: "/indicadores", label: "Indicadores", icon: "chart" as const },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-terracota text-white shadow-sm">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 2.8 21 8v8l-9 5.2L3 16V8l9-5.2Z" />
          <path d="m8 7 8 10M16.8 8.3 7 14.8M12 2.8 7 14.8l5 6.4 4-14.2" />
        </svg>
      </span>
      <span>
        <span className="block font-serif text-[17px] font-bold leading-none text-white">Conecta</span>
        <span className="mt-1 block whitespace-nowrap text-[7px] uppercase tracking-[0.1em] text-[#d9b9a7]">Dimensión Psicosocial</span>
      </span>
    </div>
  );
}

export default function Sidebar() {
  const { sesion, cerrarSesion, esAdmin, esProfesional } = useAuth();
  const initials = `${sesion?.nombres?.[0] ?? ""}${sesion?.apellidos?.[0] ?? ""}` || "U";

  return (
    <aside className="hidden min-h-screen w-[18vw] min-w-[164px] max-w-[228px] shrink-0 flex-col bg-espresso text-white md:flex">
      <div className="border-b border-white/10 px-3 py-5 lg:px-5">
        <Brand />
      </div>

      <div className="px-3 pb-2 pt-7 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/40 lg:px-5">
        Espacio de trabajo
      </div>
      <nav aria-label="Navegación principal" className="flex-1 space-y-1 px-3">
        {NAV.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] transition ${
                isActive
                  ? "bg-white/10 font-semibold text-white before:absolute before:-right-3 before:h-6 before:w-[3px] before:rounded-l-full before:bg-terracota"
                  : "text-white/70 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <Icon name={icon} size={16} className="text-[#d59b7e]" />
            {label}
          </NavLink>
        ))}
        {esProfesional && (
          <NavLink
            to="/agenda"
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] transition ${
                isActive
                  ? "bg-white/10 font-semibold text-white before:absolute before:-right-3 before:h-6 before:w-[3px] before:rounded-l-full before:bg-terracota"
                  : "text-white/70 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <Icon name="chart" size={16} className="text-[#d59b7e]" />
            Agenda de citas
          </NavLink>
        )}
        {esAdmin && (
          <>
            <NavLink
              to="/usuarios"
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] transition ${
                  isActive
                    ? "bg-white/10 font-semibold text-white before:absolute before:-right-3 before:h-6 before:w-[3px] before:rounded-l-full before:bg-terracota"
                    : "text-white/70 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <Icon name="users" size={16} className="text-[#d59b7e]" />
              Usuarios
            </NavLink>
            <NavLink
              to="/auditoria"
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] transition ${
                  isActive
                    ? "bg-white/10 font-semibold text-white before:absolute before:-right-3 before:h-6 before:w-[3px] before:rounded-l-full before:bg-terracota"
                    : "text-white/70 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <Icon name="shield" size={16} className="text-[#d59b7e]" />
              Accesos y auditoría
            </NavLink>
          </>
        )}
      </nav>

      <div className="mx-3 mb-3 rounded-xl border border-white/10 bg-white/[0.035] p-3">
        <div className="flex items-center gap-2 text-[10px] font-semibold text-white/85">
          <Icon name="lock" size={14} className="text-[#d59b7e]" />
          Datos protegidos
        </div>
        <p className="mt-1 pl-[22px] text-[9px] text-white/45">Sesión cifrada y trazable</p>
      </div>
      {sesion && (
        <div className="flex items-center gap-2.5 border-t border-white/10 px-4 py-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-terracota text-[10px] font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[10px] font-semibold">{sesion.nombres} {sesion.apellidos}</p>
            <p className="truncate text-[9px] text-white/45">{sesion.rol.replace(/_/g, " ")}</p>
          </div>
          <button
            onClick={cerrarSesion}
            className="rounded-md p-1.5 text-white/50 transition hover:bg-white/10 hover:text-white"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <Icon name="logout" size={15} />
          </button>
        </div>
      )}
      <NavLink
        to="/c4"
        className={({ isActive }) =>
          `mx-3 mb-4 flex items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2.5 text-[11px] font-semibold transition ${
            isActive
              ? "bg-white/10 text-white"
              : "text-white/75 hover:bg-white/5 hover:text-white"
          }`
        }
      >
        <span className="rounded bg-terracota px-1.5 py-0.5 text-[10px] font-bold text-white">C4</span>
        Modelo de arquitectura
      </NavLink>
    </aside>
  );
}
