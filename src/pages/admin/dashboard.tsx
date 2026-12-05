import { DashboardSummary } from "@/components/admin/DashboardSummary";
import AddIcon from "@mui/icons-material/Add";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { AdminLayout } from "@/components";
import { Seo } from "@/components/site/Seo";

export default function AdminDashboard() {
  return (
    <>
      <Seo title="Admin Dashboard" description="Manage VnU catalog and ecommerce operations." canonicalPath="/admin/dashboard" noIndex />
      <AdminLayout
        subtitle="Overview of catalog and ecommerce operations."
        title="Dashboard"
      >
        <DashboardSummary />

        <Paper sx={{ mt: 3, p: 3 }} variant="outlined">
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{
              alignItems: { xs: "stretch", sm: "center" },
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="h5">Catalog Setup</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Start by adding categories and then connect products to them.
              </Typography>
            </Box>
            <Button href="/admin/categories" startIcon={<AddIcon />} variant="contained">
              Manage Categories
            </Button>
          </Stack>
        </Paper>

        <Paper sx={{ mt: 3, p: 3 }} variant="outlined">
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{
              alignItems: { xs: "stretch", sm: "center" },
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="h5">User Access</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Admin and Sales Manager users can operate the admin panel. End
                users stay limited to website flows.
              </Typography>
            </Box>
            <Button href="/admin/users" startIcon={<PeopleAltOutlinedIcon />} variant="outlined">
              Manage Users
            </Button>
          </Stack>
        </Paper>
      </AdminLayout>
    </>
  );
}
