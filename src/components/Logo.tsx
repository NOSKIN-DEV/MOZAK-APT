import Link from "next/link";

interface LogoProps {
  /** Alto del ícono en px (el ancho es el mismo: es cuadrado). */
  size?: number;
  /** Muestra también el nombre «MOZAK» junto al ícono. */
  withName?: boolean;
  className?: string;
}

/**
 * Logo de la app: «MZK» sobre un cuadrado de esquinas redondeadas (Etapa 17).
 * Es un enlace al inicio. La paleta final se elige entre las tres opciones del
 * lienzo de diseño; mientras tanto se usa la opción A (esmeralda).
 */
export function Logo({ size = 36, withName = false, className = "" }: LogoProps) {
  return (
    <Link href="/" aria-label="MOZAK, ir al inicio" className={`inline-flex shrink-0 items-center gap-2 ${className}`}>
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center rounded-[22%] bg-[#065F46] font-extrabold tracking-tight text-white"
        style={{ width: size, height: size, fontSize: Math.round(size * 0.32), letterSpacing: "-0.04em" }}
      >
        MZK
      </span>
      {withName && <span className="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-50">MOZAK</span>}
    </Link>
  );
}
