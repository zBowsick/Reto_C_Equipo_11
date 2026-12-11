import React, { createContext, useContext, useState, useCallback } from "react";
import type { SesionUsuario } from "../types";

interface AuthContextValue {
  sesion: SesionUsuario | null;
  iniciarSesion: (s: SesionUsuario) => void;
  cerrarSesion: () => void;
  esAdmin: boolean;
  esCoordinador: boolean;
  esProfesional: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sesion, setSesion] = useState<SesionUsuario | null>(() => {
    const guardada = localStorage.getItem("conecta_sesion");
    return guardada ? JSON.parse(guardada) : null;
  });

  const iniciarSesion = useCallback((s: SesionUsuario) => {
    localStorage.setItem("conecta_token", s.access_token);
    localStorage.setItem("conecta_sesion", JSON.stringify(s));
    setSesion(s);
  }, []);

  const cerrarSesion = useCallback(() => {
    localStorage.removeItem("conecta_token");
    localStorage.removeItem("conecta_sesion");
    setSesion(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        sesion,
        iniciarSesion,
        cerrarSesion,
        esAdmin: sesion?.rol === "ADMINISTRADOR",
        esCoordinador: sesion?.rol === "COORDINADOR",
        esProfesional: sesion?.rol === "PROFESIONAL_PSICOSOCIAL",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
