import { NavLink, Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuth } from "../../context/AuthContext";
import Icon from "../ui/Icon";

const TITULOS: Record<string, string> = {
  "/": "Panel principal",
  "/aprendices": "Aprendices",
  "/aprendices/nuevo": "Nuevo aprendiz",
  "/indicadores": "Indicadores de gestión",
  "/agenda": "Disponibilidad y citas",
  "/usuarios": "Gestión de usuarios",
  "/auditoria": "Accesos y auditoría",
};

export default function AppShell() {
  const { pathname } = useLocation();
  const { esAdmin, esProfesional } = useAuth();
  const titulo = pathname.startsWith("/atenciones/")
    ? "Ficha del aprendiz"
    : pathname.startsWith("/agenda/historial/")
      ? "Historial del paciente"
      : TITULOS[pathname] ?? "Conecta";

  return (
    <div className="flex min-h-screen bg-crema">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar titulo={titulo} />
        <nav aria-label="Navegación móvil" className="flex gap-1 overflow-x-auto border-b border-arena/70 bg-[#fffdfa] px-3 py-2 md:hidden">
          <NavLink to="/" end className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs ${isActive ? "bg-espresso text-white" : "text-espresso"}`}>
            <Icon name="home" size={14} /> Inicio
          </NavLink>
          <NavLink to="/aprendices" className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs ${isActive ? "bg-espresso text-white" : "text-espresso"}`}>
            <Icon name="users" size={14} /> Aprendices
          </NavLink>
          <NavLink to="/indicadores" className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs ${isActive ? "bg-espresso text-white" : "text-espresso"}`}>
            <Icon name="chart" size={14} /> Indicadores
          </NavLink>
          {esProfesional && (
            <NavLink to="/agenda" className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs ${isActive ? "bg-espresso text-white" : "text-espresso"}`}>
              <Icon name="chart" size={14} /> Agenda
            </NavLink>
          )}
          {esAdmin && <>
            <NavLink to="/usuarios" className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs ${isActive ? "bg-espresso text-white" : "text-espresso"}`}>
              <Icon name="users" size={14} /> Usuarios
            </NavLink>
            <NavLink to="/auditoria" className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs ${isActive ? "bg-espresso text-white" : "text-espresso"}`}>
              <Icon name="shield" size={14} /> Auditoría
            </NavLink>
          </>}
        </nav>
        <main className="mx-auto w-full max-w-[1500px] flex-1 p-4 md:p-7 xl:px-9">
          <Outlet />
        </main>
      </div>
      <NavLink
        to="/c4"
        aria-label="Abrir modelo C4"
        title="Modelo C4"
        className="fixed bottom-4 left-4 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-terracota text-xs font-bold text-white shadow-lg transition hover:bg-terracota/90 md:hidden"
      >
        C4
      </NavLink>
    </div>
  );
}
