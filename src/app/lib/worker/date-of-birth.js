import "server-only";
import { sql } from "@/app/lib/db";
import { ageOnDate } from "@/app/lib/validation/age";

export class WorkerDateOfBirthError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "WorkerDateOfBirthError";
    this.status = status;
  }
}

export async function addWorkerDateOfBirth(userId, dateOfBirth) {
  const age = ageOnDate(dateOfBirth);
  if (age === null) {
    throw new WorkerDateOfBirthError(400, "Enter a valid date of birth that is not in the future.");
  }

  return sql.begin(async (tx) => {
    const [worker] = await tx`
      select status, date_of_birth
      from worker_profiles
      where user_id = ${userId}
      for update`;
    if (!worker) throw new WorkerDateOfBirthError(404, "Worker application not found.");
    if (worker.dateOfBirth) {
      throw new WorkerDateOfBirthError(409, "A date of birth is already saved for this worker application.");
    }

    await tx`
      update worker_profiles
      set date_of_birth = ${dateOfBirth}::date
      where user_id = ${userId} and date_of_birth is null`;

    return { status: worker.status };
  });
}
