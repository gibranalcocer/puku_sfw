"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { z } from "zod";
import {
  AdminProduct,
  StorefrontCategory,
  createProduct,
  getProducts,
  getStorefrontCategories,
  toArray,
} from "@/lib/api";
import { formatMoney, productStatusColor, slugify } from "@/lib/format";
import { logger } from "@/lib/logger";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { SlideOver } from "@/components/SlideOver";
import { StatusBadge } from "@/components/StatusBadge";

// ── Zod schema for the add-product form ─────────────────────────

const productSchema = z.object({
  name:             z.string().min(1, "Name is required"),
  slug:             z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Lowercase, numbers, hyphens only"),
  description:      z.string(),
  priceRupees:      z.coerce.number({ invalid_type_error: "Must be a number" }).min(1, "Min ₹1"),
  compareAtRupees:  z.coerce.number().min(0).optional().or(z.literal("")),
  inventory:        z.coerce.number().int().min(0, "Min 0"),
  status:           z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  categoryId:       z.string().optional(),
});

type ProductForm = z.infer<typeof productSchema>;

const EMPTY: ProductForm = {
  name: "", slug: "", description: "",
  priceRupees: 0, compareAtRupees: "",
  inventory: 0, status: "DRAFT", categoryId: "",
};

// ─────────────────────────────────────────────────────────────────

