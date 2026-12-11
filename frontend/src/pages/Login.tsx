import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { login } from "../api/auth";
import Icon from "../components/ui/Icon";

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracota text-white">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 2.8 21 8v8l-9 5.2L3 16V8l9-5.2Z" />
          <path d="m8 7 8 10M16.8 8.3 7 14.8M12 2.8 7 14.8l5 6.4 4-14.2" />
        </svg>
      </span>
      <span>
        <span className="block font-serif text-[18px] font-bold leading-none text-espresso">Conecta</span>
        <span className="mt-1 block text-[8px] uppercase tracking-[0.16em] text-[#927f75]">Dimensión Psicosocial</span>
      </span>
    </div>
  );
}

export default function Login() {
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError("");
    try {
      const sesion = await login(correo, password);
      iniciarSesion(sesion);
      navigate("/");
    } catch {
      setError("Correo o contraseña incorrectos. Verifique sus credenciales.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen bg-crema">
      <header className="relative z-10 flex h-[62px] items-center justify-between border-b border-arena/70 bg-[#fbf8f4] px-6 md:px-10">
        <Logo />
        <div className="flex items-center gap-4">
          <span className="hidden items-center gap-1.5 rounded-full border border-arena px-3 py-1.5 text-[9px] text-[#77645a] sm:inline-flex">
            <Icon name="lock" size={12} /> Entorno confidencial
          </span>
          <a href="mailto:soporte@sena.edu.co" className="text-[10px] font-semibold text-espresso hover:text-terracota">
            Centro de ayuda
          </a>
        </div>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-62px)] max-w-[1440px] grid-cols-1 md:grid-cols-[1.55fr_0.95fr]">
        <section className="relative flex min-h-[520px] flex-col justify-center overflow-hidden px-7 py-12 sm:px-12 md:min-h-[calc(100vh-62px)] md:px-[8%]">
          <div className="pointer-events-none absolute -top-[250px] left-[28%] h-[520px] w-[520px] rounded-full bg-[#f0e2d5]/75" />
          <div className="relative z-[1] max-w-[590px]">
            <p className="eyebrow mb-5 flex items-center gap-2 before:h-px before:w-5 before:bg-terracota">
              Acompañamiento que deja huella
            </p>
            <h1 className="font-serif text-[clamp(2.25rem,4vw,3rem)] font-bold leading-[0.99] tracking-[-0.045em] text-[#3d2824]">
              <span className="block">Cada historia merece</span>
              <span className="block">ser <em className="text-terracota">acompañada.</em></span>
            </h1>
            <p className="mt-5 max-w-[480px] text-[13px] leading-6 text-[#796960]">
              Un espacio seguro para consolidar, comprender y dar continuidad al bienestar psicosocial de nuestros aprendices.
            </p>

            <div className="mt-7 flex flex-wrap gap-x-8 gap-y-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eee0d4] text-terracota"><Icon name="shield" size={17} /></span>
                <span><strong className="block text-[10px] text-espresso">Información protegida</strong><small className="mt-0.5 block text-[9px] text-[#8d7a70]">Acceso por roles y trazabilidad institucional</small></span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eee0d4] text-terracota"><Icon name="clock" size={17} /></span>
                <span><strong className="block text-[10px] text-espresso">Seguimiento continuo</strong><small className="mt-0.5 block text-[9px] text-[#8d7a70]">Del primer contacto al cierre del proceso</small></span>
              </div>
            </div>
          </div>

          <div className="relative z-[1] mt-10 hidden h-[104px] max-w-[420px] items-center justify-center sm:flex">
            <div className="absolute h-[82px] w-[290px] rounded-[50%] border border-[#e7d4c4]" />
            <div className="absolute h-[65px] w-[330px] rotate-[-7deg] rounded-[50%] border border-[#e7d4c4]" />
            <div className="relative flex items-center gap-3 rounded-2xl border border-[#eee2d8] bg-[#fffdfa] px-4 py-3 shadow-[0_12px_30px_rgba(72,45,40,0.08)]">
              <span className="text-xl text-terracota">♡</span>
              <span><strong className="block font-serif text-[13px] text-espresso">Acompañar es escuchar</strong><small className="text-[9px] text-[#8d7a70]">con atención y propósito</small></span>
            </div>
            <div className="absolute bottom-1 right-[7%] flex items-center gap-2 rounded-xl bg-espresso px-3 py-2 text-[9px] font-semibold text-white shadow-lg">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-terracota">✓</span>
              Seguimiento al día
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
          <div className="w-full max-w-[420px] rounded-[22px] border border-[#e9ded4] bg-[#fffdfa] p-6 shadow-[0_18px_50px_rgba(72,45,40,0.08)] sm:p-8">
            <div className="mb-6 flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f6e8dd] text-terracota"><Icon name="lock" size={17} /></span>
              <div>
                <h2 className="font-serif text-[18px] font-bold text-espresso">Acceso institucional</h2>
                <p className="mt-1 text-[10px] text-[#89776e]">Ingresa con tus credenciales asignadas</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="correo" className="mb-1.5 block text-[9px] font-semibold text-espresso">Correo institucional</label>
                <div className="flex items-center gap-2 rounded-xl border border-[#e8ddd3] bg-white px-3">
                  <span className="text-[#a58f81]">✉</span>
                  <input
                    id="correo"
                    type="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    required
                    placeholder="nombre@institucion.edu.co"
                    className="h-10 w-full border-0 bg-transparent text-[10px] text-espresso outline-none placeholder:text-[#b5a69c]"
                  />
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="password" className="text-[9px] font-semibold text-espresso">Contraseña</label>
                  <span className="text-[8px] text-[#a58f81]">Acceso seguro</span>
                </div>
                <div className="relative flex items-center gap-2 rounded-xl border border-[#e8ddd3] bg-white px-3">
                  <Icon name="lock" size={14} className="text-[#a58f81]" />
                  <input
                    id="password"
                    type={mostrarPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••••"
                    className="h-10 w-full border-0 bg-transparent pr-7 text-[10px] text-espresso outline-none placeholder:text-[#b5a69c]"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarPassword((visible) => !visible)}
                    aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    className="absolute right-3 flex items-center text-[#89776e] hover:text-terracota"
                  >
                    <Icon name={mostrarPassword ? "eyeOff" : "eye"} size={16} />
                  </button>
                </div>
              </div>

              {error && <div role="alert" className="rounded-xl border border-alerta/20 bg-alerta-suave px-3 py-2.5 text-[10px] text-alerta">{error}</div>}

              <button
                type="submit"
                disabled={cargando}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-terracota py-3 text-[10px] font-bold text-white shadow-[0_5px_12px_rgba(194,75,37,0.2)] transition hover:bg-oxido disabled:cursor-not-allowed disabled:opacity-60"
              >
                {cargando ? "Verificando acceso…" : <>Ingresar de forma segura <Icon name="arrow" size={14} /></>}
              </button>
            </form>

            <p className="mt-4 text-center text-[9px] text-[#89776e]">
              ¿Eres aprendiz y aún no tienes cuenta?{" "}
              <Link to="/registro" className="font-semibold text-terracota hover:underline">Crear cuenta</Link>
            </p>

            <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-[#f6eee6] px-3 py-2 text-center text-[8px] text-[#8b786d]">
              <Icon name="shield" size={12} />
              Cada acceso y acción queda registrado para proteger la confidencialidad.
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
