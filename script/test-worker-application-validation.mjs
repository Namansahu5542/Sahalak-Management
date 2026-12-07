import test from "node:test";
import assert from "node:assert/strict";
import { todayInIndia } from "../src/app/lib/validation/age.js";
import {
  workerApplicationFieldsSchema,
  workerApplicationFormToObject,
  workerDateOfBirthRecordSchema,
} from "../src/app/lib/validation/worker-application.js";

function birthdayForAge(age) {
  const [year, month, day] = todayInIndia().split("-");
  return `${Number(year) - age}-${month}-${day}`;
}

function applicationFields(dateOfBirth) {
  return {
    fullName: "Test Worker",
    phone: "+919876543210",
    dateOfBirth,
    consent: "true",
  };
}

test("worker application form mapping preserves dateOfBirth", () => {
  const form = new FormData();
  form.set("name", "Test Worker");
  form.set("phone", "+919876543210");
  form.set("dateOfBirth", "2000-01-02");
  form.set("consent", "true");

  assert.equal(workerApplicationFormToObject(form).dateOfBirth, "2000-01-02");
});

test("application and legacy DOB schemas accept ages 18 and 90 inclusively", () => {
  for (const age of [18, 90]) {
    const dateOfBirth = birthdayForAge(age);
    assert.equal(workerApplicationFieldsSchema.safeParse(applicationFields(dateOfBirth)).success, true);
    assert.equal(workerDateOfBirthRecordSchema.safeParse({ dateOfBirth }).success, true);
  }
});

test("application and legacy DOB schemas reject ages below 18 or above 90", () => {
  for (const age of [17, 91]) {
    const dateOfBirth = birthdayForAge(age);
    assert.equal(workerApplicationFieldsSchema.safeParse(applicationFields(dateOfBirth)).success, false);
    assert.equal(workerDateOfBirthRecordSchema.safeParse({ dateOfBirth }).success, true);
  }
});

test("both schemas reject impossible calendar dates", () => {
  const dateOfBirth = "2000-02-30";
  assert.equal(workerApplicationFieldsSchema.safeParse(applicationFields(dateOfBirth)).success, false);
  assert.equal(workerDateOfBirthRecordSchema.safeParse({ dateOfBirth }).success, false);
});

test("legacy DOB records reject future dates", () => {
  const [year, month, day] = todayInIndia().split("-").map(Number);
  const tomorrow = new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
  assert.equal(workerDateOfBirthRecordSchema.safeParse({ dateOfBirth: tomorrow }).success, false);
});
