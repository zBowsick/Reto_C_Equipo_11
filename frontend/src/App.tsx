import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AppShell from "./components/layout/AppShell";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Aprendices from "./pages/Aprendices";
import NuevoAprendiz from "./pages/NuevoAprendiz";
import FichaAtencion from "./pages/FichaAtencion";
import Indicadores from "./pages/Indicadores";
import Auditoria from "./pages/Auditoria";
import Usuarios from "./pages/Usuarios";
import RegistroAprendiz from "./pages/RegistroAprendiz";
import PortalAprendiz from "./pages/PortalAprendiz";
import AgendaProfesional from "./pages/AgendaProfesional";
import HistorialPacientePage from "./pages/HistorialPaciente";

function RutaProtegida({ children }: { children: React.ReactNode }) {
  const { sesion } = useAuth();
  if (!sesion) return <Navigate to="/login" replace />;
  if (sesion.rol === "APRENDIZ") return <Navigate to="/portal" replace />;
  return <>{children}</>;
}

function RutaAprendiz({ children }: { children: React.ReactNode }) {
  const { sesion } = useAuth();
  if (!sesion) return <Navigate to="/login" replace />;
  if (sesion.rol !== "APRENDIZ") return <Navigate to="/" replace />;
  return <>{children}</>;
}

function RutaAdmin({ children }: { children: React.ReactNode }) {
  const { sesion, esAdmin } = useAuth();
  if (!sesion) return <Navigate to="/login" replace />;
  if (!esAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function RutaProfesional({ children }: { children: React.ReactNode }) {
  const { sesion, esProfesional } = useAuth();
  if (!sesion) return <Navigate to="/login" replace />;
  if (!esProfesional) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function PaginaC4() {
  return (
    <div className="fixed inset-0 z-50 bg-white">
      <iframe
        className="h-full w-full border-0"
        src="/c4/index.html"
        title="Modelo C4 de Conecta"
      />
      <Link
        to="/"
        className="fixed bottom-4 right-4 z-[60] rounded-xl bg-espresso px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-espresso/90"
      >
        Volver a Conecta
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#3d2b1f",
              color: "#f5e6d0",
              borderRadius: "12px",
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<RegistroAprendiz />} />
          <Route
            path="/portal"
            element={
              <RutaAprendiz>
                <PortalAprendiz />
              </RutaAprendiz>
            }
          />
          <Route
            path="/c4"
            element={
              <RutaProtegida>
                <PaginaC4 />
              </RutaProtegida>
            }
          />

          <Route
            element={
              <RutaProtegida>
                <AppShell />
              </RutaProtegida>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="aprendices" element={<Aprendices />} />
            <Route path="aprendices/nuevo" element={<NuevoAprendiz />} />
            <Route path="atenciones/:id" element={<FichaAtencion />} />
            <Route path="indicadores" element={<Indicadores />} />
            <Route
              path="agenda"
              element={
                <RutaProfesional>
                  <AgendaProfesional />
                </RutaProfesional>
              }
            />
            <Route
              path="agenda/historial/:idSolicitud"
              element={
                <RutaProfesional>
                  <HistorialPacientePage />
                </RutaProfesional>
              }
            />
            <Route
              path="usuarios"
              element={
                <RutaAdmin>
                  <Usuarios />
                </RutaAdmin>
              }
            />
            <Route
              path="auditoria"
              element={
                <RutaAdmin>
                  <Auditoria />
                </RutaAdmin>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
