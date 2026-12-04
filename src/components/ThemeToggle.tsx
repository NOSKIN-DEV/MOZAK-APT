"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "./icons";

const STORAGE_KEY = "mozak-theme";

function applyTheme(isDark: boolean) {
  document.documentElement.classList.toggle("dark", isDark);
  try {
    localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light");
  } catch {
    // Sin almacenamiento (modo privado o WebView restringido): el tema se aplica igual, solo no se recuerda.
  }
}

interface ThemeToggleProps {
  /**
   * "button": botón redondo con borde (barra superior en pantallas grandes y paneles).
   * "nav": ícono solo, como los demás de la barra inferior del teléfono.
   */
  variant?: "button" | "nav";
}

/**
 * Alterna el tema claro/oscuro. Lee el estado inicial desde la clase que ya
 * aplicó el script de layout.tsx, para no desincronizarse de lo que se ve.
 * Los íconos son de contorno: luna para pasar a oscuro, sol para pasar a claro.
 */
export function ThemeToggle({ variant = "button" }: ThemeToggleProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !isDark;
    setIsDark(next);
    applyTheme(next);
  };

  const label = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
  const icon = isDark ? <SunIcon size={variant === "nav" ? 26 : 20} /> : <MoonIcon size={variant === "nav" ? 26 : 20} />;

  if (variant === "nav") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={label}
        className="flex h-12 w-16 items-center justify-center rounded-xl text-gray-700 active:bg-gray-100 dark:text-gray-200 dark:active:bg-gray-800"
      >
        {icon}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
    >
      {icon}
    </button>
  );
}
