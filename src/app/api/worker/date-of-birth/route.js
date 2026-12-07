import { NextResponse } from "next/server";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { isSameOrigin } from "@/app/lib/same-origin";
import { workerDateOfBirthRecordSchema } from "@/app/lib/validation/worker-application";
import { addWorkerDateOfBirth, WorkerDateOfBirthError } from "@/app/lib/worker/date-of-birth";

const headers = { "Cache-Control": "private, no-store" };
const json = (body, status = 200) => NextResponse.json(body, { status, headers });

export const PATCH = withRole(ROLES.USER, async (request, { user }) => {
  if (!isSameOrigin(request)) return json({ error: "Request could not be verified." }, 403);

  const parsed = workerDateOfBirthRecordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message || "Enter a valid date of birth." }, 400);
  }

  try {
    const result = await addWorkerDateOfBirth(user.id, parsed.data.dateOfBirth);
    return json({ saved: true, status: result.status });
  } catch (error) {
    if (error instanceof WorkerDateOfBirthError) return json({ error: error.message }, error.status);
    console.error("Legacy worker date of birth save failed", { name: error?.name, code: error?.code });
    return json({ error: "Could not save your date of birth right now." }, 500);
  }
});
