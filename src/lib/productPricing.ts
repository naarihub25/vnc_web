export type ProductPricing = { retailPrice?: number; sellingPrice?: number; wholesalePrice?: number; currency: string };
export function effectivePrice(product: ProductPricing, wholesale = false) {
  return wholesale ? product.wholesalePrice : (product.sellingPrice ?? product.retailPrice);
}
export function formatPrice(amount: number | undefined, currency: string) {
  if (typeof amount !== "number") return "Price unavailable";
  try { return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount); }
  catch { return `${currency} ${amount.toFixed(2)}`; }
}
export function productPriceDisplay(product: ProductPricing, wholesale = false) {
  const amount = effectivePrice(product, wholesale);
  const original = !wholesale && typeof amount === "number" && typeof product.retailPrice === "number" && product.retailPrice > amount ? product.retailPrice : undefined;
  return {
    price: formatPrice(amount, product.currency),
    originalPrice: original === undefined ? "" : formatPrice(original, product.currency),
    discount: original === undefined ? "" : `${Number(((original - amount!) / original * 100).toFixed(2))}% off`,
  };
}
export function cartPricing(item: { price: number; retailPrice?: number; sellingPrice?: number; currency: string }) {
  return { ...item, retailPrice: item.retailPrice ?? item.price, wholesalePrice: item.price };
}
