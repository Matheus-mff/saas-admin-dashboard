BEGIN;

ALTER TABLE "Subscription"
DROP CONSTRAINT "Subscription_customerId_fkey";

ALTER TABLE "Subscription"
DROP CONSTRAINT "Subscription_planId_fkey";

ALTER TABLE "Subscription"
ADD CONSTRAINT "Subscription_customerId_fkey"
FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Subscription"
ADD CONSTRAINT "Subscription_planId_fkey"
FOREIGN KEY ("planId") REFERENCES "Plan"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "Subscription_one_current_per_customer"
ON "Subscription" ("customerId")
WHERE "status" IN ('Active', 'Trialing');

COMMIT;