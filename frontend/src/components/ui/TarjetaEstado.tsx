interface Props {
  titulo: string;
  valor: number;
  color: string;   // clase Tailwind para el borde izquierdo
  icono?: string;
}

export default function TarjetaEstado({ titulo, valor, color, icono }: Props) {
  return (
    <div className={`bg-white rounded-xl p-5 shadow-sm border-l-4 ${color} flex items-center justify-between`}>
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">{titulo}</p>
        <p className="text-3xl font-bold text-espresso mt-1">{valor}</p>
      </div>
      {icono && <span className="text-3xl opacity-30">{icono}</span>}
    </div>
  );
}
