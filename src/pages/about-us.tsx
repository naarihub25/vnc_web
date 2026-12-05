import Box from "@mui/material/Box";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { Seo } from "@/components/site/Seo";
import { ToyNestHeader, ToyNestFooter } from "@/components/site/home/ToyNestHome";

export default function AboutUsPage() {
  return <>
    <Seo title="About Us" description="Get to know VnU — Vibrant n Unique, a place to discover toys, gifts and everyday favourites." canonicalPath="/about-us" />
    <ToyNestHeader />
    <Container component="main" maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
      <Breadcrumbs sx={{ mb: 3 }}><Link href="/">Home</Link><Typography color="text.primary">About Us</Typography></Breadcrumbs>
      <Paper variant="outlined" sx={{ p: { xs: 3, md: 6 }, bgcolor: "primary.light", mb: 4 }}>
        <Stack spacing={2} sx={{ maxWidth: 760 }}>
          <Typography variant="overline" color="primary">VnU — Vibrant n Unique</Typography>
          <Typography component="h1" variant="h3">About Us</Typography>
          <Typography variant="h6" component="p">A little more joy in everyday life.</Typography>
          <Typography color="text.secondary">Welcome to VnU, a place to explore toys, gifts and everyday favourites. Whether you are choosing something for a child, celebrating a special occasion or browsing for a thoughtful gift, we want to help you find something that feels right.</Typography>
        </Stack>
      </Paper>
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 6 }}><Stack spacing={2}>
          <Typography component="h2" variant="h5">What we’re about</Typography>
          <Typography color="text.secondary">Our name, Vibrant n Unique, reflects our love for colour, creativity and individuality. We believe that playful moments and thoughtful gestures can make an ordinary day feel special.</Typography>
          <Typography color="text.secondary">Our aim is to make exploring and shopping straightforward, with products organised into easy-to-browse categories and options for both individual and bulk purchases.</Typography>
        </Stack></Grid>
        <Grid size={{ xs: 12, md: 6 }}><Stack spacing={2}>
          <Typography component="h2" variant="h5">Find something for your next occasion</Typography>
          <Typography color="text.secondary">Discover ideas for playtime, learning, birthdays and gifting. Explore our categories, see what’s trending, or browse our recommendations for a little inspiration.</Typography>
          <Typography color="text.secondary">Shopping for a business or a larger event? Our wholesale collection offers a place to explore products for bulk orders.</Typography>
        </Stack></Grid>
      </Grid>
      <Box sx={{ mt: 5 }}>
        <Typography component="h2" variant="h5" sx={{ mb: 2 }}>Explore VnU</Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button component={Link} href="/categories" variant="contained">Browse categories</Button>
          <Button component={Link} href="/wholesale" variant="outlined">Explore wholesale</Button>
        </Stack>
      </Box>
    </Container>
    <ToyNestFooter />
  </>;
}
