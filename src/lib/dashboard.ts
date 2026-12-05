import { adminFetch } from "./enquiries";
export const dashboardRoles = ["admin", "retailUser", "wholesaleUser", "guestUser"] as const;
export type DashboardSummary = {
  categories: { total: number }; products: { total: number }; orders: { total: number };
  users: { total: number; roleCount: number; byRole: Record<typeof dashboardRoles[number], number>; other: number };
  generatedAt: string;
};
export function parseDashboardSummary(value: unknown): DashboardSummary {
  const data = value as DashboardSummary | null;
  const count = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
  if (!data || ![data.categories?.total, data.products?.total, data.orders?.total, data.users?.total, data.users?.roleCount, data.users?.other,
    ...dashboardRoles.map(role => data.users?.byRole?.[role])].every(count) || data.users.roleCount > dashboardRoles.length ||
    typeof data.generatedAt !== "string" || !Number.isFinite(Date.parse(data.generatedAt))) throw new Error("The dashboard returned an invalid summary. Please retry.");
  return data;
}
export async function fetchDashboardSummary(signal?: AbortSignal): Promise<DashboardSummary> {
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  // This endpoint is public; an optional existing admin token does not secure it.
  const response = await adminFetch(`${base}/api/admin/dashboard`, { signal, cache: "no-store" });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "Unable to load dashboard totals. Please try again.");
  return parseDashboardSummary(result);
}
