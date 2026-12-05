import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { AdminLayout, AppDialog, AppTextField, DataTable } from "@/components";
import { Seo } from "@/components/site/Seo";
import { ApiError, enquiryApi, enquiryTypes, label, statusPayload, transitions, type Enquiry, type EnquiryList, type EnquiryStatus, type Identity } from "@/lib/enquiries";
import { EnquiryForm } from "./EnquiryForm";
import { EnquiryAccess } from "./EnquiryAccess";
const date = (value: string) => new Date(value).toLocaleString("en-IN");
export function EnquiriesPage() {
  return <><Seo title="Enquiries | Admin" description="Manage customer enquiries." noIndex /><AdminLayout title="Enquiries" subtitle="Manage customer messages and responses."><EnquiryAccess>{(token, identity, expired) => <Workspace key={token} token={token} identity={identity} expired={expired} />}</EnquiryAccess></AdminLayout></>;
}
function Workspace({ token, expired }: { token: string; identity: Identity; expired: () => void }) {
  const router = useRouter();
  const base = "/admin/enquiries";
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const [page, setPage] = useState(1), [refresh, setRefresh] = useState(0);
  const [filters, setFilters] = useState({ type: "", status: "", email: "" });
  const [emailInput, setEmailInput] = useState("");
  const [list, setList] = useState<EnquiryList | null>(null), [detail, setDetail] = useState<Enquiry | null>(null);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [editing, setEditing] = useState(false), [deleting, setDeleting] = useState(false);
  const [revision, setRevision] = useState(0);
  const query = new URLSearchParams({ page: String(page), limit: "20", ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) }).toString();
  useEffect(() => {
    if (!router.isReady) return;
    const controller = new AbortController();
    async function load() {
    setLoading(true); setError(""); setDetail(null); setList(null); setEditing(false);
    await (id ? enquiryApi<{ enquiry: Enquiry }>(`/enquiries/${encodeURIComponent(id)}`, token, { signal: controller.signal }).then(data => setDetail(data.enquiry)) : enquiryApi<EnquiryList>(`/enquiries?${query}`, token, { signal: controller.signal }).then(setList))
      .catch(cause => { if (!controller.signal.aborted) { if (cause instanceof ApiError && cause.status === 401) expired(); else setError(cause.message); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }
    void load();
    return () => controller.abort();
  }, [router.isReady, id, query, refresh, token, expired]);
  const reloadDetail = useCallback(async () => {
    setDetail(null); setEditing(false);
    const result = await enquiryApi<{ enquiry: Enquiry }>(`/enquiries/${encodeURIComponent(id)}`, token);
    setDetail(result.enquiry); setRevision(value => value + 1);
  }, [id, token]);
  async function mutate(path: string, method: string, body?: unknown) {
    setBusy(true); setError("");
    try {
      await enquiryApi<{ enquiry: Enquiry }>(path, token, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      if (method === "DELETE") { setDeleting(false); await router.push(base); setRefresh(value => value + 1); }
      else { await reloadDetail(); setEditing(false); }
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) { expired(); return; }
      if (cause instanceof ApiError && cause.status === 409 && id) {
        try { await reloadDetail(); setDeleting(false); setError("This enquiry changed or this action is no longer allowed. Current data has been reloaded; review it before retrying."); }
        catch (reloadError) { setDetail(null); setError(`Unable to reload current enquiry: ${(reloadError as Error).message}`); }
      } else setError(cause instanceof Error ? cause.message : "Unable to save enquiry.");
    } finally { setBusy(false); }
  }
  return <Stack spacing={3}>
    <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap" }}><Button component={Link} href={base}>All enquiries</Button></Stack>
    {error ? <Alert severity="error" action={<Button color="inherit" disabled={busy} onClick={() => setRefresh(value => value + 1)}>Reload</Button>}>{error}</Alert> : null}
    {id ? loading ? <Typography role="status">Loading enquiry...</Typography> : detail ? <>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}><Stack spacing={2}>
        <Typography component="h2" variant="h5">{detail.subject}</Typography>
        <Box><Chip label={label(detail.status)} /> <Chip variant="outlined" label={detail.type} /></Box>
        <Typography variant="caption" sx={{ overflowWrap: "anywhere" }}>ID: {detail._id} · Created {date(detail.createdAt)} · Updated {date(detail.updatedAt)}</Typography>
        <Typography>{detail.name} · {detail.email}{detail.phone ? ` · ${detail.phone}` : ""}</Typography>
        {detail.order ? <Typography sx={{ overflowWrap: "anywhere" }}>Order: <Link href={`/admin/orders?order=${detail.order}`}>{detail.order}</Link></Typography> : null}
        {detail.product ? <Typography sx={{ overflowWrap: "anywhere" }}>Product: <Link href={`/products/${detail.product}`}>{detail.product}</Link></Typography> : null}
        <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{detail.message}</Typography>
        <Typography variant="h6">Response</Typography><Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{detail.adminResponse || "No response yet."}</Typography>
        <Typography variant="h6">Status history</Typography>
        <Stack component="ol" spacing={2} sx={{ pl: 3 }}>{detail.statusHistory.map((entry, index) => <Box component="li" key={`${entry.changedAt}-${index}`}><Typography>{entry.from ? `${label(entry.from)} → ` : ""}{label(entry.to)} · {date(entry.changedAt)}</Typography>{entry.note ? <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{entry.note}</Typography> : null}</Box>)}</Stack>
        <Stack direction="row" spacing={2}>{detail.status === "open" ? <Button disabled={busy} onClick={() => setEditing(value => !value)}>{editing ? "Cancel editing" : "Edit enquiry"}</Button> : <Typography variant="body2">Content can only be edited while the enquiry is open.</Typography>}<Button disabled={busy} color="error" onClick={() => setDeleting(true)}>Delete</Button></Stack>
      </Stack></Paper>
      {editing && detail.status === "open" ? <Paper variant="outlined" sx={{ p: 3 }}><EnquiryForm key={`${detail._id}-${revision}`} initial={{ ...detail, order: detail.order || "", product: detail.product || "" }} busy={busy} admin onSave={body => mutate(`/enquiries/${detail._id}`, "PATCH", body)} onCancel={() => setEditing(false)} /></Paper> : null}
      <StatusForm key={`${detail._id}-${revision}`} enquiry={detail} busy={busy} onSave={body => mutate(`/enquiries/${detail._id}/status`, "PATCH", body)} />
      <AppDialog open={deleting} onClose={() => { if (!busy) setDeleting(false); }} title="Delete enquiry" actions={<><Button disabled={busy} onClick={() => setDeleting(false)}>Cancel</Button><Button color="error" disabled={busy} onClick={() => void mutate(`/enquiries/${detail._id}`, "DELETE")}>Delete</Button></>}><Typography>Delete “{detail.subject}”? This permanently removes the message, response and history.</Typography></AppDialog>
    </> : !error ? <Alert severity="info">Enquiry not found.</Alert> : null : <>
      <Stack component="form" direction={{ xs: "column", sm: "row" }} spacing={2} onSubmit={event => { event.preventDefault(); setPage(1); setFilters(current => ({ ...current, email: emailInput.trim() })); }}>
        <AppTextField select label="Type" value={filters.type} onChange={event => { setPage(1); setFilters(current => ({ ...current, type: event.target.value })); }}><MenuItem value="">All types</MenuItem>{enquiryTypes.map(type => <MenuItem key={type} value={type}>{type}</MenuItem>)}</AppTextField>
        <AppTextField select label="Status" value={filters.status} onChange={event => { setPage(1); setFilters(current => ({ ...current, status: event.target.value })); }}><MenuItem value="">All statuses</MenuItem>{Object.keys(transitions).map(status => <MenuItem key={status} value={status}>{label(status)}</MenuItem>)}</AppTextField>
        <><AppTextField type="email" label="Exact customer email" value={emailInput} onChange={event => setEmailInput(event.target.value)} /><Button type="submit">Filter</Button></>
      </Stack>
      <DataTable rows={loading ? [] : list?.enquiries || []} getRowKey={item => item._id} emptyMessage={loading ? "Loading enquiries..." : error ? "Unable to load enquiries." : "No enquiries found."} columns={[
        { id: "subject", label: "Subject", render: item => <Link href={`${base}/${item._id}`}>{item.subject}</Link> },
        { id: "type", label: "Type", render: item => item.type }, { id: "customer", label: "Customer", render: item => item.name },
        { id: "email", label: "Email", render: item => item.email }, { id: "status", label: "Status", render: item => <Chip size="small" label={label(item.status)} /> },
        { id: "created", label: "Created", render: item => date(item.createdAt) },
      ]} />
      <Stack direction="row" spacing={2} sx={{ justifyContent: "flex-end", alignItems: "center" }}><Button disabled={loading || page <= 1} onClick={() => setPage(value => value - 1)}>Previous</Button><Typography>Page {page} of {Math.max(1, list?.totalPages || 0)} · {list?.total || 0} enquiries</Typography><Button disabled={loading || !list || page >= list.totalPages} onClick={() => setPage(value => value + 1)}>Next</Button></Stack>
    </>}
  </Stack>;
}
function StatusForm({ enquiry, busy, onSave }: { enquiry: Enquiry; busy: boolean; onSave: (body: ReturnType<typeof statusPayload>) => Promise<void> }) {
  const [status, setStatus] = useState<EnquiryStatus>(enquiry.status), [response, setResponse] = useState(enquiry.adminResponse), [note, setNote] = useState(""), [error, setError] = useState("");
  return <Paper variant="outlined" sx={{ p: 3 }}><Stack component="form" spacing={2} onSubmit={async event => { event.preventDefault(); if (busy) return; try { const body = statusPayload(enquiry.status, status, response, note); setError(""); await onSave(body); } catch (cause) { setError((cause as Error).message); } }}>
    <Typography variant="h6">Update status and response</Typography><Alert severity="info">Responses and status notes are visible to the customer.</Alert>{error ? <Alert severity="error">{error}</Alert> : null}
    <AppTextField select label="Status" value={status} disabled={busy} onChange={event => setStatus(event.target.value as EnquiryStatus)}>{[enquiry.status, ...transitions[enquiry.status]].map(value => <MenuItem key={value} value={value}>{label(value)}</MenuItem>)}</AppTextField>
    <AppTextField label="Customer-visible response" value={response} onChange={event => setResponse(event.target.value)} required={status === "resolved"} disabled={busy} multiline minRows={3} slotProps={{ htmlInput: { maxLength: 5000 } }} />
    <AppTextField label="Customer-visible status note" value={note} onChange={event => setNote(event.target.value)} disabled={busy || status === enquiry.status} helperText={status === enquiry.status ? "Keeping the status updates the response without adding a history entry." : "Included in the customer's timeline."} multiline minRows={2} slotProps={{ htmlInput: { maxLength: 2000 } }} />
    <Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving..." : "Save status / response"}</Button>
  </Stack></Paper>;
}
