import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import { adminToken, enquiryApi, type Identity } from "@/lib/enquiries";
export function EnquiryAccess({ children }: { children: (token: string, identity: Identity, expired: () => void) => ReactNode }) {
  const [auth, setAuth] = useState<{ token: string; identity: Identity } | null>(null);
  const [checking, setChecking] = useState(true), [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      const token = adminToken();
      try {
        if (!token) throw new Error("Sign in to manage enquiries.");
        const result = await enquiryApi<{ identity: Identity }>("/auth/session", token, { signal: controller.signal });
        if (result.identity.role !== "admin") throw new Error("Administrator access required.");
        setAuth({ token, identity: result.identity });
      } catch (cause) { if (!controller.signal.aborted) setError((cause as Error).message); }
      finally { if (!controller.signal.aborted) setChecking(false); }
    }
    void check(); return () => controller.abort();
  }, []);
  const expired = useCallback(() => { setAuth(null); setError("Your session expired. Please sign in again."); }, []);
  if (checking) return <Typography role="status">Checking admin access...</Typography>;
  if (!auth) return <Alert severity="warning">{error} <Link href="/admin">Admin sign in</Link></Alert>;
  return <>{children(auth.token, auth.identity, expired)}</>;
}
