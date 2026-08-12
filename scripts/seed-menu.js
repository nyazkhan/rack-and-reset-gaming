#!/usr/bin/env node
/**
 * Seed Bowlman menu into Firestore using Cloud Firestore API
 * (bypasses client security rules; uses logged-in Firebase CLI credentials).
 */
const root =
  require("child_process").execSync("npm root -g").toString().trim() +
  "/firebase-tools/lib";

const { requireAuth } = require(root + "/requireAuth");
const { getGlobalDefaultAccount, setActiveAccount, getAccessToken } = require(root + "/auth");
const { Client } = require(root + "/apiv2");

const SEED_MENU = [
  ["Whole Wheat Momos", "appetizers", 149, 169],
  ["Laphing", "appetizers", 139, 159],
  ["Cigar Rolls", "appetizers", 149, 169],
  ["Mozzarella Cheese Sticks", "appetizers", 159, 179],
  ["Empanadas", "appetizers", 149, 169],
  ["Dal Makhni Bowl", "indian", 199, null],
  ["Kadhi Pakoda Bowl", "indian", 199, null],
  ["Butter Paneer Bowl", "indian", 219, null],
];

// Read full SEED_MENU from admin.html if available
function loadSeedFromAdmin() {
  const fs = require("fs");
  const path = require("path");
  const html = fs.readFileSync(
    path.join(__dirname, "../public/admin.html"),
    "utf8"
  );
  const m = html.match(/const SEED_MENU=\[([\s\S]*?)\];/);
  if (!m) return null;
  // Evaluate array literal safely-ish: only numbers/strings/null/booleans
  const body = "[" + m[1] + "]";
  // eslint-disable-next-line no-new-func
  return Function(`"use strict"; return (${body});`)();
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) fields[k] = { nullValue: null };
    else if (typeof v === "string") fields[k] = { stringValue: v };
    else if (typeof v === "boolean") fields[k] = { booleanValue: v };
    else if (typeof v === "number") {
      fields[k] = Number.isInteger(v)
        ? { integerValue: String(v) }
        : { doubleValue: v };
    }
  }
  return fields;
}

async function main() {
  const project = "tedberry-1";
  const account = getGlobalDefaultAccount();
  if (!account) throw new Error("Not logged in");
  const options = { project, projectId: project };
  setActiveAccount(options, account);
  await requireAuth(options);

  let items = loadSeedFromAdmin();
  if (!items || !items.length) {
    console.log("Falling back to partial SEED_MENU embedded in script");
    items = SEED_MENU;
  }
  console.log(`Seeding ${items.length} menu items…`);

  const client = new Client({
    urlPrefix: "https://firestore.googleapis.com",
    auth: true,
  });

  // Check existing menu docs
  const list = await client.get(
    `/v1/projects/${project}/databases/(default)/documents/menu`,
    { headers: { "x-goog-user-project": project } }
  );
  const existing = list.body.documents || [];
  if (existing.length > 0) {
    console.log(
      `Menu already has ${existing.length} document(s). Skipping seed.`
    );
    return;
  }

  let n = 0;
  for (const row of items) {
    const [name, cat, pv, pc, egg] = row;
    const fields = toFirestoreFields({
      name,
      cat,
      pv,
      pc: pc === null || pc === undefined ? null : pc,
      egg: !!egg,
      available: true,
    });
    await client.post(
      `/v1/projects/${project}/databases/(default)/documents/menu`,
      { fields },
      { headers: { "x-goog-user-project": project } }
    );
    n++;
  }
  console.log(`Seeded ${n} Bowlman menu items into Firestore.`);
}

main().catch((e) => {
  console.error("FATAL:", e.message || e);
  process.exit(1);
});
