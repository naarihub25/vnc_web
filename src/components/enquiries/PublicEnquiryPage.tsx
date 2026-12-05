import { useRef, useState } from "react";
import { useRouter } from "next/router";
import Alert from "@mui/material/Alert";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Seo } from "@/components/site/Seo";
import { ToyNestHeader, ToyNestFooter } from "@/components/site/home/ToyNestHome";
import { useGuestCheckout } from "@/hooks/useGuestCheckout";
import { emptyEnquiry, enquiryApi, enquiryTypes, type EnquiryFormData } from "@/lib/enquiries";
import { EnquiryForm } from "./EnquiryForm";
export function PublicEnquiryPage() {
  const router = useRouter();
  const { guest, ready } = useGuestCheckout();
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false), [success, setSuccess] = useState(false), [reset, setReset] = useState(0);
  const initial: EnquiryFormData = reset ? emptyEnquiry() : { ...emptyEnquiry(), name: guest?.name || "", email: guest?.email || "", phone: guest?.phone || "",
    type: enquiryTypes.includes(router.query.type as EnquiryFormData['type']) ? router.query.type as EnquiryFormData['type'] : "complaint",
    order: typeof router.query.order === "string" ? router.query.order : "", product: typeof router.query.product === "string" ? router.query.product : "" };
  return <><Seo title="Enquiries" description="Contact VnU about a product, order or complaint." canonicalPath="/enquiries" /><ToyNestHeader />
    <Container component="main" maxWidth="md" sx={{ py: { xs: 3, md: 5 }, minHeight: "55vh" }}><Stack spacing={3}>
      <Typography component="h1" variant="h4">Send an enquiry</Typography>
      {success ? <Alert severity="success">Your enquiry has been submitted successfully. Our team will contact you.</Alert> : null}
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 4 } }}>{router.isReady && ready ? <EnquiryForm key={`${reset}-${JSON.stringify(initial)}`} initial={initial} busy={busy} onSave={async payload => {
        if (submitting.current) return;
        submitting.current = true; setBusy(true); setSuccess(false);
        try { await enquiryApi("/enquiries", "", { method: "POST", body: JSON.stringify(payload) }); setSuccess(true); setReset(value => value + 1); }
        finally { submitting.current = false; setBusy(false); }
      }} /> : <Typography role="status">Loading enquiry form...</Typography>}</Paper>
    </Stack></Container><ToyNestFooter /></>;
}
