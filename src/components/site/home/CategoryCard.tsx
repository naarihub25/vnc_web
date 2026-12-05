import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { CategoryCardData } from "./types";
import { ink } from "./toyNestTokens";

export function CategoryCard({ category }: { category: CategoryCardData }) {
  return (
    <Box
      component="a"
      href={category.href ?? "#"}
      sx={{
        bgcolor: "common.white",
        border: 1,
        borderColor: "divider",
        borderRadius: 3,
        color: ink,
        display: "grid",
        gridTemplateRows: "auto 1fr",
        height: "100%",
        minWidth: 0,
        overflow: "hidden",
        p: { xs: 1, sm: 1.25 },
        textDecoration: "none",
        textAlign: "center",
        transition: "transform 160ms ease, box-shadow 160ms ease",
        "&:hover": {
          boxShadow: "0 12px 28px rgba(9, 26, 60, 0.1)",
          transform: "translateY(-2px)",
        },
      }}
    >
      <Box
        aria-hidden
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          aspectRatio: "1 / 1",
          borderRadius: 2,
          overflow: "hidden",
          position: "relative",
          bgcolor: category.imageUrl ? "common.white" : category.color,
          fontSize: 58,
          lineHeight: 1,
        }}
      >
        {category.imageUrl ? <Box component="img" src={category.imageUrl} alt="" sx={{ position: "absolute", inset: 0, display: "block", width: "100%", height: "100%", objectFit: "contain", objectPosition: "center" }} /> : category.icon}
      </Box>
      <Typography sx={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 40, mt: 1, px: 0.5, fontSize: { xs: 13, sm: 14 }, lineHeight: 1.4, fontWeight: 800, overflowWrap: "anywhere" }}>
        {category.title}
      </Typography>
    </Box>
  );
}
