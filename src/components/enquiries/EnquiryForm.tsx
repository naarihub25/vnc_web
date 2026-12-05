import { useState, type FormEvent } from "react";
import { AppTextField } from "@/components";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import { enquiryPayload, enquiryTypes, type EnquiryFormData } from "@/lib/enquiries";
export function EnquiryForm({ initial, busy, admin = false, onSave, onCancel }: { initial: EnquiryFormData; busy: boolean; admin?: boolean; onSave: (payload: ReturnType<typeof enquiryPayload>) => Promise<void>; onCancel?: () => void }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const update = (key: keyof EnquiryFormData, value: string) => setForm(current => ({ ...current, [key]: value }));
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy) return;
    try { const payload = enquiryPayload(form, admin); setError(""); await onSave(payload); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save enquiry."); }
  }
  return <Stack component="form" onSubmit={submit} spacing={2}>
    {error ? <Alert severity="error">{error}</Alert> : null}
    <Grid container spacing={2}>
      <Grid size={12}><AppTextField select label="Enquiry type" value={form.type} disabled={busy} onChange={event => update("type", event.target.value)}>{enquiryTypes.map(type => <MenuItem key={type} value={type}>{type === "complaint" ? "General complaint" : `${type[0].toUpperCase()}${type.slice(1)} enquiry`}</MenuItem>)}</AppTextField></Grid>
      {([['name', 'Name', 100], ['email', 'Email', 254], ['phone', 'Phone (optional)', 30], ['subject', 'Subject', 200]] as const).map(([key, title, maxLength]) => <Grid key={key} size={{ xs: 12, sm: key === "subject" ? 12 : 6 }}><AppTextField label={title} value={form[key]} required={key !== "phone"} type={key === "email" ? "email" : key === "phone" ? "tel" : "text"} disabled={busy} slotProps={{ htmlInput: { maxLength } }} onChange={event => update(key, event.target.value)} /></Grid>)}
      {(["order", "product"] as const).filter(key => admin || form.type === key).map(key => <Grid key={key} size={{ xs: 12, sm: 6 }}><AppTextField label={`${key === "order" ? "Order" : "Product"} ID${form.type === key ? "" : " (optional)"}`} value={form[key]} required={form.type === key} disabled={busy} slotProps={{ htmlInput: { maxLength: 24 } }} onChange={event => update(key, event.target.value)} helperText={key === "order" ? "Use the order ID from your order confirmation." : "Use the product ID from the product page."} /></Grid>)}
      <Grid size={12}><AppTextField label="Message / Reason for enquiry" value={form.message} required multiline minRows={5} disabled={busy} slotProps={{ htmlInput: { maxLength: 5000 } }} helperText={`${form.message.length}/5000 characters`} onChange={event => update("message", event.target.value)} /></Grid>
    </Grid>
    <Stack direction="row" spacing={2}><Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving..." : admin ? "Save changes" : "Submit enquiry"}</Button>{onCancel ? <Button disabled={busy} onClick={onCancel}>Cancel</Button> : null}</Stack>
  </Stack>;
}
