export type ProductFields = { igst?: number; shortDescription?: string; sellingPrice?: number };
export function productFieldsForm(product: ProductFields = {}) {
  return { igst: String(product.igst ?? 0), shortDescription: product.shortDescription ?? "", sellingPrice: product.sellingPrice?.toString() ?? "" };
}
export function productFieldsPayload(form: { igst: string; shortDescription: string; sellingPrice: string }) {
  const decimal = (value: string, max: number) => value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= max && Math.abs(Number(value) * 100 - Math.round(Number(value) * 100)) < 0.0001;
  if (!decimal(form.igst, 100)) throw new Error("IGST must be between 0 and 100 with at most two decimal places.");
  if (form.shortDescription.trim().length > 500) throw new Error("Short description must be 500 characters or fewer.");
  if (form.sellingPrice.trim() !== "" && !decimal(form.sellingPrice, 1000000000)) throw new Error("Selling price must be between 0 and 1,000,000,000 with at most two decimal places.");
  return { igst: Number(form.igst), shortDescription: form.shortDescription.trim(), ...(form.sellingPrice.trim() === "" ? {} : { sellingPrice: Number(form.sellingPrice) }) };
}
