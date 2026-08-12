#!/usr/bin/env node
/**
 * Phase 0 — seed roles/{uid} for known admin emails.
 * Uses Firebase CLI credentials (must be logged in).
 */
const root =
  require("child_process").execSync("npm root -g").toString().trim() +
  "/firebase-tools/lib";

const { requireAuth } = require(root + "/requireAuth");
const { getGlobalDefaultAccount, setActiveAccount } = require(root + "/auth");
const { Client } = require(root + "/apiv2");
const api = require(root + "/api");

const PROJECT = "tedberry-1";
const ADMINS = [
  { email: "khannyaz1705@gmail.com", name: "Nyaz Khan" },
  { email: "1994chauhan7@gmail.com", name: "Chauhan" },
];

async function lookupUid(idClient, email) {
  const res = await idClient.post("/v1/projects/" + PROJECT + "/accounts:lookup", {
    email: [email],
  });
  const users = res.body.users || [];
  if (!users.length) return null;
  return users[0].localId;
}

async function main() {
  const account = getGlobalDefaultAccount();
  if (!account) throw new Error("Not logged in — run firebase login");
  const options = { project: PROJECT, projectId: PROJECT };
  setActiveAccount(options, account);
  await requireAuth(options);

  const idClient = new Client({ urlPrefix: api.identityOrigin(), auth: true });
  const fs = new Client({
    urlPrefix: "https://firestore.googleapis.com",
    auth: true,
  });

  for (const admin of ADMINS) {
    const uid = await lookupUid(idClient, admin.email);
    if (!uid) {
      console.log("SKIP (no Auth user yet):", admin.email);
      console.log("  → Ask them to sign up on the site once, then re-run this script.");
      continue;
    }
    const name = `projects/${PROJECT}/databases/(default)/documents/roles/${uid}`;
    await fs.patch(
      `/v1/${name}?updateMask.fieldPaths=role&updateMask.fieldPaths=email&updateMask.fieldPaths=name&updateMask.fieldPaths=addedAt`,
      {
        fields: {
          role: { stringValue: "admin" },
          email: { stringValue: admin.email },
          name: { stringValue: admin.name },
          addedAt: { timestampValue: new Date().toISOString() },
        },
      },
      { headers: { "x-goog-user-project": PROJECT } }
    );
    console.log("OK roles/" + uid, "→ admin", admin.email);
  }
}

main().catch((e) => {
  console.error("FATAL:", e.message || e);
  process.exit(1);
});
