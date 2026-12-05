---
title: "EGM Spec: Mis Metas v2 — Presupuesto y Metas de Ahorro (Android APK)"
date: 2026-12-05
methodology: Elephant-Goldfish Model (EGM)
status: approved-v2
---

# EGM Spec: Mis Metas v2 — Presupuesto y Metas de Ahorro

## 1. Contexto y Objetivo
Aplicación Android nativa empaquetada como **APK** mediante **Capacitor** (`com.alg0x.mismetas`), **100% local-first y offline**, que unifica **Presupuesto Mensual/Quincenal por Sobres** y **Metas de Ahorro** en **RD$ (DOP)** y **US$ (USD)**.

- **Regla de oro de usabilidad:** Registrar un gasto, ingreso o abono toma **menos de 4 segundos** usando un teclado numérico propio (`000`) sin saltos del teclado del sistema.
- **Anti-sobreingeniería:** Sin cuentas bancarias múltiples, sin APIs externas de divisas y sin servidores en Fase 1.

## 2. Arquitectura y Modelo Contable (`v2`)

```mermaid
flowchart TD
    Nav["BottomNav: Presupuesto | (+) QuickEntry | Metas"] --> Store["useSavingsStore (AppStateV2)"]
    Store --> CalcGoals["Dominio Metas (calculations.ts)"]
    Store --> CalcBudget["Dominio Presupuesto (budgetCalculations.ts)"]
    Store --> Repo["LocalStorageRepository (v1 -> v2 auto-migrator)"]
    Store --> Export["exportTextFile (@capacitor/filesystem + @capacitor/share)"]
```

### Entidades Principales (`src/types/savings.ts` y `src/types/budget.ts`)
- **Metas:** `SavingsGoal` y `SavingsTransaction` (con campo opcional `budgetPeriodMonth?: 'YYYY-MM'`).
- **Presupuesto:** `ExpenseCategory`, `BudgetPeriod` (`limits` por categoría y moneda), `IncomeSource` (`isFixed?`) y `ExpenseEntry` (`isFixed?`).

### Invariantes Contables No Negociables
1. **Conexión atómica sin asientos duplicados:** Un abono a meta financiado por el presupuesto del mes es un único `SavingsTransaction` con `budgetPeriodMonth = 'YYYY-MM'`. Suma al saldo de la meta y resta del `Libre para gastar` del mes en la misma moneda (`totalIncome - totalExpenses - netAssignedToGoals`).
2. **Aislamiento de divisas:** `DOP` y `USD` operan en carriles separados; además, una meta con movimientos existentes bloquea el cambio de moneda.
3. **Migración segura `v1 -> v2`:** Al iniciar, `LocalStorageRepository` lee `mis_metas_ahorro_v2`; si no existe, migra automáticamente `mis_metas_ahorro_v1` sin borrar la llave `v1` (respaldo inmutable en el dispositivo) y soporta importación de respaldos `.json` tanto `version: 1` como `version: 2`.

## 3. Plan de Verificación
1. Suite `Vitest` sobre cálculos de metas, cálculos de presupuesto/sobres, clonado de mes y migración `v1 -> v2`.
2. Verificación estricta de tipos con `npm run typecheck`.
3. Compilación de producción + sincronización Capacitor (`npm run cap:sync`) y generación automática de `Mis-Metas.apk` en GitHub Actions / Releases.

## 4. Auditoría multi-agente y correcciones (v2.0.0)
Cuatro revisores independientes (QA, Arquitecto, UI/UX y Producto) auditaron la v2. Resumen de lo resuelto:

| Área | Hallazgo | Corrección |
| :--- | :--- | :--- |
| Distribución | APK firmado con llave efímera por build → no se podía actualizar sin borrar datos | Firma persistente (`pkcs12` en GitHub Secrets), `versionCode = run_number`, tag `latest` movido en cada release |
| Estado React | Retorno de `addTransaction`/`cloneMonthFrom` dependía de mutar variables dentro de `setState` (falsos errores y abonos duplicados) | `stateRef` + `commit()` puro; sin efecto de guardado en el montaje |
| Contabilidad | Retiros vinculados al presupuesto descuadraban "Libre", barra y signo del feed | `withdrawnFromGoals`; invariante `ingresos + de metas − gastos − a metas = libre`; retiro vuelve `+` |
| Fechas | `QuickEntryModal` forzaba el mes visible ignorando la fecha elegida | El período se deriva siempre de la fecha |
| Entrada de montos | Sin decimales en RD$, `000` corrompía escala, formatos `1.500,50` mal leídos | Teclado con `.` siempre, parser por separador final, tope `999,999,999.99` |
| Persistencia | Poda silenciosa de registros, snapshot sobrescrito, sin rescate desde v1 | Snapshots rotativos, fallback a v1, aviso al usuario, `saveAll` sin excepciones |
| Integridad | Importación aceptaba saldos negativos, fechas inválidas y estados incoherentes | Validación de invariantes y reconciliación de estado |
| Flujo | Sin editar ingresos/gastos; "Clonar" desaparecía con 1 gasto suelto; borrar abono dejaba meta en negativo | Edición in-place, clonado idempotente, borrado protegido, aviso + "Archivar en su lugar" |
| Android | Botón Atrás cerraba la app; Share cancelado = falso error; picker `.json` bloqueado; backup en nube | `@capacitor/app`, resultado `exported/canceled`, `accept` amplio, `allowBackup=false` |
| Seguridad datos | Inyección de fórmulas en CSV | `sanitizeCsvText` |
| UI | Desbordes a 360 px, safe-area, falsas alertas en sobres sin tope, blancos táctiles de 28 px | Ajustes de layout, barra neutra "sin tope", controles de 36 px |

Cobertura: 33 pruebas Vitest (cálculo, presupuesto, teclado, parser, migración y recuperación de datos).
