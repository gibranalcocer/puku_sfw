export type OrderStatus = "PENDING" | "PAID" | "FULFILLED" | "CANCELLED" | "REFUNDED";
export type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export function formatMoney(cents: number, currency = "INR"): string {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  } catch {
    return `${currency} ${(cents / 100).toFixed(0)}`;
  }
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function statusColor(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    PENDING:   "text-yellow-400 bg-yellow-400/10 border border-yellow-400/20",
    PAID:      "text-green-400  bg-green-400/10  border border-green-400/20",
    FULFILLED: "text-blue-400   bg-blue-400/10   border border-blue-400/20",
    CANCELLED: "text-red-400    bg-red-400/10    border border-red-400/20",
    REFUNDED:  "text-mist       bg-mist/10       border border-mist/20",
  };
  return map[status] ?? "text-mist bg-mist/10 border border-mist/20";
}

export function productStatusColor(status: ProductStatus): string {
  const map: Record<ProductStatus, string> = {
    ACTIVE:   "text-green-400 bg-green-400/10 border border-green-400/20",
    DRAFT:    "text-yellow-400 bg-yellow-400/10 border border-yellow-400/20",
    ARCHIVED: "text-mist bg-mist/10 border border-mist/20",
  };
  return map[status] ?? "text-mist bg-mist/10 border border-mist/20";
}

export function truncateId(id: string, chars = 8): string {
  return id.slice(0, chars);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
