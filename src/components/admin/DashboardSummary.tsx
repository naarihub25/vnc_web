import { useEffect, useState } from "react";
import Link from "next/link";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { fetchDashboardSummary, type DashboardSummary as Summary } from "@/lib/dashboard";
export type DashboardState = { loading: boolean; data: Summary | null; error: string };
const number = new Intl.NumberFormat("en-IN");
export function DashboardSummaryView({ state, onRefresh }: { state: DashboardState; onRefresh: () => void }) {
  const { data, loading, error } = state;
  const visible = !loading && !error ? data : null;
  const stats = [
    { icon: <CategoryOutlinedIcon />, label: "Categories", href: "/admin/categories", value: visible ? number.format(visible.categories.total) : null },
    { icon: <Inventory2OutlinedIcon />, label: "Products", href: "/admin/products", value: visible ? number.format(visible.products.total) : null },
    { icon: <PeopleAltOutlinedIcon />, label: "Users", href: "/admin/users", value: visible ? `${number.format(visible.users.roleCount)} ${visible.users.roleCount === 1 ? "role" : "roles"}` : null },
    { icon: <ShoppingCartOutlinedIcon />, label: "Orders", href: "/admin/orders", value: visible ? number.format(visible.orders.total) : null },
  ];
  const breakdown = visible ? `Admins: ${number.format(visible.users.byRole.admin)}; Retail users: ${number.format(visible.users.byRole.retailUser)}; Wholesale users: ${number.format(visible.users.byRole.wholesaleUser)}; Guests: ${number.format(visible.users.byRole.guestUser)}; Other / legacy users: ${number.format(visible.users.other)}` : "";
  return <Stack spacing={2}>
    <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between" }}>
      <Typography variant="caption" color="text.secondary" aria-live="polite">{loading ? "Loading dashboard totals..." : visible ? `Last updated: ${new Date(visible.generatedAt).toLocaleString("en-IN")}` : "Dashboard totals unavailable"}</Typography>
      <Button startIcon={<RefreshIcon />} disabled={loading} onClick={onRefresh}>Refresh</Button>
    </Stack>
    {error ? <Alert severity="error" action={<Button color="inherit" onClick={onRefresh}>Retry</Button>}>{error}</Alert> : null}
    <Grid container spacing={2.5} aria-busy={loading}>
      {stats.map(stat => <Grid key={stat.label} size={{ xs: 12, md: 3 }}>
        <Tooltip title={stat.label === "Users" ? breakdown : ""} describeChild arrow>
          <Paper component={Link} href={stat.href} aria-label={`View ${stat.label.toLowerCase()}`} sx={{ p: 3, display: "block", height: "100%", color: "inherit", textDecoration: "none", "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 } }} variant="outlined">
            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <Box sx={{ alignItems: "center", bgcolor: "primary.light", borderRadius: 2, color: "primary.main", display: "flex", height: 48, justifyContent: "center", width: 48, flexShrink: 0 }}>{stat.icon}</Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography color="text.secondary">{stat.label}</Typography>
                {loading ? <Skeleton width={90} height={42} aria-label={`Loading ${stat.label.toLowerCase()}`} /> : stat.value !== null ? <Typography variant="h4" sx={{ overflowWrap: "anywhere" }}>{stat.value}</Typography> : <Typography color="text.secondary">Unavailable</Typography>}
                {stat.label === "Users" ? loading ? <Skeleton width={100} /> : visible ? <Typography variant="caption" color="text.secondary">{number.format(visible.users.total)} {visible.users.total === 1 ? "user" : "users"} total</Typography> : null : null}
              </Box>
            </Stack>
          </Paper>
        </Tooltip>
      </Grid>)}
    </Grid>
  </Stack>;
}
export function DashboardSummary() {
  const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState<DashboardState>({ loading: true, data: null, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setState({ loading: true, data: null, error: "" });
      try {
        const data = await fetchDashboardSummary(controller.signal);
        if (!controller.signal.aborted) setState({ loading: false, data, error: "" });
      } catch (cause) {
        if (!controller.signal.aborted) setState({ loading: false, data: null, error: cause instanceof Error ? cause.message : "Unable to load dashboard totals." });
      }
    }
    void load();
    return () => controller.abort();
  }, [refresh]);
  return <DashboardSummaryView state={state} onRefresh={() => setRefresh(value => value + 1)} />;
}
