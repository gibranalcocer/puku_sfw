-- AddTable: carts
-- Guest carts have user_id=NULL; authenticated carts are claimed/merged on first auth request.
-- All carts expire after 30 days.

CREATE TABLE "carts" (
    "id"         UUID        NOT NULL DEFAULT gen_random_uuid(),
    "tenantId"   UUID        NOT NULL,
    "userId"     UUID,
    "currency"   TEXT        NOT NULL DEFAULT 'INR',
    "expiresAt"  TIMESTAMP(3) NOT NULL,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"  TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carts_pkey" PRIMARY KEY ("id")
);

-- AddTable: cart_items
CREATE TABLE "cart_items" (
    "id"             UUID    NOT NULL DEFAULT gen_random_uuid(),
    "cartId"         UUID    NOT NULL,
    "productId"      UUID    NOT NULL,
    "qty"            INTEGER NOT NULL,
    "unitPriceCents" INTEGER NOT NULL,

    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "carts_tenantId_idx" ON "carts"("tenantId");
CREATE INDEX "carts_userId_tenantId_idx" ON "carts"("userId", "tenantId");
CREATE INDEX "cart_items_cartId_idx" ON "cart_items"("cartId");
CREATE UNIQUE INDEX "cart_items_cartId_productId_key" ON "cart_items"("cartId", "productId");

-- AddForeignKey
ALTER TABLE "carts" ADD CONSTRAINT "carts_tenantId_fkey"
    FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "carts" ADD CONSTRAINT "carts_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_cartId_fkey"
    FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
