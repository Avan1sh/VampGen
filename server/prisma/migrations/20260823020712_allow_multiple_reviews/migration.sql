-- Shoppers may leave more than one review per product; each is edited by its author.
DROP INDEX "Review_userId_productId_key";

-- CreateIndex
CREATE INDEX "Review_userId_idx" ON "Review"("userId");
