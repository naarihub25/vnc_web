import { cartPricing, effectivePrice } from "./productPricing";
import type { CartItem } from "../hooks/useCart";

type Totals = { subtotal: number; cgst: number; sgst: number; total: number };

// All amounts are in minor currency units. Round each line's taxes separately.
export function calculateCartTotals(items: CartItem[]): Record<string, Totals> {
  const totals: Record<string, Totals> = {};
  for (const item of items) {
    const subtotal = Math.round(effectivePrice(cartPricing(item), item.wholesale)! * 100) * item.quantity;
    const cgst = Math.round(subtotal * Math.round((item.cgst ?? 0) * 100) / 10000);
    const sgst = Math.round(subtotal * Math.round((item.sgst ?? 0) * 100) / 10000);
    const current = totals[item.currency] ??= { subtotal: 0, cgst: 0, sgst: 0, total: 0 };
    current.subtotal += subtotal;
    current.cgst += cgst;
    current.sgst += sgst;
    current.total += subtotal + cgst + sgst;
  }
  return totals;
}
