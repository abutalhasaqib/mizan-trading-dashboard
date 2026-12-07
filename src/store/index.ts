import { configureStore, createSelector } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { reducers, type PersistedState } from "./slices";

export const STORAGE_KEY = "mizan:v1";

export function makeStore() {
  return configureStore({ reducer: reducers });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export function loadPersisted(): Partial<PersistedState> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? (parsed as Partial<PersistedState>) : {};
  } catch {
    return {};
  }
}

export function savePersisted(state: RootState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked (private mode); the app works without it.
  }
}

// ---------- selectors ----------

export const selectOpenOrders = createSelector(
  (s: RootState) => s.orders,
  (orders) => orders.filter((o) => o.status === "open"),
);

/** Cash committed to open buy orders is not available to spend twice. */
export const selectReservedCash = createSelector(selectOpenOrders, (orders) =>
  orders.reduce((sum, o) => (o.side === "buy" ? sum + o.qty * (o.limitPrice ?? 0) : sum), 0),
);

export const selectBuyingPower = createSelector(
  (s: RootState) => s.portfolio.cash,
  selectReservedCash,
  (cash, reserved) => Math.max(0, cash - reserved),
);

/** Shares free to sell: the position minus shares already in open sell orders. */
export function selectAvailableShares(state: RootState, symbol: string): number {
  const held = state.portfolio.positions[symbol]?.qty ?? 0;
  const committed = selectOpenOrders(state).reduce(
    (sum, o) => (o.symbol === symbol && o.side === "sell" ? sum + o.qty : sum),
    0,
  );
  return Math.max(0, held - committed);
}
