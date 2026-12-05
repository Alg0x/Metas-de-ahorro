# Mis Metas v2 — App Android (APK) de Presupuesto y Metas de Ahorro

Aplicación móvil **100% local y offline** para Android (empaquetada con **Capacitor** sobre React + TypeScript + Tailwind CSS), diseñada en español para gestionar tu **presupuesto mensual/quincenal** y tus **metas de ahorro** en **RD$ (DOP)** y **US$ (USD)** sin cuentas ni servidores externos.

## Descarga e instalación en Android (APK)
1. Descarga el archivo **`Mis-Metas.apk`** directo desde la última versión publicada en [**GitHub Releases**](https://github.com/Alg0x/Metas-de-ahorro/releases/latest).
2. Abre el `.apk` en tu teléfono Android y acepta la instalación o actualización. *(Si ya tenías la versión `v1` instalada, tus metas se migran automáticamente a `v2` sin perder datos).*

## Funcionalidades principales (`v2`)
- **Módulo de Presupuesto Mensual / Quincenal:**
  - Cálculo en vivo de **`Libre para gastar`** (`Ingresos − Gastos − Ahorro asignado a metas`) con barra tricolor segmentada y carriles independientes para `RD$` y `US$`.
  - **Sobres de gasto con topes mensuales:** Semáforo automático (verde `<80%`, ámbar `80–100%`, rojo `>100%`).
  - **Botón `Clonar` mes anterior:** Copia en 1 toque tus ingresos fijos, gastos fijos y topes mensuales al abrir un mes nuevo.
- **Captura rápida en <4 segundos (`Quick-Entry`):**
  - Barra inferior de 3 piezas (`Presupuesto | (+) | Metas`) con **teclado numérico propio integrado** (incluye tecla **`000`** para pesos dominicanos).
- **Metas de ahorro conectadas al flujo de caja:**
  - Crear/editar/archivar metas con barra porcentual, calculadora de ritmo (`Diario`, `Semanal`, `Quincenal`, `Mensual`) y abonos vinculados opcionalmente al presupuesto del mes.
- **Respaldo nativo Android:**
  - Exportación mediante el menú nativo de compartir/guardar de Android (`.json` completo `v2` retrocompatible con `v1`, CSV de Presupuesto y CSV de Metas).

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
Este proyecto se distribuye bajo la licencia **GNU General Public License v3.0 (GPLv3)** — consulta [`LICENSE`](LICENSE) para ver los términos completos.
