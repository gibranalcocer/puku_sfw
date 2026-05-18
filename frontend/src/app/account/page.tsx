import type { Metadata } from "next";
import AccountContent from "./AccountContent";

export const metadata: Metadata = { title: "My account — Puku Prints" };

export default function AccountPage() {
  return <AccountContent />;
}
