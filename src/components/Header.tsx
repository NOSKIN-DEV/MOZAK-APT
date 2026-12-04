"use client";

import Link from "next/link";
import { UserIcon } from "./icons";
import { Logo } from "./Logo";
import { SearchBar } from "./SearchBar";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  /** Opcional: en el listado no se usa (ya filtra en vivo); en otras páginas permite volver al listado con esta búsqueda aplicada. */
  onSearchSubmit?: (value: string) => void;
}

/**
 * Barra superior (Etapa 17).
 *
 * - Teléfono y APK (menos de 768 px): solo logo, búsqueda e «Ingresar». Inicio,
 *   Mapa y el cambio de tema están en la barra inferior (BottomNav).
 * - Pantallas más anchas: además los enlaces Inicio y Mapa y el botón de tema,
 *   porque ahí no se muestra la barra inferior.
 *
 * «Ingresar» lleva a /ingresar, que redirige al panel si ya hay sesión.
 */
export function Header({ searchValue, onSearchChange, onSearchSubmit }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/90 backdrop-blur dark:border-gray-800 dark:bg-gray-900/90">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 md:gap-5 md:py-3">
        <Logo size={36} />

        <nav aria-label="Secciones" className="hidden shrink-0 gap-4 text-sm font-medium text-gray-600 dark:text-gray-300 md:flex">
          <Link href="/" className="hover:text-gray-900 dark:hover:text-gray-50">
            Inicio
          </Link>
          <Link href="/mapa" className="hover:text-gray-900 dark:hover:text-gray-50">
            Mapa
          </Link>
        </nav>

        <div className="min-w-0 flex-1 md:ml-auto md:max-w-sm">
          <SearchBar size="sm" value={searchValue} onChange={onSearchChange} onSubmit={onSearchSubmit} />
        </div>

        <Link
          href="/ingresar"
          aria-label="Ingresar"
          title="Ingresar"
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800 sm:px-3"
        >
          <UserIcon size={22} />
          <span className="hidden sm:inline">Ingresar</span>
        </Link>

        <div className="hidden md:block">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
