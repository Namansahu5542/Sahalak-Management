// Promote an existing account to admin, or take admin away. Admins are never created through the website.
//   node --env-file=.env.local script/make-admin.mjs you@example.com
//   node --env-file=.env.local script/make-admin.mjs you@example.com --revoke
import postgres from "postgres";

const [emailArg, flag] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
const revoke = flag === "--revoke";

if (!email || !email.includes("@") || (flag && !revoke)) {
    console.error("Usage: node --env-file=.env.local script/make-admin.mjs <email> [--revoke]");
    process.exit(1);
}
if (!process.env.DATABASE_URL) {
    console.error("Missing DATABASE_URL. Run with --env-file=.env.local");
    process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, {
    ssl: process.env.DATABASE_SSL === "disable" ? false : "require",
    prepare: false,
    max: 1,
});

let exitCode = 0;
try {
    const outcome = await sql.begin(async (tx) => {
        const [user] = await tx`select id, role, email_verified_at from users where email = ${email} for update`;
        if (!user) return { error: "No account with that email. Sign up on the site first, then run this again." };

        let next;
        if (revoke) {
            if (user.role !== "admin") return { error: "That account is not an admin." };
            const [{ owns }] = await tx`select exists (select 1 from shops where owner_id = ${user.id}) as owns`;
            next = owns ? "owner" : "user";
        } else {
            if (user.role === "admin") return { error: "That account is already an admin." };
            if (!user.email_verified_at) return { error: "That account's email is not verified yet." };
            next = "admin";
        }

        await tx`update users set role = ${next} where id = ${user.id}`;
        await tx`
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (null, ${revoke ? "user.admin_revoked" : "user.admin_granted"}, 'user', ${user.id},
              ${tx.json({ from: user.role, to: next, via: "script" })})`;
        return { done: `${email} is now: ${next}` };
    });

    if (outcome.error) {
        console.error(outcome.error);
        exitCode = 1;
    } else {
        console.log(outcome.done);
    }
} catch (error) {
    if (error?.code === "23514") {
        console.error("The database does not allow the 'admin' role yet. Run db/002-admin-role.sql first.");
    } else if (error?.code === "42P01") {
        console.error("Missing table (audit_log?). Run db/007-shop-review.sql first.");
    } else {
        console.error("Could not update the account:", error?.code || error?.name);
    }
    exitCode = 1;
} finally {
    await sql.end();
}
process.exit(exitCode);