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
