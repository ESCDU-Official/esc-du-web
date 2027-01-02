import { APIError, type CollectionBeforeOperationHook, type CollectionConfig, type PayloadRequest } from "payload";

const SETUP_LOCK = "000000000000000000000001";

/**
 * True when there is no account yet, for this transaction only.
 *
 * Two simultaneous setups could each see an empty database. So both must first
 * write the same small record: MongoDB lets one transaction do that and makes
 * the other fail, together with the account it was creating. The record sits in
 * Payload's own key-value collection and is written only during this setup.
 */
async function claimEmptyDatabase(req: PayloadRequest) {
  const { db } = req.payload;
  const transaction = await req.transactionID;
  const session = transaction ? db.sessions[transaction] : undefined;
  if (!session?.inTransaction()) {
    throw new APIError("The database must support transactions to create the administrator.", 503, null, true);
  }
  // Payload's `count` is refused by MongoDB inside a transaction, so look for one account instead.
  const empty = async () => !(await db.findOne({ collection: "users", req, where: {} }));
  if (!(await empty())) return false;

  try {
    await db.collections["payload-kv"].updateOne(
      { _id: SETUP_LOCK },
      { $set: { key: "administrator-setup", data: { attempt: crypto.randomUUID() } } },
      { session, upsert: true },
    );
  } catch (err) {
    const { code, errorLabels } = err as { code?: number; errorLabels?: string[] };
    if (code !== 11000 && !errorLabels?.includes("TransientTransactionError")) throw err;
    throw new APIError("Another setup is in progress. Wait a moment, then reload this page.", 409, null, true);
  }
  return true;
}

/**
 * Keeps the system at exactly one administrator.
 *
 * Access rules alone are not enough: Payload's Local API and its
 * /first-register endpoint both skip them. This hook runs for every create and
 * delete, including those, and refuses by default.
 *
 * The only exception is setting up an empty database outside production. In
 * production even an empty database is refused, so that a wrong DATABASE_URI
 * can never let a visitor claim the admin.
 */
const keepSingleAdministrator: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation === "delete") {
    throw new APIError("The administrator account cannot be deleted.", 403, null, true);
  }

  if (operation === "create") {
    const settingUp = process.env.NODE_ENV !== "production" && (await claimEmptyDatabase(req));

    if (!settingUp) {
      throw new APIError("Only one administrator account is allowed.", 403, null, true);
    }
  }

  return args;
};

/**
 * Without an email service Payload would still say that an email was sent, and
 * write the address of the administrator into the server's log. So "Forgot
 * password" says the truth instead, the same for every address. The password is
 * then set with `npm run admin:password`. Once an email service is configured
 * in payload.config.ts, this steps aside by itself, and the three texts about
 * it there have to go.
 */
const recoverOnlyByEmail: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation === "forgotPassword" && req.payload.email.name === "console") {
    throw new APIError("This website cannot send emails, so no message was sent. Whoever looks after the website can set a new password: see “A forgotten password” in its deployment guide.", 403, null, true);
  }
  return args;
};

// The one collection Payload needs for signing in to /admin.
// Email and password fields come from `auth`. There are no roles: Payload's
// default rules let the signed-in administrator read and update the account,
// and nobody else.
export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    // Sign-in cookies travel over HTTPS only in production. Local development uses
    // plain http://localhost. Payload keeps its other cookie defaults.
    cookies: { secure: process.env.NODE_ENV === "production" },
  },
  access: {
    // These also remove the matching buttons from the admin.
    create: () => false,
    delete: () => false,
  },
  disableDuplicate: true,
  hooks: { beforeOperation: [keepSingleAdministrator, recoverOnlyByEmail] },
  labels: { singular: "Administrator", plural: "Administrators" },
  // Not in the menu: there is one account, and the menu leads to it by “Your account”.
  admin: { useAsTitle: "email", defaultColumns: ["email", "updatedAt", "createdAt"], group: false, hideAPIURL: true },
  fields: [{ name: "help", type: "ui", admin: { components: { Field: "/admin/account-help#AccountHelp" }, disableListColumn: true } }],
};
