import { limitCrossed, orderRequestSchema, validateTicket, type TicketInput } from "./orderRules";

const base: TicketInput = {
  side: "buy",
  type: "market",
  qty: "100",
  limitPrice: "",
  marketPrice: 17.4,
  prevClose: 17.42,
  buyingPower: 10_000,
  availableShares: 500,
};

test("accepts a valid market order and computes its cost", () => {
  const result = validateTicket(base);
  expect(result.valid).toBe(true);
  expect(result.total).toBeCloseTo(1740);
});

test.each([
  [{ qty: "" }, "qty", "qtyRequired"],
  [{ qty: "0" }, "qty", "qtyRequired"],
  [{ qty: "10.5" }, "qty", "qtyWhole"],
  [{ qty: "2000000" }, "qty", "qtyTooLarge"],
  [{ qty: "1000" }, "qty", "insufficientFunds"],
  [{ side: "sell" as const, qty: "501" }, "qty", "insufficientShares"],
  [{ type: "limit" as const }, "limitPrice", "priceRequired"],
  [{ type: "limit" as const, limitPrice: "17.405" }, "limitPrice", "priceTick"],
  [{ type: "limit" as const, limitPrice: "25.00" }, "limitPrice", "priceBand"],
])("rejects %j", (patch, field, code) => {
  const result = validateTicket({ ...base, ...patch });
  expect(result.valid).toBe(false);
  expect(result.errors[field as "qty" | "limitPrice"]).toBe(code);
});

test("uses the limit price, not the market price, to cost a limit order", () => {
  const result = validateTicket({ ...base, type: "limit", limitPrice: "17.00" });
  expect(result.valid).toBe(true);
  expect(result.total).toBe(1700);
});

test("a limit order fills only when the market trades through it", () => {
  expect(limitCrossed("buy", 17.0, 16.99, 17.01)).toBe(false);
  expect(limitCrossed("buy", 17.0, 16.98, 17.0)).toBe(true);
  expect(limitCrossed("sell", 17.5, 17.49, 17.51)).toBe(false);
  expect(limitCrossed("sell", 17.5, 17.5, 17.52)).toBe(true);
});

test("the server schema rejects unknown symbols and limit orders without a price", () => {
  expect(orderRequestSchema.safeParse({ symbol: "FAKE", side: "buy", type: "market", qty: 1 }).success).toBe(false);
  expect(orderRequestSchema.safeParse({ symbol: "QNBK", side: "buy", type: "limit", qty: 1 }).success).toBe(false);
  expect(orderRequestSchema.safeParse({ symbol: "QNBK", side: "buy", type: "market", qty: 1.5 }).success).toBe(false);
  expect(orderRequestSchema.safeParse({ symbol: "QNBK", side: "sell", type: "limit", qty: 10, limitPrice: 17.5 }).success).toBe(true);
});