export default function ProductsPage() {
  const { tenantId } = useAdminAuth();

  const [products, setProducts]     = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<StorefrontCategory[]>([]);
  const [loading, setLoading]       = useState(true);
  const [slideOpen, setSlideOpen]   = useState(false);

  const [form, setForm]   = useState<ProductForm>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof ProductForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    logger.debug("products", "fetching products + categories", { tenantId });

    Promise.all([
      getProducts(tenantId).then(toArray).catch((e) => {
        logger.error("products", "fetch failed", { err: String(e) });
        return [] as AdminProduct[];
      }),
      getStorefrontCategories().then((r) => r.items).catch(() => [] as StorefrontCategory[]),
    ]).then(([p, c]) => {
      setProducts(p);
      setCategories(c);
      logger.debug("products", "loaded", { count: p.length });
    }).finally(() => setLoading(false));
  }, [tenantId]);

  function handleNameChange(name: string) {
    setForm((f) => ({ ...f, name, slug: slugify(name) }));
  }

  function validate(): boolean {
    const result = productSchema.safeParse(form);
    if (result.success) { setErrors({}); return true; }
    const errs: Partial<Record<keyof ProductForm, string>> = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof ProductForm;
      if (!errs[key]) errs[key] = issue.message;
    }
    setErrors(errs);
    return false;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate() || !tenantId) return;

    setSubmitting(true);
    logger.debug("products", "submitting new product", { name: form.name });

    try {
      const body = {
        name:        form.name,
        slug:        form.slug,
        description: form.description,
        priceCents:  Math.round(Number(form.priceRupees) * 100),
        ...(form.compareAtRupees !== "" && form.compareAtRupees !== undefined
          ? { compareAtCents: Math.round(Number(form.compareAtRupees) * 100) }
          : {}),
        inventory:  Number(form.inventory),
        status:     form.status,
        ...(form.categoryId ? { categoryId: form.categoryId } : {}),
      };

      const created = await createProduct(tenantId, body);
      logger.debug("products", "created", { id: created.id });
      setProducts((prev) => [created, ...prev]);
      setSlideOpen(false);
      setForm(EMPTY);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="px-6 py-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-snow">Products</h1>
        <button
          onClick={() => { setSlideOpen(true); logger.debug("products", "open add-product panel"); }}
          className="rounded-8 bg-gold px-4 py-2 text-sm font-semibold text-night hover:bg-gold-light transition-colors"
        >
          + Add Product
        </button>
      </div>

      {/* Table */}
      <div className="rounded-12 border border-iron bg-charcoal shadow-card overflow-hidden">
        {loading && (
          <div className="px-5 py-8 text-center text-sm text-mist">Loading…</div>
        )}
        {!loading && products.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-mist">No products yet.</div>
        )}
        {!loading && products.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-iron text-xs uppercase tracking-wider text-mist">
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Slug</th>
                  <th className="px-5 py-3 font-medium">Price</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Inventory</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const thumb = Array.isArray(p.images) && p.images[0]?.url;
                  return (
                    <tr key={p.id} className="border-b border-iron/50 hover:bg-graphite/40 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          {thumb ? (
                            <Image
                              src={thumb}
                              alt={p.name}
                              width={48}
                              height={48}
                              className="h-12 w-12 rounded-8 object-cover bg-graphite shrink-0"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-8 bg-graphite shrink-0" />
                          )}
                          <span className="font-medium text-snow line-clamp-1">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-mist">{p.slug}</td>
                      <td className="px-5 py-3 text-silk">{formatMoney(p.priceCents, p.currency)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge label={p.status} className={productStatusColor(p.status)} />
                      </td>
                      <td className="px-5 py-3 text-right text-silk">{p.inventory}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add product slide-over */}
      <SlideOver open={slideOpen} onClose={() => setSlideOpen(false)} title="Add Product" width="max-w-xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Name" error={errors.name}>
            <input
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              className={inputCls}
              placeholder="Art Print — Monsoon"
            />
          </Field>

          <Field label="Slug" error={errors.slug}>
            <input
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              className={inputCls}
              placeholder="art-print-monsoon"
            />
          </Field>

          <Field label="Description" error={errors.description}>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={3}
              className={inputCls + " resize-none"}
              placeholder="Optional product description…"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Price (₹)" error={errors.priceRupees}>
              <input
                type="number"
                min={1}
                step={1}
                value={form.priceRupees}
                onChange={(e) => setForm((f) => ({ ...f, priceRupees: e.target.valueAsNumber }))}
                className={inputCls}
                placeholder="499"
              />
            </Field>
            <Field label="Compare-at price (₹, optional)" error={errors.compareAtRupees as string}>
              <input
                type="number"
                min={0}
                step={1}
                value={form.compareAtRupees}
                onChange={(e) => setForm((f) => ({ ...f, compareAtRupees: e.target.value === "" ? "" : e.target.valueAsNumber }))}
                className={inputCls}
                placeholder="699"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Inventory" error={errors.inventory}>
              <input
                type="number"
                min={0}
                step={1}
                value={form.inventory}
                onChange={(e) => setForm((f) => ({ ...f, inventory: e.target.valueAsNumber }))}
                className={inputCls}
              />
            </Field>
            <Field label="Status" error={errors.status}>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProductForm["status"] }))}
                className={inputCls}
              >
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </Field>
          </div>

          <Field label="Category" error={errors.categoryId}>
            <select
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              className={inputCls}
            >
              <option value="">— None —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>

          {submitError && (
            <p className="rounded-8 bg-red-500/10 border border-red-500/20 px-3 py-2 text-xs text-red-400">
              {submitError}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting || !tenantId}
              className="flex-1 rounded-8 bg-gold py-2.5 text-sm font-semibold text-night hover:bg-gold-light transition-colors disabled:opacity-50"
            >
              {submitting ? "Creating…" : "Create Product"}
            </button>
            <button
              type="button"
              onClick={() => setSlideOpen(false)}
              className="rounded-8 border border-iron px-4 py-2.5 text-sm text-mist hover:text-snow hover:border-gold/40 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </SlideOver>
    </div>
  );
}

// ── Form field wrapper ───────────────────────────────────────────

const inputCls =
  "w-full rounded-8 border border-iron bg-graphite px-3 py-2 text-sm text-snow placeholder:text-frost " +
  "focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold/30 transition-colors";

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-mist mb-1.5">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
