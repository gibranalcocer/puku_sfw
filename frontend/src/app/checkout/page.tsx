import type { Metadata } from "next";
import CheckoutContent from "./CheckoutContent";

export const metadata: Metadata = { title: "Checkout — Puku Prints" };

export default function CheckoutPage() {
  return <CheckoutContent />;
}
