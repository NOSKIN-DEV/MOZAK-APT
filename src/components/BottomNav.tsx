"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, MapIcon } from "./icons";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Barra de navegación inferior (Etapa 17), al estilo de Instagram: solo íconos
 * de contorno, sin texto visible. Se muestra en el teléfono y en el APK (bajo
 * 768 px de ancho); en pantallas más anchas esos accesos están en la barra
 * superior (Header).
 *
 * La sección activa se marca con un trazo más grueso y el color de texto
 * principal (no con relleno, para mantener todos los íconos de contorno).
 * Su alto queda en la variable CSS --bottom-nav-h (globals.css), que el
 * cuerpo de la página usa como margen inferior para que nada quede tapado.
 */
const ITEMS = [
  { href: "/", label: "Inicio", Icon: HomeIcon, isActive: (path: string) => path === "/" || path.startsWith("/eventos") },
  { href: "/mapa", label: "Mapa", Icon: MapIcon, isActive: (path: string) => path.startsWith("/mapa") },
] as const;

export function BottomNav() {
  const pathname = usePathname() ?? "/";

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-gray-800 dark:bg-gray-900/95"
    >
      <ul className="mx-auto flex h-14 max-w-md items-center justify-around">
        {ITEMS.map(({ href, label, Icon, isActive }) => {
          const active = isActive(pathname);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-label={label}
                title={label}
                aria-current={active ? "page" : undefined}
                className={`flex h-12 w-16 items-center justify-center rounded-xl active:bg-gray-100 dark:active:bg-gray-800 ${
                  active ? "text-gray-950 dark:text-white" : "text-gray-500 dark:text-gray-400"
                }`}
              >
                <Icon size={26} strokeWidth={active ? 2.4 : 1.75} />
              </Link>
            </li>
          );
        })}
        <li>
          <ThemeToggle variant="nav" />
        </li>
      </ul>
    </nav>
  );
}
