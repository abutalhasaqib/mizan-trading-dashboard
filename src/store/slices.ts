import { createAction, createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type Side = "buy" | "sell";
export type OrderType = "market" | "limit";
export type OrderStatus = "open" | "filled" | "cancelled";

export interface Order {
  id: string;
  symbol: string;
  side: Side;
  type: OrderType;
  qty: number;
  limitPrice?: number;
  status: OrderStatus;
  filledPrice?: number;
  createdAt: number;
  filledAt?: number;
}

export interface Position {
  qty: number;
  avgCost: number;
}

export interface Alert {
  id: string;
  symbol: string;
  op: "above" | "below";
  price: number;
  status: "active" | "triggered";
  createdAt: number;
  triggeredAt?: number;
}

export interface PersistedState {
  orders: Order[];
  portfolio: PortfolioState;
  watchlist: string[];
  alerts: Alert[];
  prefs: PrefsState;
}

/** Dispatched once after mount with whatever was saved in the browser. */
export const hydrate = createAction<Partial<PersistedState>>("app/hydrate");
export const resetDemo = createAction("app/resetDemo");

// ---------- orders ----------

const ordersSlice = createSlice({
  name: "orders",
  initialState: [] as Order[],
  reducers: {
    orderPlaced(state, action: PayloadAction<Order>) {
      state.unshift(action.payload);
    },
    orderFilled(state, action: PayloadAction<{ id: string; price: number; ts: number }>) {
      const order = state.find((o) => o.id === action.payload.id);
      if (order && order.status === "open") {
        order.status = "filled";
        order.filledPrice = action.payload.price;
        order.filledAt = action.payload.ts;
      }
    },
    orderCancelled(state, action: PayloadAction<string>) {
      const order = state.find((o) => o.id === action.payload);
      if (order && order.status === "open") order.status = "cancelled";
    },
    /** Undo for a cancellation. */
    orderRestored(state, action: PayloadAction<string>) {
      const order = state.find((o) => o.id === action.payload);
      if (order && order.status === "cancelled") order.status = "open";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrate, (state, action) => action.payload.orders ?? state)
      .addCase(resetDemo, () => []);
  },
});

// ---------- portfolio ----------

export interface PortfolioState {
  cash: number;
  positions: Record<string, Position>;
}

export const SEED_PORTFOLIO: PortfolioState = {
  cash: 184_250,
  positions: {
    QNBK: { qty: 6200, avgCost: 16.58 },
    IQCD: { qty: 4800, avgCost: 13.12 },
    QIBK: { qty: 2100, avgCost: 20.4 },
    ORDS: { qty: 3500, avgCost: 11.87 },
    QGTS: { qty: 12000, avgCost: 4.21 },
    MARK: { qty: 18000, avgCost: 2.46 },
    BRES: { qty: 9000, avgCost: 2.81 },
    QFLS: { qty: 1600, avgCost: 15.44 },
  },
};

export interface Fill {
  symbol: string;
  side: Side;
  qty: number;
  price: number;
}

const portfolioSlice = createSlice({
  name: "portfolio",
  initialState: SEED_PORTFOLIO,
  reducers: {
    fillApplied(state, action: PayloadAction<Fill>) {
      const { symbol, side, qty, price } = action.payload;
      const current = state.positions[symbol] ?? { qty: 0, avgCost: 0 };
      if (side === "buy") {
        const total = current.qty + qty;
        state.positions[symbol] = {
          qty: total,
          avgCost: (current.qty * current.avgCost + qty * price) / total,
        };
        state.cash -= qty * price;
      } else {
        const remaining = current.qty - qty;
        if (remaining <= 0) delete state.positions[symbol];
        else state.positions[symbol] = { qty: remaining, avgCost: current.avgCost };
        state.cash += qty * price;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrate, (state, action) => action.payload.portfolio ?? state)
      .addCase(resetDemo, () => SEED_PORTFOLIO);
  },
});

// ---------- watchlist ----------

const SEED_WATCHLIST = ["QNBK", "IQCD", "ORDS", "QGTS", "MARK", "BLDN"];

const watchlistSlice = createSlice({
  name: "watchlist",
  initialState: SEED_WATCHLIST,
  reducers: {
    watchToggled(state, action: PayloadAction<string>) {
      const i = state.indexOf(action.payload);
      if (i >= 0) state.splice(i, 1);
      else state.push(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrate, (state, action) => action.payload.watchlist ?? state)
      .addCase(resetDemo, () => SEED_WATCHLIST);
  },
});

// ---------- alerts ----------

const alertsSlice = createSlice({
  name: "alerts",
  initialState: [] as Alert[],
  reducers: {
    alertAdded(state, action: PayloadAction<Alert>) {
      state.unshift(action.payload);
    },
    alertRemoved(state, action: PayloadAction<string>) {
      return state.filter((a) => a.id !== action.payload);
    },
    alertRestored(state, action: PayloadAction<Alert>) {
      state.unshift(action.payload);
    },
    alertTriggered(state, action: PayloadAction<{ id: string; ts: number }>) {
      const alert = state.find((a) => a.id === action.payload.id);
      if (alert && alert.status === "active") {
        alert.status = "triggered";
        alert.triggeredAt = action.payload.ts;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrate, (state, action) => action.payload.alerts ?? state)
      .addCase(resetDemo, () => []);
  },
});

// ---------- preferences ----------

export interface PrefsState {
  watchlistOpen: boolean;
}

const prefsSlice = createSlice({
  name: "prefs",
  initialState: { watchlistOpen: true } as PrefsState,
  reducers: {
    watchlistPanelToggled(state) {
      state.watchlistOpen = !state.watchlistOpen;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(hydrate, (state, action) => ({ ...state, ...action.payload.prefs }));
  },
});

export const { orderPlaced, orderFilled, orderCancelled, orderRestored } = ordersSlice.actions;
export const { fillApplied } = portfolioSlice.actions;
export const { watchToggled } = watchlistSlice.actions;
export const { alertAdded, alertRemoved, alertRestored, alertTriggered } = alertsSlice.actions;
export const { watchlistPanelToggled } = prefsSlice.actions;

export const reducers = {
  orders: ordersSlice.reducer,
  portfolio: portfolioSlice.reducer,
  watchlist: watchlistSlice.reducer,
  alerts: alertsSlice.reducer,
  prefs: prefsSlice.reducer,
};
