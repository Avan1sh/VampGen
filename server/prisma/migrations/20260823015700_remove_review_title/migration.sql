-- Reviews are now a rating plus free-text body; the separate title is removed.
ALTER TABLE "Review" DROP COLUMN "title",
ALTER COLUMN "updatedAt" DROP DEFAULT;
