export type EnquiryType = "order" | "product" | "complaint";
export type EnquiryStatus = "open" | "in_progress" | "resolved" | "closed";
export const enquiryTypes: EnquiryType[] = ["order", "product", "complaint"];
export const transitions: Record<EnquiryStatus, EnquiryStatus[]> = { open: ["in_progress", "closed"], in_progress: ["resolved", "closed"], resolved: ["closed", "in_progress"], closed: ["in_progress"] };
export type EnquiryFormData = { type: EnquiryType; name: string; email: string; phone: string; subject: string; message: string; order: string; product: string };
export type Enquiry = Omit<EnquiryFormData, "order" | "product"> & { _id: string; order: string | null; product: string | null; status: EnquiryStatus; adminResponse: string; statusHistory: { from: EnquiryStatus | null; to: EnquiryStatus; note: string; changedAt: string }[]; createdAt: string; updatedAt: string };
export type EnquiryList = { enquiries: Enquiry[]; total: number; page: number; limit: number; totalPages: number };
export type Identity = { role: string; email: string; name?: string; phone?: string };
export const emptyEnquiry = (): EnquiryFormData => ({ type: "complaint", name: "", email: "", phone: "", subject: "", message: "", order: "", product: "" });
export const label = (value: string) => value.replaceAll("_", " ");
export type EnquiryPayload = Omit<EnquiryFormData, "order" | "product"> & { order?: string | null; product?: string | null };
export function enquiryPayload(form: EnquiryFormData, admin = false): EnquiryPayload {
  const value = { type: form.type, name: form.name.trim(), email: form.email.trim().toLowerCase(), phone: form.phone.trim(), subject: form.subject.trim(), message: form.message.trim(), order: form.order.trim(), product: form.product.trim() };
  if (!enquiryTypes.includes(value.type)) throw new Error("Choose an enquiry type.");
  if (!value.name || value.name.length > 100) throw new Error("Name must contain 1–100 characters.");
  if (value.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) throw new Error("Enter a valid email address.");
  if (value.phone && (value.phone.length > 30 || !/^[+\d\s().-]+$/.test(value.phone) || !/^\d{7,15}$/.test(value.phone.replace(/\D/g, "")))) throw new Error("Phone must contain 7–15 digits.");
  if (!value.subject || value.subject.length > 200) throw new Error("Subject must contain 1–200 characters.");
  if (!value.message || value.message.length > 5000) throw new Error("Message must contain 1–5000 characters.");
  for (const key of ["order", "product"] as const) {
    if (value.type === key && !value[key]) throw new Error(`An existing ${key} ID is required.`);
    if ((admin || value.type === key) && value[key] && !/^[a-f\d]{24}$/i.test(value[key])) throw new Error(`Enter a valid ${key} ID.`);
  }
  const { order, product, ...content } = value;
  return admin ? { ...content, order: order || null, product: product || null } : { ...content, ...(value.type === "order" ? { order } : {}), ...(value.type === "product" ? { product } : {}) };
}
export function statusPayload(current: EnquiryStatus, status: EnquiryStatus, adminResponse: string, note: string) {
  if (status !== current && !transitions[current].includes(status)) throw new Error("This status change is not allowed.");
  if (status === "resolved" && !adminResponse.trim()) throw new Error("A response is required to resolve this enquiry.");
  if (adminResponse.trim().length > 5000 || note.trim().length > 2000) throw new Error("Response or note is too long.");
  return { status, adminResponse: adminResponse.trim(), ...(status !== current ? { note: note.trim() } : {}) };
}
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function enquiryApi<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${base}/api${path}`, { ...init, headers, cache: "no-store" });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const details = Array.isArray(data?.details) ? data.details.filter((value: unknown) => typeof value === "string").join(" ") : "";
    throw new ApiError(response.status, [data?.error || (response.status === 429 ? "Too many submissions. Please wait before trying again." : `Request failed (${response.status}).`), details].filter(Boolean).join(" "));
  }
  if (data === null) throw new Error("The server returned an invalid response.");
  return data as T;
}
export function adminToken() {
  try { return localStorage.getItem("vnucAdminToken") || sessionStorage.getItem("vnucAdminToken") || ""; } catch { return ""; }
}
export function adminFetch(url: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = adminToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(url, { ...init, headers });
}
