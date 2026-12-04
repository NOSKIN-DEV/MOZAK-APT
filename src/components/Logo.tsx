import Link from "next/link";

/**
 * Trazado de las letras «MZK» (Etapa 17, opción C «Grafito y coral»), en un
 * cuadrado de 512 × 512. Las letras están dibujadas como figuras, no con una
 * fuente: el logo se ve igual en la app, en la pestaña del navegador
 * (src/app/icon.svg) y en el ícono del teléfono (assets/brand/).
 */
export const LOGO_LETTERS_PATH =
  "M86.0 206.2 L112.6 206.2 L112.6 305.8 L86.0 305.8ZM177.6 206.2 L204.2 206.2 L204.2 305.8 L177.6 305.8ZM112.4 206.2 L158.3 291.9 L131.9 291.9 L86.0 206.2ZM204.2 206.2 L158.3 291.9 L131.9 291.9 L177.8 206.2ZM216.2 206.2 L297.2 206.2 L297.2 232.8 L216.2 232.8ZM216.2 279.2 L297.2 279.2 L297.2 305.8 L216.2 305.8ZM297.2 232.8 L249.5 279.2 L216.2 279.2 L263.9 232.8ZM309.1 206.2 L335.7 206.2 L335.7 305.8 L309.1 305.8ZM395.5 206.2 L335.7 287.6 L335.7 248.3 L366.6 206.2ZM361.7 232.5 L395.5 305.8 L369.9 305.8 L346.0 254.0Z";
export const LOGO_DOT = { cx: 414.7, cy: 294.5, r: 11.3 };
export const LOGO_BACKGROUND = "#18181B";
export const LOGO_ACCENT = "#F97316";

interface LogoMarkProps {
  /** Lado del cuadrado, en px. */
  size?: number;
  className?: string;
}

/** Ícono «MZK.»: letras blancas y punto coral sobre grafito. Decorativo: el nombre accesible lo da quien lo usa. */
export function LogoMark({ size = 36, className = "" }: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      <rect width="512" height="512" rx="113" fill={LOGO_BACKGROUND} />
      <path fill="#FFFFFF" d={LOGO_LETTERS_PATH} />
      <circle cx={LOGO_DOT.cx} cy={LOGO_DOT.cy} r={LOGO_DOT.r} fill={LOGO_ACCENT} />
    </svg>
  );
}

interface LogoProps {
  /** Lado del ícono en px. */
  size?: number;
  /** Muestra también el nombre «MOZAK» junto al ícono. */
  withName?: boolean;
  className?: string;
}

/** Logo de la app como enlace al inicio (barra superior, paneles, ingreso y mapa). */
export function Logo({ size = 36, withName = false, className = "" }: LogoProps) {
  return (
    <Link href="/" aria-label="MOZAK, ir al inicio" className={`inline-flex shrink-0 items-center gap-2 ${className}`}>
      <LogoMark size={size} />
      {withName && <span className="text-lg font-bold tracking-tight text-gray-900 dark:text-gray-50">MOZAK</span>}
    </Link>
  );
}
