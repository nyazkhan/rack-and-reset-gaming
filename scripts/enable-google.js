#!/usr/bin/env node
const root =
  require("child_process").execSync("npm root -g").toString().trim() +
  "/firebase-tools/lib";

const { requireAuth } = require(root + "/requireAuth");
const { getGlobalDefaultAccount, setActiveAccount } = require(root + "/auth");
const { Client } = require(root + "/apiv2");
const api = require(root + "/api");

async function main() {
  const project = "tedberry-1";
  const projectNumber = "204715430302";
  const account = getGlobalDefaultAccount();
  if (!account) throw new Error("Not logged in");
  const options = { project, projectId: project };
  setActiveAccount(options, account);
  await requireAuth(options);

  const idClient = new Client({ urlPrefix: api.identityOrigin(), auth: true });

  // List existing default supported IdPs
  try {
    const list = await idClient.get(
      `/admin/v2/projects/${project}/defaultSupportedIdpConfigs`,
      { headers: { "x-goog-user-project": project } }
    );
    console.log(
      "Existing defaultSupportedIdpConfigs:",
      JSON.stringify(
        (list.body.defaultSupportedIdpConfigs || []).map((c) => ({
          name: c.name,
          enabled: c.enabled,
          hasClientId: !!c.clientId,
        })),
        null,
        2
      )
    );
  } catch (e) {
    console.log("List IdPs:", e.message || e);
  }

  // Try to discover OAuth web client via Google API
  // Firebase web clients often appear under oauth2 clients listing
  const clientsToTry = [
    // Google Cloud Client Auth Config API
    {
      urlPrefix: "https://clientauthconfig.googleapis.com",
      path: `/v1/projects/${projectNumber}/clients`,
    },
    {
      urlPrefix: "https://clientauthconfig.googleapis.com",
      path: `/v1/projects/${project}/clients`,
    },
  ];

  let clientId = null;
  let clientSecret = null;

  for (const t of clientsToTry) {
    try {
      const c = new Client({ urlPrefix: t.urlPrefix, auth: true });
      const res = await c.get(t.path, {
        headers: { "x-goog-user-project": project },
      });
      const body = res.body;
      console.log("OAuth clients source ok:", t.path);
      const clients = body.clients || body.items || body.oauthClients || [];
      // Prefer Web clients with secret
      for (const cl of clients) {
        const id = cl.clientId || cl.client_id || cl.name;
        const secret = cl.clientSecret || cl.client_secret || cl.secret;
        const type = cl.type || cl.clientType || cl.applicationType || "";
        console.log(
          "  client:",
          String(id).slice(0, 40) + "...",
          "type=",
          type,
          "hasSecret=",
          !!secret
        );
        if (secret && String(id).includes(".apps.googleusercontent.com")) {
          clientId = id;
          clientSecret = secret;
          break;
        }
      }
      if (clientId) break;
    } catch (e) {
      console.log("OAuth list failed for", t.path, "→", e.message || e);
    }
  }

  // Also try Firebase Management webApps config (won't have secret)
  try {
    const fb = new Client({
      urlPrefix: "https://firebase.googleapis.com",
      auth: true,
    });
    const res = await fb.get(
      `/v1beta1/projects/${project}/webApps/1:204715430302:web:9af2547d68e4d134a7c68f/config`
    );
    console.log(
      "Web app config keys:",
      Object.keys(res.body || {}),
      "oauthClientId present:",
      !!(res.body && (res.body.oauthClientId || res.body.clientId))
    );
    if (res.body.oauthClientId) clientId = clientId || res.body.oauthClientId;
  } catch (e) {
    console.log("Web app config:", e.message || e);
  }

  if (!clientId || !clientSecret) {
    console.log(
      "\nCould not auto-fetch Google OAuth client secret.\n" +
        "Open this and click Enable on Google:\n" +
        "https://console.firebase.google.com/project/tedberry-1/authentication/providers\n"
    );
    return;
  }

  // Create google.com IdP config
  try {
    await idClient.post(
      `/admin/v2/projects/${project}/defaultSupportedIdpConfigs`,
      {
        name: `projects/${project}/defaultSupportedIdpConfigs/google.com`,
        enabled: true,
        clientId,
        clientSecret,
      },
      {
        queryParams: { idpId: "google.com" },
        headers: { "x-goog-user-project": project },
      }
    );
    console.log("Google sign-in ENABLED successfully.");
  } catch (e) {
    if (String(e.message || e).includes("409") || String(e.message || e).includes("ALREADY_EXISTS")) {
      // Patch instead
      await idClient.patch(
        `/admin/v2/projects/${project}/defaultSupportedIdpConfigs/google.com`,
        { enabled: true, clientId, clientSecret },
        {
          queryParams: { updateMask: "enabled,clientId,clientSecret" },
          headers: { "x-goog-user-project": project },
        }
      );
      console.log("Google sign-in UPDATED/ENABLED successfully.");
    } else {
      console.log("Enable Google failed:", e.message || e);
    }
  }
}

main().catch((e) => {
  console.error("FATAL:", e.message || e);
  process.exit(1);
});
