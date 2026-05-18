// Server Component — no "use client".
// Reads the consent cookie on the server before rendering children.
// If the cookie is absent, NSFW page content is withheld entirely and a full-screen
// age gate is shown. After the user accepts, a page reload re-runs this check.

import type { ReactNode } from "react";
import { cookies } from "next/headers";
import AgeGateBlocker from "./AgeGateBlocker";

const AGE_CONSENT_COOKIE = "puku_age_v";

interface Props {
  children: ReactNode;
}

export default function AgeGateWrapper({ children }: Props) {
  const cookieStore = cookies();
  const hasConsent = cookieStore.get(AGE_CONSENT_COOKIE)?.value === "1";

  if (!hasConsent) {
    return <AgeGateBlocker />;
  }

  return <>{children}</>;
}
