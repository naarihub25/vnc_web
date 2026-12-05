import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import type { CartItem } from "@/hooks/useCart";
import { calculateCartTotals } from "@/lib/cartTotals";

export function CartTotals({ items }: { items: CartItem[] }) {
  return <>{Object.entries(calculateCartTotals(items)).map(([currency, totals]) =>
    <Stack key={currency} spacing={1.5} sx={{ my: 2 }}>
      {([['Subtotal', totals.subtotal], ['CGST', totals.cgst], ['SGST', totals.sgst], ['Total', totals.total]] as const).map(([label, amount]) =>
        <Stack key={label} spacing={1.5}>
          {label === "Total" ? <Divider /> : null}
          <Stack direction="row" sx={{ justifyContent: "space-between" }}>
            <Typography sx={{ fontWeight: label === "Total" ? 800 : 400 }}>{label} ({currency})</Typography>
            <Typography sx={{ fontWeight: label === "Total" ? 800 : 400 }}>{new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount / 100)}</Typography>
          </Stack>
        </Stack>
      )}
    </Stack>
  )}</>;
}
