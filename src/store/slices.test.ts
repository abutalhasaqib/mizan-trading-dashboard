import { makeStore, selectAvailableShares, selectBuyingPower } from ".";
import { SEED_PORTFOLIO, fillApplied, orderCancelled, orderFilled, orderPlaced, orderRestored, type Order } from "./slices";

const limitBuy: Order = {
  id: "ORD-1",
  symbol: "QNBK",
  side: "buy",
  type: "limit",
  qty: 1000,
  limitPrice: 17,
  status: "open",
  createdAt: 1,
};

test("an open buy order reserves cash until it is cancelled", () => {
  const store = makeStore();
  store.dispatch(orderPlaced(limitBuy));
  expect(selectBuyingPower(store.getState())).toBe(SEED_PORTFOLIO.cash - 17_000);
  store.dispatch(orderCancelled("ORD-1"));
  expect(selectBuyingPower(store.getState())).toBe(SEED_PORTFOLIO.cash);
});

test("a cancelled order can be restored, a filled one cannot be cancelled", () => {
  const store = makeStore();
  store.dispatch(orderPlaced(limitBuy));
  store.dispatch(orderCancelled("ORD-1"));
  store.dispatch(orderRestored("ORD-1"));
  expect(store.getState().orders[0].status).toBe("open");
  store.dispatch(orderFilled({ id: "ORD-1", price: 17, ts: 2 }));
  store.dispatch(orderCancelled("ORD-1"));
  expect(store.getState().orders[0]).toMatchObject({ status: "filled", filledPrice: 17 });
});

test("a buy fill averages the cost and spends cash", () => {
  const store = makeStore();
  const before = store.getState().portfolio.positions.QNBK;
  store.dispatch(fillApplied({ symbol: "QNBK", side: "buy", qty: 1000, price: 18 }));
  const after = store.getState().portfolio;
  expect(after.positions.QNBK.qty).toBe(before.qty + 1000);
  expect(after.positions.QNBK.avgCost).toBeCloseTo((before.qty * before.avgCost + 18_000) / (before.qty + 1000));
  expect(after.cash).toBe(SEED_PORTFOLIO.cash - 18_000);
});

test("selling the whole position removes it and keeps the average cost on partial sales", () => {
  const store = makeStore();
  const { qty, avgCost } = store.getState().portfolio.positions.QFLS;
  store.dispatch(fillApplied({ symbol: "QFLS", side: "sell", qty: 100, price: 15 }));
  expect(store.getState().portfolio.positions.QFLS).toEqual({ qty: qty - 100, avgCost });
  store.dispatch(fillApplied({ symbol: "QFLS", side: "sell", qty: qty - 100, price: 15 }));
  expect(store.getState().portfolio.positions.QFLS).toBeUndefined();
});

test("shares in open sell orders are not available to sell again", () => {
  const store = makeStore();
  store.dispatch(orderPlaced({ ...limitBuy, id: "ORD-2", side: "sell", qty: 2000, limitPrice: 18 }));
  expect(selectAvailableShares(store.getState(), "QNBK")).toBe(SEED_PORTFOLIO.positions.QNBK.qty - 2000);
});
