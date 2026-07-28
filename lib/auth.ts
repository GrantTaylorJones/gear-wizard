// Auth shim.
//
// In production on Azure App Service, Easy Auth injects a base64-encoded JSON
// header called `x-ms-client-principal` on every authenticated request. That
// blob contains the user's stable identity (typically an OID / sub claim).
//
// Locally we bypass all of that and use DEV_USER_ID from .env so the app is
// usable without wiring up an identity provider. If DEV_USER_ID is unset in
// prod, every request will fail authentication — that's intentional.
import { headers } from "next/headers";

type ClientPrincipal = {
  userId?: string;
  userDetails?: string;
  claims?: Array<{ typ: string; val: string }>;
};

/**
 * Returns the current user's id. Every gear/activity query must scope by this.
 * Throws when there is no identity — callers should let that bubble up as a
 * 401 (see `unauthorized()` below for a helper).
 */
export async function getUserId(): Promise<string> {
  // In dev, trust DEV_USER_ID. It's set from .env; nothing else can spoof it.
  if (process.env.NODE_ENV !== "production" && process.env.DEV_USER_ID) {
    return process.env.DEV_USER_ID;
  }

  const h = await headers();
  const principalHeader = h.get("x-ms-client-principal");
  if (!principalHeader) {
    throw new UnauthorizedError("Missing x-ms-client-principal header");
  }

  let principal: ClientPrincipal;
  try {
    const decoded = Buffer.from(principalHeader, "base64").toString("utf8");
    principal = JSON.parse(decoded) as ClientPrincipal;
  } catch {
    throw new UnauthorizedError("Malformed x-ms-client-principal header");
  }

  // Prefer the stable object-id claim over the loose `userId` field.
  const oid = principal.claims?.find(
    (c) =>
      c.typ === "http://schemas.microsoft.com/identity/claims/objectidentifier",
  )?.val;
  const userId = oid ?? principal.userId;
  if (!userId) {
    throw new UnauthorizedError("Client principal has no user id");
  }
  return userId;
}

export class UnauthorizedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedError";
  }
}