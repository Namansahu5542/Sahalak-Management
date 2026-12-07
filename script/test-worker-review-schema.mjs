import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { registerHooks } from "node:module";
import postgres from "postgres";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    return nextResolve(specifier, context);
  },
});

const { confirmWorkerShiftCompletedTx, saveWorkerReviewTx } = await import("../src/app/lib/worker/reviews.js");
const { getOwnerRequestApplications, getWorkerApplications, WorkerRequestApplicationError } = await import("../src/app/lib/worker/applications.js");

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
const sql = postgres(process.env.DATABASE_URL, { ssl: "require", prepare: false, max: 1, transform: postgres.camel });
const checks = [];

class RollbackTest extends Error {
  constructor() { super("Rollback successful review fixture test."); }
}

function passed(label) { checks.push(label); }

try {
  try {
    await sql.begin(async (tx) => {
      const relationRows = await tx`
        select table_name from information_schema.tables
        where table_schema = 'public'
          and table_name in ('worker_request_completions', 'worker_reviews')`;
      const relations = new Set(relationRows.map((row) => row.tableName));
      assert.equal(relations.has("worker_request_completions"), true, "Apply migration 022 first.");
      assert.equal(relations.has("worker_reviews"), true, "Apply migration 022 first.");
      const [helper] = await tx`select to_regprocedure('help_request_has_ended(date,time)') is not null as exists`;
      assert.equal(helper.exists, true, "Apply migration 020 first.");
      passed("review schema and India-time end helper are present");

      const [market] = await tx`select id from markets order by id limit 1`;
      assert.ok(market, "At least one market must exist for the fixture.");
      const ownerId = randomUUID();
      const otherOwnerId = randomUUID();
      const workerId = randomUUID();
      const appliedWorkerId = randomUUID();
      const withdrawnWorkerId = randomUUID();
      const testKey = randomUUID();

      await tx`insert into users (id, name, email, role) values
        (${ownerId}, 'Review test owner', ${`review-owner-${testKey}@example.invalid`}, 'owner'),
        (${otherOwnerId}, 'Review test other owner', ${`review-other-${testKey}@example.invalid`}, 'owner'),
        (${workerId}, 'Review test worker', ${`review-worker-${testKey}@example.invalid`}, 'user'),
        (${appliedWorkerId}, 'Review test applicant', ${`review-applied-${testKey}@example.invalid`}, 'user'),
        (${withdrawnWorkerId}, 'Review test withdrawn', ${`review-withdrawn-${testKey}@example.invalid`}, 'user')`;

      const [shop] = await tx`
        insert into shops (
          owner_id, owner_name, shop_name, market_name, address, category, phone,
          image_content_type, image_file_name, image_size, market_id, status
        ) values (
          ${ownerId}, 'Review test owner', 'Temporary review test shop', 'Test market',
          'Temporary test fixture', 'other', '0000000000', 'image/webp', 'test.webp', 1,
          ${market.id}, 'pending'
        ) returning id`;

      for (const id of [workerId, appliedWorkerId, withdrawnWorkerId]) {
        await tx`insert into worker_profiles (user_id, status, full_name, phone)
          values (${id}, 'approved', 'Review test worker', '0000000000')`;
      }

      const [pastRequest] = await tx`
        insert into help_requests (shop_id, role, workers_needed, shift_date, start_time, end_time, pay_inr)
        values (${shop.id}, 'Shop assistant', 1, current_date - 2, '08:00', '09:00', 0)
        returning id`;
      const [futureRequest] = await tx`
        insert into help_requests (shop_id, role, workers_needed, shift_date, start_time, end_time, pay_inr)
        values (${shop.id}, 'Cashier', 1, current_date + 2, '08:00', '09:00', 0)
        returning id`;
      const [otherShop] = await tx`
        insert into shops (
          owner_id, owner_name, shop_name, market_name, address, category, phone,
          image_content_type, image_file_name, image_size, market_id, status
        ) values (
          ${otherOwnerId}, 'Review test other owner', 'Temporary evaluator shop', 'Test market',
          'Temporary test fixture', 'other', '0000000000', 'image/webp', 'test.webp', 1,
          ${market.id}, 'pending'
        ) returning id`;
      const [evaluationRequest] = await tx`
        insert into help_requests (shop_id, role, workers_needed, shift_date, start_time, end_time, pay_inr)
        values (${otherShop.id}, 'Delivery helper', 1, current_date + 2, '08:00', '09:00', 0)
        returning id`;

      const [accepted] = await tx`
        insert into worker_request_applications (help_request_id, worker_id, status)
        values (${pastRequest.id}, ${workerId}, 'accepted') returning id`;
      const [applied] = await tx`
        insert into worker_request_applications (help_request_id, worker_id, status)
        values (${pastRequest.id}, ${appliedWorkerId}, 'applied') returning id`;
      const [withdrawn] = await tx`
        insert into worker_request_applications (help_request_id, worker_id, status)
        values (${pastRequest.id}, ${withdrawnWorkerId}, 'withdrawn') returning id`;
      await tx`insert into worker_request_applications (help_request_id, worker_id, status)
        values (${futureRequest.id}, ${workerId}, 'accepted')`;
      await tx`insert into worker_request_applications (help_request_id, worker_id, status)
        values (${evaluationRequest.id}, ${workerId}, 'applied')`;

      const [ends] = await tx`
        select help_request_has_ended(current_date - 2, '09:00') as past_ended,
               help_request_has_ended(current_date + 2, '09:00') as future_ended`;
      assert.equal(ends.pastEnded, true);
      assert.equal(ends.futureEnded, false);
      passed("scheduled end helper distinguishes ended and future shifts");

      await assert.rejects(
        confirmWorkerShiftCompletedTx(tx, ownerId, futureRequest.id, accepted.id),
        (error) => error instanceof WorkerRequestApplicationError && error.status === 409,
      );
      await assert.rejects(
        confirmWorkerShiftCompletedTx(tx, otherOwnerId, pastRequest.id, accepted.id),
        (error) => error instanceof WorkerRequestApplicationError && error.status === 404,
      );
      await assert.rejects(
        confirmWorkerShiftCompletedTx(tx, ownerId, pastRequest.id, applied.id),
        (error) => error instanceof WorkerRequestApplicationError && error.status === 409,
      );
      await assert.rejects(
        confirmWorkerShiftCompletedTx(tx, ownerId, pastRequest.id, withdrawn.id),
        (error) => error instanceof WorkerRequestApplicationError && error.status === 409,
      );
      await assert.rejects(
        saveWorkerReviewTx(tx, ownerId, pastRequest.id, accepted.id, { rating: 5, feedback: "" }),
        (error) => error instanceof WorkerRequestApplicationError && error.status === 409,
      );
      passed("service rejects early, cross-owner, applied, withdrawn, and unconfirmed actions");

      const completionResult = await confirmWorkerShiftCompletedTx(tx, ownerId, pastRequest.id, accepted.id);
      const [completion] = await tx`select id from worker_request_completions where id = ${completionResult.completionId}`;
      assert.ok(completion.id);
      await assert.rejects(
        confirmWorkerShiftCompletedTx(tx, ownerId, pastRequest.id, accepted.id),
        (error) => error instanceof WorkerRequestApplicationError && error.status === 409,
      );
      passed("service creates one completion and rejects a duplicate confirmation");

      await assert.rejects(
        saveWorkerReviewTx(tx, ownerId, pastRequest.id, applied.id, { rating: 5, feedback: "" }),
        (error) => error instanceof WorkerRequestApplicationError && error.status === 409,
      );
      await assert.rejects(
        saveWorkerReviewTx(tx, otherOwnerId, pastRequest.id, accepted.id, { rating: 5, feedback: "" }),
        (error) => error instanceof WorkerRequestApplicationError && error.status === 404,
      );
      const createdReview = await saveWorkerReviewTx(tx, ownerId, pastRequest.id, accepted.id, { rating: 5, feedback: "Temporary review test" });
      const updatedReview = await saveWorkerReviewTx(tx, ownerId, pastRequest.id, accepted.id, { rating: 4, feedback: "Edited test review" });
      assert.equal(updatedReview.id, createdReview.id);
      const [saved] = await tx`select rating, feedback from worker_reviews where completion_id = ${completion.id}`;
      assert.equal(saved.rating, 4);
      assert.equal(saved.feedback, "Edited test review");
      passed("review can be edited while remaining one row per completion");

      const auditRows = await tx`
        select action from audit_log
        where actor_id = ${ownerId}
          and entity_id in (${completion.id}, ${createdReview.id})
        order by action`;
      assert.deepEqual(auditRows.map((row) => row.action).sort(), [
        "worker_review.created",
        "worker_review.edited",
        "worker_shift.completed",
      ]);
      passed("completion and review create/edit actions are audited");

      const [workerVisibility] = await tx`select count(*)::int as count from worker_reviews where worker_id = ${workerId}`;
      const [ownerVisibility] = await tx`
        select count(*)::int as count from worker_reviews r
        join help_requests hr on hr.id = r.help_request_id
        join shops s on s.id = hr.shop_id
        where r.worker_id = ${workerId} and s.owner_id = ${ownerId}`;
      const [crossOwnerVisibility] = await tx`
        select count(*)::int as count from worker_reviews r
        join help_requests hr on hr.id = r.help_request_id
        join shops s on s.id = hr.shop_id
        where r.worker_id = ${workerId} and s.owner_id = ${otherOwnerId}`;
      assert.equal(workerVisibility.count, 1);
      assert.equal(ownerVisibility.count, 1);
      assert.equal(crossOwnerVisibility.count, 0);
      const workerApplications = await getWorkerApplications(workerId, { executor: tx });
      const ownReview = workerApplications.find((row) => row.requestId === pastRequest.id);
      assert.equal(ownReview.reviewRating, 4);
      assert.equal(ownReview.reviewFeedback, "Edited test review");
      const anotherOwner = await getOwnerRequestApplications(otherOwnerId, evaluationRequest.id, { executor: tx });
      assert.equal(anotherOwner.applications[0].reviews.length, 1);
      assert.equal(anotherOwner.applications[0].reviews[0].feedback, "Edited test review");
      assert.equal(anotherOwner.applications[0].phone, null);
      await assert.rejects(
        getOwnerRequestApplications(otherOwnerId, pastRequest.id, { executor: tx }),
        (error) => error instanceof WorkerRequestApplicationError && error.status === 404,
      );
      passed("worker reads own review; any owner evaluating the worker sees review history without phone");

      const [reviewable] = await tx`
        select count(*)::int as count from worker_request_applications
        where help_request_id = ${pastRequest.id} and status = 'accepted'`;
      assert.equal(reviewable.count, 1);
      assert.ok(accepted.id);
      passed("applied and withdrawn fixture rows are not accepted review candidates");

      throw new RollbackTest();
    });
    throw new Error("Test fixture transaction unexpectedly committed.");
  } catch (error) {
    if (!(error instanceof RollbackTest)) throw error;
  }

  for (const label of checks) console.log(`PASS ${label}`);
  console.log(`All ${checks.length} database review checks passed; fixture transaction rolled back.`);
} finally {
  await sql.end();
}
