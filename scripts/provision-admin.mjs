#!/usr/bin/env node
/**
 * Trusted, server-side admin provisioning. This is the ONLY way staff roles are granted:
 * there is no admin sign-up page and the app never reads roles from user metadata.
 *
 * Usage (run on a trusted machine, never in the browser or CI logs):
 *   node scripts/provision-admin.mjs grant  --email owner@example.com --role owner
 *   node scripts/provision-admin.mjs grant  --email cook@example.com  --role staff
 *   node scripts/provision-admin.mjs revoke --email cook@example.com
 *   node scripts/provision-admin.mjs list
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY from the environment or .env.local.
 * If the user doesn't exist yet, an account is created with a random temporary password that is
 * printed once; they should reset it immediately via "Forgot password".
 */
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
loadEnvFile(".env.local");

const [command, ...rest] = process.argv.slice(2);
const args = Object.fromEntries(
  rest.reduce((pairs, v, i, all) => (v.startsWith("--") ? [...pairs, [v.slice(2), all[i + 1]]] : pairs), []),
);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (in the environment or .env.local).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const ROLES = ["owner", "admin", "staff"];

async function findUser(email) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function grant() {
  const email = String(args.email ?? "").trim();
  const role = String(args.role ?? "");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Pass --email with a valid address.");
  if (!ROLES.includes(role)) throw new Error(`Pass --role as one of: ${ROLES.join(", ")}.`);

  let user = await findUser(email);
  if (!user) {
    const password = randomBytes(18).toString("base64url") + "9a";
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    user = data.user;
    console.log(`Created ${email}. Temporary password (shown once): ${password}`);
    console.log("Ask them to sign in at /admin/login, then change it via Forgot password.");
  }
  const { error } = await db.from("user_roles").upsert({ user_id: user.id, role }, { onConflict: "user_id" });
  if (error) throw error;
  await db.from("audit_logs").insert({ actor_id: null, action: "provision", entity: "user_roles", entity_id: user.id, changes: { email, role, via: "provision-admin script" } });
  console.log(`${email} now has the ${role} role.`);
}

async function revoke() {
  const email = String(args.email ?? "").trim();
  const user = await findUser(email);
  if (!user) throw new Error(`No user with email ${email}.`);
  const { error } = await db.from("user_roles").delete().eq("user_id", user.id);
  if (error) throw error;
  // Takes effect on their next request: every admin page and action re-checks user_roles.
  await db.from("audit_logs").insert({ actor_id: null, action: "revoke", entity: "user_roles", entity_id: user.id, changes: { email, via: "provision-admin script" } });
  console.log(`Removed staff access for ${email}.`);
}

async function list() {
  const { data, error } = await db.from("user_roles").select("user_id, role, created_at");
  if (error) throw error;
  for (const r of data) {
    const { data: u } = await db.auth.admin.getUserById(r.user_id);
    console.log(`${r.role.padEnd(6)} ${u?.user?.email ?? r.user_id}`);
  }
  if (!data.length) console.log("No staff accounts yet.");
}

const commands = { grant, revoke, list };
if (!commands[command]) {
  console.error("Commands: grant --email <e> --role <owner|admin|staff> | revoke --email <e> | list");
  process.exit(1);
}
commands[command]().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
