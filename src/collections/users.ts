import { APIError, type CollectionBeforeOperationHook, type CollectionConfig } from "payload";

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
    const settingUp =
      process.env.NODE_ENV !== "production" &&
      (await req.payload.count({ collection: "users", req })).totalDocs === 0;

    if (!settingUp) {
      throw new APIError("Only one administrator account is allowed.", 403, null, true);
    }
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
  hooks: { beforeOperation: [keepSingleAdministrator] },
  labels: { singular: "Administrator", plural: "Administrators" },
  admin: { useAsTitle: "email", group: "Administration" },
  fields: [],
};
