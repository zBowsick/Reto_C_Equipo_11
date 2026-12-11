import { useAuth } from "../../context/AuthContext";
import Icon from "../ui/Icon";

interface TopbarProps {
  titulo: string;
}

export default function Topbar({ titulo }: TopbarProps) {
  const { sesion } = useAuth();
  const hoy = new Date().toLocaleDateString("es-CO", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const initials = `${sesion?.nombres?.[0] ?? ""}${sesion?.apellidos?.[0] ?? ""}` || "U";

  return (
    <header className="sticky top-0 z-30 flex min-h-[62px] items-center justify-between border-b border-arena/70 bg-[#fffdfa]/95 px-5 backdrop-blur md:px-8">
      <div>
        <h1 className="font-serif text-[15px] font-bold text-espresso">{titulo}</h1>
        <p className="mt-0.5 text-[9px] capitalize text-[#927f75]">{hoy}</p>
      </div>
      <div className="flex items-center gap-2.5">
        <span className="hidden items-center gap-1.5 rounded-full border border-arena px-3 py-1.5 text-[9px] text-[#77645a] sm:inline-flex">
          <Icon name="lock" size={12} />
          Entorno confidencial
        </span>
        <button
          type="button"
          className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-arena bg-white text-espresso"
          aria-label="Notificaciones"
        >
          <Icon name="bell" size={15} />
          <span className="absolute right-[5px] top-[5px] h-1.5 w-1.5 rounded-full bg-terracota" />
        </button>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-terracota text-[9px] font-bold text-white">
          {initials}
        </span>
      </div>
    </header>
  );
}
