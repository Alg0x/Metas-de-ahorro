# Mis Metas — App Android (APK) de Metas de Ahorro

Aplicación móvil **100% local y offline** para Android (empaquetada con **Capacitor** sobre React + TypeScript + Tailwind CSS), diseñada en español para registrar metas de ahorro personales en **RD$ (DOP)** y **US$ (USD)** sin cuentas ni servidores externos.

## Descarga e instalación en Android (APK)
1. Descarga el archivo **`Mis-Metas.apk`** directo desde la última versión publicada en [**GitHub Releases**](https://github.com/Alg0x/Metas-de-ahorro/releases/latest).
2. Abre el `.apk` en tu teléfono Android y acepta la instalación de aplicaciones de origen desconocido si el sistema lo solicita.

## Funcionalidades principales
- **Crear y gestionar metas (`+ Nueva meta de ahorro`):** Nombre, monto objetivo, moneda (`RD$` / `US$`), fecha límite opcional, categoría, color de barra, especificaciones y plantillas rápidas.
- **Abonar y retirar en 2 toques:** Botones rápidos **`+ Abonar`** y **`- Retirar`**, montos sugeridos, nota opcional y bloqueo automático anti-sobregiro.
- **Progreso y ritmo sugerido:** Barra porcentual en tiempo real, monto ahorrado, monto faltante y cálculo automático del ahorro **diario, semanal, quincenal y mensual** cuando defines fecha límite.
- **Respaldo portable:** Exportación e importación validada en `.json` (`v1`) y exportación del historial de movimientos en `.csv`.
- **Interfaz compacta y modo oscuro/claro:** Adaptada para uso diario con una sola mano.

## Desarrollo local y compilación

```bash
npm install
npm test             # Pruebas unitarias (Vitest)
npm run typecheck    # Verificación estricta TypeScript
npm run build        # Compilación web en dist/
npm run cap:sync     # Compila dist/ y sincroniza con android/
```

El workflow [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml) ejecuta las pruebas, compila `android/` con Gradle y publica automáticamente **`Mis-Metas.apk`** en GitHub Releases al hacer push a `main`.

## Documentación técnica
Consulta la especificación de arquitectura, modelo de datos e invariantes contables en [`docs/specs/design-doc.md`](docs/specs/design-doc.md).

## Licencia
Este proyecto se distribuye bajo la licencia **GNU General Public License v3.0 (GPLv3)** — consulta [`LICENSE`](LICENSE) para ver los términos completos. Cualquier modificación o trabajo derivado que se distribuya debe mantenerse abierto bajo la misma licencia.
