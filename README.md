# Mis Metas — Micro App PWA de Metas de Ahorro

Aplicación web progresiva (**PWA**) **local-first**, en español, para registrar metas de ahorro personales en **RD$ (DOP)** y **US$ (USD)** directamente desde tu teléfono Android o computadora, sin servidores ni cuentas externas.

## Funcionalidades principales
- **Crear y gestionar metas (`+ Nueva meta de ahorro`):** Nombre, monto objetivo, moneda (`RD$` / `US$`), fecha límite opcional, categoría, color de barra, especificaciones y plantillas rápidas.
- **Abonar y retirar en 2 toques:** Botones rápidos **`+ Abonar`** y **`- Retirar`**, montos sugeridos, nota opcional y bloqueo automático anti-sobregiro.
- **Progreso y ritmo sugerido:** Barra porcentual en tiempo real, monto ahorrado, monto faltante y cálculo automático del ahorro **diario, semanal, quincenal y mensual** cuando defines fecha límite.
- **Respaldo portable:** Exportación e importación validada en `.json` (`v1`) y exportación del historial de movimientos en `.csv`.
- **Modo oscuro / claro y soporte offline:** Funciona sin conexión tras instalarse vía HTTPS.

## Desarrollo local

```bash
npm install
npm run dev          # Servidor local + acceso LAN en puerto 5173
npm test             # Pruebas unitarias (Vitest)
npm run typecheck    # Verificación estricta TypeScript
npm run build        # Build PWA estándar (base '/')
npm run build:pages  # Build PWA para GitHub Pages (base '/Metas-de-ahorro/')
```

## Instalación en Android (PWA standalone offline)
1. Abre **`https://alg0x.github.io/Metas-de-ahorro/`** en Chrome o Firefox en tu Android.
2. Abre el menú **(⋮)** y toca **Instalar aplicación** / **Agregar a pantalla principal**.

## Documentación técnica
Consulta la especificación de arquitectura y modelo de datos en [`docs/specs/design-doc.md`](docs/specs/design-doc.md).

## Licencia
Este proyecto se distribuye bajo la licencia **GNU General Public License v3.0 (GPLv3)** — consulta [`LICENSE`](LICENSE) para ver los términos completos. Cualquier modificación o trabajo derivado que se distribuya debe mantenerse abierto bajo la misma licencia.
