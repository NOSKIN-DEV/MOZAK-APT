"use client";

import { useId, useState, type ChangeEvent } from "react";
import { CloseIcon, PhotoIcon } from "@/components/icons";
import { messageOf, uploadImage } from "./api-client";
import { prepareImage } from "./prepare-image";
import { FieldError, labelClasses, secondaryButton } from "./ui";

interface ImageUploadFieldProps {
  label: string;
  /** Dirección guardada en el evento: una imagen subida (/api/images/…) o, en eventos antiguos, una dirección web. */
  value: string;
  onChange: (url: string) => void;
  /** Avisa al formulario mientras se sube, para no guardar el evento a medias. */
  onBusyChange?: (busy: boolean) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  /** Proporción de la vista previa: foto horizontal o afiche vertical. */
  shape?: "photo" | "poster";
}

/**
 * Campo para que el organizador suba una imagen desde su teléfono o su PC
 * (Etapa 17), en lugar de pegar una dirección web. La foto se achica en el
 * navegador, se sube a /api/creator/images y el campo guarda la dirección que
 * responde el servidor.
 */
export function ImageUploadField({
  label,
  value,
  onChange,
  onBusyChange,
  error,
  hint,
  disabled = false,
  shape = "photo",
}: ImageUploadFieldProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Se limpia para poder volver a elegir el mismo archivo si falla.
    event.target.value = "";
    if (!file) {
      return;
    }

    setUploadError(null);
    setUploading(true);
    onBusyChange?.(true);
    try {
      const prepared = await prepareImage(file);
      const uploaded = await uploadImage(prepared);
      onChange(uploaded.url);
    } catch (caught) {
      setUploadError(messageOf(caught));
    } finally {
      setUploading(false);
      onBusyChange?.(false);
    }
  };

  const previewBox = shape === "poster" ? "aspect-[3/4] w-32" : "aspect-video w-full max-w-xs";
  const locked = disabled || uploading;

  return (
    <div className="flex flex-col gap-2">
      <span className={labelClasses}>{label}</span>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div
          className={`${previewBox} flex items-center justify-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-gray-50 text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-500`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- vista previa de una imagen propia o externa, sin optimizar
            <img src={value} alt={`Vista previa: ${label}`} className="h-full w-full object-cover" />
          ) : (
            <PhotoIcon size={32} />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={inputId}
            className={`${secondaryButton} inline-flex cursor-pointer items-center gap-2 ${locked ? "pointer-events-none opacity-50" : ""}`}
            aria-disabled={locked}
          >
            <PhotoIcon size={18} />
            {uploading ? "Subiendo…" : value ? "Cambiar imagen" : "Subir imagen"}
          </label>
          <input
            id={inputId}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFile}
            disabled={locked}
          />
          {value && !uploading && (
            <button
              type="button"
              className={`${secondaryButton} inline-flex items-center gap-1`}
              onClick={() => {
                setUploadError(null);
                onChange("");
              }}
              disabled={disabled}
            >
              <CloseIcon size={16} />
              Quitar
            </button>
          )}
        </div>
      </div>

      {hint && !error && !uploadError && <p className="text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
      <FieldError message={uploadError ?? error} />
    </div>
  );
}
