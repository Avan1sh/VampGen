-- AlterTable: reviews gain an updated timestamp and a verified-purchase flag.
ALTER TABLE "Review" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "verified" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex: one review per shopper per product.
CREATE UNIQUE INDEX "Review_userId_productId_key" ON "Review"("userId", "productId");
