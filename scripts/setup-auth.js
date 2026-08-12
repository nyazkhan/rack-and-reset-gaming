#!/usr/bin/env node
/**
 * Adds Hosting domains to Firebase Auth authorized domains,
 * and attempts to enable the Google sign-in provider.
 */
const root =
  require("child_process").execSync("npm root -g").toString().trim() +
  "/firebase-tools/lib";

const { requireAuth } = require(root + "/requireAuth");
const { getGlobalDefaultAccount, setActiveAccount } = require(root + "/auth");
const { getAuthDomains, updateAuthDomains } = require(root + "/gcp/auth");
const { Client } = require(root + "/apiv2");
const api = require(root + "/api");

async function main() {
  const project = "tedberry-1";
  const account = getGlobalDefaultAccount();
  if (!account) {
    throw new Error("Not logged in. Run: firebase login");
  }

  const options = { project, projectId: project };
  setActiveAccount(options, account);
  await requireAuth(options);

  // --- Authorized domains ---
  let domains = await getAuthDomains(project);
  console.log("Current authorized domains:", domains.join(", "));

  const needed = ["tedberry-1.web.app", "tedberry-1.firebaseapp.com"];
  const set = new Set(domains || []);
  let changed = false;
  for (const d of needed) {
    if (!set.has(d)) {
      set.add(d);
      changed = true;
    }
  }
  if (changed) {
    domains = await updateAuthDomains(project, Array.from(set));
    console.log("Updated authorized domains:", domains.join(", "));
  } else {
    console.log("Hosting domains already authorized.");
  }

  // --- Google sign-in ---
  const client = new Client({ urlPrefix: api.identityOrigin(), auth: true });
  const getRes = await client.get(`/admin/v2/projects/${project}/config`, {
    headers: { "x-goog-user-project": project },
  });
  const cfg = getRes.body;

  const existing = cfg.idpConfigs || [];
  const summary = existing.map((p) => ({
    provider: p.providerId || p.provider || p.name,
    enabled: p.enabled,
  }));
  console.log("Current IdP configs:", JSON.stringify(summary));

  const googleIdx = existing.findIndex(
    (p) =>
      (p.providerId || p.provider || "") === "google.com" ||
      String(p.name || "").includes("google.com")
  );

  if (googleIdx >= 0 && existing[googleIdx].enabled) {
    console.log("Google sign-in already enabled.");
    return;
  }

  if (googleIdx >= 0) {
    existing[googleIdx] = { ...existing[googleIdx], enabled: true };
  } else {
    existing.push({ providerId: "google.com", enabled: true });
  }

  try {
    const patchRes = await client.patch(
      `/admin/v2/projects/${project}/config`,
      { idpConfigs: existing },
      {
        queryParams: { updateMask: "idpConfigs" },
        headers: { "x-goog-user-project": project },
      }
    );
    const after = (patchRes.body.idpConfigs || []).map((p) => ({
      provider: p.providerId || p.provider,
      enabled: p.enabled,
    }));
    console.log("Google sign-in update result:", JSON.stringify(after));
  } catch (e) {
    console.log("Google IdP API update failed:", e.message || String(e));
    console.log(
      "Enable manually: https://console.firebase.google.com/project/tedberry-1/authentication/providers"
    );
  }
}

main().catch((e) => {
  console.error("FATAL:", e.message || e);
  process.exit(1);
});
