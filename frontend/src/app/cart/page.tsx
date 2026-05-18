import type { Metadata } from "next";
import CartContent from "./CartContent";

export const metadata: Metadata = { title: "Cart — Puku Prints" };

export default function CartPage() {
  return <CartContent />;
}
