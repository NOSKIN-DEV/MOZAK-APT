# Logo de MOZAK: «MZK.»

Opción elegida el 04-12-2026: **C · Grafito y coral**. Letras «MZK» blancas y un punto coral, que evoca un punto en el mapa, sobre fondo grafito.

| Color | Uso |
|---|---|
| `#18181B` | Fondo (grafito) |
| `#FFFFFF` | Letras |
| `#F97316` | Punto (coral, el mismo naranjo del pin seleccionado en el mapa) |

Las letras están dibujadas como figuras SVG, sin depender de una fuente instalada. Por eso el logo se ve igual en todas partes.

## Archivos

| Archivo | Para qué |
|---|---|
| `mzk-icon.svg` | Ícono completo (cuadrado redondeado). Es el mismo dibujo de `src/app/icon.svg` (pestaña del navegador) y de `src/components/Logo.tsx` (app). |
| `mzk-icon-1024.png` | El ícono completo en PNG, para presentaciones o tiendas. |
| `mzk-foreground.svg` / `mzk-foreground-1024.png` | Solo las letras y el punto, con fondo transparente y centrados en la zona segura. Es la capa delantera del ícono adaptable de Android. |

## Cambiar el ícono del APK (Android Studio)

Se hace una vez, en la carpeta del proyecto Android (`C:\dev\mozak-apt-android`):

1. En el panel del proyecto (vista **Android**), clic derecho sobre **app** → **New → Image Asset**. En español: *Nuevo → Recurso de imagen*.
2. **Icon type:** *Launcher Icons (Adaptive and Legacy)*. **Name:** `ic_launcher` (como viene).
3. Pestaña **Foreground Layer**:
   - **Asset type:** *Image*.
   - **Path:** este archivo, `mzk-foreground-1024.png`.
   - **Trim:** *No*.
   - **Resize:** 100 %.
4. Pestaña **Background Layer**:
   - **Asset type:** *Color*.
   - Color `18181B`.
5. **Next → Finish**. Reemplaza los íconos que trae Capacitor.
6. Vuelve a ejecutar la app (**▶ Run 'app'**) o a generar el APK (**Build → Generate APK(s)**).

En la vista previa de Android Studio, el texto debe quedar completo dentro del círculo y del cuadrado redondeado.
