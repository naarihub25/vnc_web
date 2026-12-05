import Box from "@mui/material/Box";
import { productPriceDisplay, type ProductPricing } from "@/lib/productPricing";
export function ProductPrice({ product, wholesale = false }: { product: ProductPricing; wholesale?: boolean }) {
  const display = productPriceDisplay(product, wholesale);
  return <Box component="span" sx={{ display: "inline-flex", alignItems: "baseline", flexWrap: "wrap", gap: 1 }}>
    {display.originalPrice ? <Box component="del" sx={{ color: "text.secondary", fontSize: "0.8em", fontWeight: 400 }}>{display.originalPrice}</Box> : null}
    <span>{display.price}</span>
    {display.discount ? <Box component="span" sx={{ color: "success.main", fontSize: "0.7em" }}>{display.discount}</Box> : null}
  </Box>;
}
