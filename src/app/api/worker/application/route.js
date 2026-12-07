import { NextResponse } from "next/server";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { checkRateLimit, rateLimitKey, tooManyRequests } from "@/app/lib/rate-limit";
import { isSameOrigin } from "@/app/lib/same-origin";
import { deleteWorkerDocument, uploadWorkerDocument } from "@/app/lib/storage/worker-documents";
import { ShopImageStorageError } from "@/app/lib/storage/shop-images";
import {
    fieldErrorsFromIssues,
    validateWorkerDocument,
    workerApplicationFieldsSchema,
    workerApplicationFormToObject,
} from "@/app/lib/validation/worker-application";
import {
    WorkerApplicationError,
    getOwnWorkerApplication,
    submitWorkerApplication,
} from "@/app/lib/worker/application";

const NO_STORE = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

// Customers only: owners and admins get 403 from withRole, which reads the role from the database.
export const GET = withRole([ROLES.USER], async (_request, { user }) => {
    try {
        const application = await getOwnWorkerApplication(user.id);
        return json({
            application: application && {
                status: application.status,
                fullName: application.fullName,
                phone: application.phone,
                rejectionReason: application.status === "rejected" ? application.rejectionReason : null,
                submittedAt: application.submittedAt,
                reviewedAt: application.reviewedAt,
            },
        });
    } catch (error) {
        console.error("Worker application lookup failed", { name: error?.name, code: error?.code });
        return json({ error: "Could not load your application right now." }, 500);
    }
});

export const POST = withRole([ROLES.USER], async (request, { user }) => {
    if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);

    let formData;
    try {
        formData = await request.formData();
    } catch {
        return json({ error: "Submit the application as a form." }, 400);
    }

    const fields = workerApplicationFieldsSchema.safeParse(workerApplicationFormToObject(formData));
    if (!fields.success) {
        return json({ error: "Review the highlighted details.", fieldErrors: fieldErrorsFromIssues(fields.error) }, 400);
    }

    // Cheap rejection before any upload work: one live application per user.
    try {
        const current = await getOwnWorkerApplication(user.id);
        if (current && current.status !== "rejected") {
            return json({ error: "You already have a worker application." }, 409);
        }
    } catch (error) {
        console.error("Worker application lookup failed", { name: error?.name, code: error?.code });
        return json({ error: "Could not submit your application right now." }, 500);
    }

    const document = await validateWorkerDocument(formData.get("document"));
    if (!document.ok) {
        return json({ error: document.message, fieldErrors: { document: document.message } }, document.status);
    }

    // At most 10 submissions per user per day (database-backed, atomic).
    const limit = await checkRateLimit({
        key: rateLimitKey("worker-apply-day", user.id),
        limit: 10,
        windowSeconds: 86_400,
    });
    if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds, "You have submitted too many applications today.");

    let stored;
    try {
        stored = await uploadWorkerDocument({ userId: user.id, bytes: document.bytes, contentType: document.contentType });
    } catch (error) {
        console.error("Worker document upload failed", { name: error?.name, kind: error?.kind, message: error?.message });
        if (error instanceof ShopImageStorageError) {
            if (error.kind === "configuration") {
                return json({ error: "Storage is not configured correctly. Contact support." }, 503);
            }
            if (error.kind === "validation") {
                return json({ error: error.message, fieldErrors: { document: error.message } }, 400);
            }
            return json({ error: "Could not store the document. Please try again." }, 500);
        }
        return json({ error: "Could not store the document. Please try again." }, 500);
    }

    try {
        const { previousDocumentPath } = await submitWorkerApplication({
            userId: user.id,
            fullName: fields.data.fullName,
            phone: fields.data.phone,
            dateOfBirth: fields.data.dateOfBirth,
            document: { path: stored.path, contentType: document.contentType, size: document.size },
        });
        // Committed: the replaced document of a rejected application is no longer needed.
        if (previousDocumentPath) await deleteWorkerDocument(previousDocumentPath);
        return json({ status: "pending" }, 201);
    } catch (error) {
        await deleteWorkerDocument(stored.path); // roll back the new upload
        if (error instanceof WorkerApplicationError) return json({ error: error.message }, error.status);
        console.error("Worker application save failed", { name: error?.name, code: error?.code });
        return json({ error: "Could not submit your application right now." }, 500);
    }
});