import { z } from "zod";
import { getSymbol, tickSize } from "./symbols";

export const MAX_ORDER_QTY = 1_000_000;

/** Shape accepted by POST /api/orders. Shared by the client and the server. */
export const orderRequestSchema = z
  .object({
    symbol: z.string().refine((s) => getSymbol(s) !== undefined, "unknownSymbol"),
    side: z.enum(["buy", "sell"]),
    type: z.enum(["market", "limit"]),
    qty: z.number().int().positive().max(MAX_ORDER_QTY),
    limitPrice: z.number().positive().optional(),
  })
  .refine((o) => o.type === "market" || o.limitPrice !== undefined, {
    path: ["limitPrice"],
    message: "limitRequired",
  });

export type OrderRequest = z.infer<typeof orderRequestSchema>;

export type TicketError =
  | "qtyRequired"
  | "qtyWhole"
  | "qtyTooLarge"
  | "priceRequired"
  | "priceTick"
  | "priceBand"
  | "insufficientFunds"
  | "insufficientShares";

export interface TicketInput {
  side: "buy" | "sell";
  type: "market" | "limit";
  qty: string;
  limitPrice: string;
  /** Price a market order is expected to trade at. */
  marketPrice: number;
  prevClose: number;
  buyingPower: number;
  availableShares: number;
}

export interface TicketResult {
  errors: { qty?: TicketError; limitPrice?: TicketError };
  qty: number;
  price: number;
  total: number;
  valid: boolean;
}

/** Validates the order ticket. Pure, so the rules are easy to test. */
export function validateTicket(input: TicketInput): TicketResult {
  const errors: TicketResult["errors"] = {};
  const qty = Number(input.qty);
  const limit = Number(input.limitPrice);
  const price = input.type === "limit" ? limit : input.marketPrice;

  if (input.qty.trim() === "" || !Number.isFinite(qty) || qty <= 0) errors.qty = "qtyRequired";
  else if (!Number.isInteger(qty)) errors.qty = "qtyWhole";
  else if (qty > MAX_ORDER_QTY) errors.qty = "qtyTooLarge";

  if (input.type === "limit") {
    if (input.limitPrice.trim() === "" || !Number.isFinite(limit) || limit <= 0) {
      errors.limitPrice = "priceRequired";
    } else {
      const tick = tickSize(limit);
      const steps = limit / tick;
      if (Math.abs(steps - Math.round(steps)) > 1e-6) errors.limitPrice = "priceTick";
      // Exchanges reject prices far from the previous close; mirror that with a 10% band.
      else if (limit > input.prevClose * 1.1 || limit < input.prevClose * 0.9) errors.limitPrice = "priceBand";
    }
  }

  const total = Number.isFinite(qty) && Number.isFinite(price) ? qty * price : 0;
  if (!errors.qty && !errors.limitPrice) {
    if (input.side === "buy" && total > input.buyingPower) errors.qty = "insufficientFunds";
    if (input.side === "sell" && qty > input.availableShares) errors.qty = "insufficientShares";
  }

  return {
    errors,
    qty: Number.isFinite(qty) ? qty : 0,
    price: Number.isFinite(price) ? price : 0,
    total,
    valid: !errors.qty && !errors.limitPrice,
  };
}

/** A resting limit order fills when the market trades through its price. */
export function limitCrossed(side: "buy" | "sell", limitPrice: number, bid: number, ask: number): boolean {
  return side === "buy" ? ask <= limitPrice : bid >= limitPrice;
}
