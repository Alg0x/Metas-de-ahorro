---
title: "EGM Spec: Mis Metas — Micro App PWA de Metas de Ahorro"
date: 2026-11-27
methodology: Elephant-Goldfish Model (EGM)
status: approved-mvp
---

# EGM Spec: Mis Metas — Micro App PWA de Metas de Ahorro

## 1. Contexto y Objetivo
Aplicación Android nativa empaquetada como **APK** mediante **Capacitor** (`com.alg0x.mismetas`), **100% local-first y offline**, orientada a registrar metas de ahorro personales en **RD$ (DOP)** y **US$ (USD)** con interfaz compacta y fricción mínima.

- **Regla de usabilidad principal:** Crear una meta o registrar un abono/retiro toma pocos toques y menos de 5 segundos.
- **Anti-sobreingeniería:** Sin cuentas de usuario, sin servidores requeridos en Fase 1 y sin depender del navegador para usarse en el teléfono.

## 2. Alcance: MVP (Fase 1) vs. Fase 2

### Fase 1 (Implementado)
- **Gestión de metas:** Botón **Crear nueva meta de ahorro** con nombre, monto objetivo, moneda (`DOP` por defecto o `USD`), fecha límite opcional, categoría, color y especificaciones/notas. Estados `active`, `completed` y `archived`.
- **Libro contable inmutable por movimientos:** Botones rápidos **`+ Abonar`** y **`- Retirar`** directamente en cada tarjeta y en el detalle. El saldo ahorrado **siempre** se calcula sumando abonos y restando retiros (nunca como campo mutable independiente).
- **Progreso visual y calculadora de ritmo:** Barra de progreso en porcentaje (`0–100%`), monto ahorrado, monto faltante y ritmo sugerido (`Diario`, `Semanal`, `Quincenal`, `Mensual`) cuando existe fecha límite.
- **Portabilidad total:** Exportación e importación de respaldo `.json` (esquema versionado `v1`) y exportación del historial completo en `.csv` con BOM UTF-8.
- **Empaquetado Android APK (Capacitor):** Proyecto nativo en `android/` con ícono adaptativo propio (`#0b1120` + anillo esmeralda), splash screen integrado y compilación automática de `Mis-Metas.apk` hacia GitHub Releases vía `.github/workflows/build-apk.yml`.

### Fase 2 (Opcional / Diferida)
- Implementación alternativa de `SavingsRepository` conectada a un backend propio (`FastAPI + SQLite` en Docker dentro del Home Lab) para sincronización automática entre dispositivos vía Tailscale/LAN.

## 3. Arquitectura y Modelo de Datos

```mermaid
flowchart TD
    UI["React UI (Dashboard / Detalle / Modales)"] --> Hook["useSavingsStore"]
    Hook --> Domain["Dominio Puro (calculations.ts / exportCsv.ts)"]
    Hook --> Repo["Interfaz SavingsRepository"]
    Repo --> Local["LocalStorageRepository (mis_metas_ahorro_v1)"]
    Repo -. "Fase 2" .-> Remote["ApiSqliteRepository (Docker Home Lab)"]
```

### Entidades (`src/types/savings.ts`)
- **`SavingsGoal`**: `id`, `name`, `targetAmount`, `currency ('DOP' | 'USD')`, `deadline?`, `category`, `color`, `notes?`, `status ('active' | 'completed' | 'archived')`, `createdAt`.
- **`SavingsTransaction`**: `id`, `goalId`, `type ('deposit' | 'withdrawal')`, `amount`, `note?`, `date`, `createdAt`.

### Invariantes Contables (`src/domain/calculations.ts`)
1. Todos los montos deben ser finitos y mayores que cero (`roundCurrency` a 2 decimales).
2. Un retiro no puede exceder el saldo actual calculado de la meta (`validateTransaction`).
3. Al variar movimientos o editar el monto objetivo, el estado entre `active` y `completed` se deriva automáticamente salvo si la meta está `archived`.
4. El dashboard agrupa totales estrictamente por moneda (`DOP` y `USD` nunca se suman entre sí) y excluye metas archivadas.

## 4. Seguridad, Privacidad y Restricciones
- **100% local:** Ningún dato financiero sale del navegador ni se envía a terceros.
- **Validación estricta en importación:** `parseAndValidateBackup` verifica `version === 1`, tipos de campo, ausencia de IDs duplicados y existencia de la meta referenciada por cada movimiento antes de sobrescribir los datos locales.
- **Nota técnica sobre instalación PWA en Android:** Los Service Workers requieren contexto seguro (`https://` o `localhost`). En red LAN HTTP (`http://<IP>:5173`) sirve para pruebas inmediatas y acceso directo; para instalación PWA standalone offline en Android se debe servir sobre HTTPS (Cloudflare Pages, GitHub Pages o túnel/reverse proxy HTTPS en Home Lab).

## 5. Plan de Verificación
1. Pruebas unitarias en `Vitest` sobre cálculos contables, ritmo de ahorro, exportación CSV y validación de respaldos.
2. Comprobación estricta de tipos con `tsc --noEmit` (`npm run typecheck`).
3. Compilación de producción con `npm run build` verificando generación de `dist/manifest.webmanifest`, `dist/sw.js` e íconos PNG.
