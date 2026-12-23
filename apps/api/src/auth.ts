import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { Context } from "hono";
import { z } from "zod";
import { readStore, type KidsDatabase } from "./db/progress";

export type Bindings = {
  DB: KidsDatabase;
  ENVIRONMENT?: string;
  APP_ORIGIN?: string;
  API_ORIGIN?: string;
  ALLOWED_ORIGINS?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  ADMIN_API_KEY?: string;
  // ponytail: optional so tests/dev run without the binding
  AUTH_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
};

export type Course = "en" | "ru";
export type KidsEnv = {
  Bindings: Bindings;
  Variables: { ownerId: string; progressId: string; signedIn: boolean; course: Course };
};

// Identity and sessions stay attached to the original UUID. Keep English D1
// keys unchanged, so existing progress needs no rewrite on rollout.
export function courseProgressId(ownerId: string, course: Course) {
  return course === "en" ? ownerId : `${ownerId}:ru`;
}
type SessionKind = "guest" | "parent";
type Actor = { owner_id: string; kind: SessionKind };
type AuthContext = Context<KidsEnv>;

const sessionLifetime = { guest: 90 * 86400, parent: 30 * 86400 };
const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const digest = async (value: string) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));

const cookie = (c: AuthContext, name: string) =>
  c.env.ENVIRONMENT === "development" ? `kids_${name}` : `__Host-kids_${name}`;
const options = (c: AuthContext) => {
  const isHttps = c.req.header("x-forwarded-proto") === "https" || c.req.url.startsWith("https://");
  const secure = c.env.ENVIRONMENT !== "development" || isHttps;
  return {
    httpOnly: true,
    secure,
    sameSite: (secure ? "None" : "Lax") as "None" | "Lax",
    path: "/",
  };
};

async function session(c: AuthContext, kind: SessionKind): Promise<Actor | null> {
  const token = getCookie(c, cookie(c, kind));
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  return c.env.DB.prepare(`
    SELECT owner_id, kind FROM kids_sessions
    WHERE token_hash = ? AND kind = ? AND expires_at > ?
      AND (kind = 'parent' OR NOT EXISTS (
        SELECT 1 FROM kids_google_identities AS identity
        WHERE identity.owner_id = kids_sessions.owner_id
      ))
  `)
    .bind(b64(await digest(token)), kind, Date.now())
    .first<Actor>();
}

export async function getActor(c: AuthContext): Promise<Actor | null> {
  return (await session(c, "parent")) ?? (await session(c, "guest"));
}

async function issueSession(c: AuthContext, ownerId: string, kind: SessionKind) {
  const token = random();
  const lifetime = sessionLifetime[kind];
  await c.env.DB.prepare("INSERT INTO kids_sessions (token_hash, owner_id, kind, expires_at) VALUES (?, ?, ?, ?)")
    .bind(b64(await digest(token)), ownerId, kind, Date.now() + lifetime * 1000)
    .run();
  setCookie(c, cookie(c, kind), token, { ...options(c), maxAge: lifetime });
}

function oauthConfig(env: Bindings) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.API_ORIGIN || !env.APP_ORIGIN) return null;
  return {
    id: env.GOOGLE_CLIENT_ID,
    secret: env.GOOGLE_CLIENT_SECRET,
    callback: new URL("/v1/auth/google/callback", env.API_ORIGIN).href,
    appOrigin: env.APP_ORIGIN,
  };
}

// IPv6 clients rotate within their /64, so bucket by prefix.
export function clientKey(ip: string): string {
  if (!ip.includes(":")) return ip;
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped?.[1]) return mapped[1];
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail === undefined ? [] : tail ? tail.split(":") : [];
  const full = tail === undefined ? left : [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  return full
    .slice(0, 4)
    .map((part) => part.replace(/^0+(?=.)/, ""))
    .join(":");
}

export async function ensureSession(c: AuthContext) {
  const actor = await getActor(c);
  if (!actor) {
    // Only new guest sessions write rows; returning visitors and OAuth are never limited.
    const limiter = c.env.AUTH_LIMITER;
    if (limiter) {
      const { success } = await limiter.limit({ key: clientKey(c.req.header("CF-Connecting-IP") ?? "unknown") });
      if (!success) return c.json({ error: "rate_limited" }, 429);
    }
    await issueSession(c, crypto.randomUUID(), "guest");
  }
  return c.json({ signedIn: actor?.kind === "parent", googleEnabled: Boolean(oauthConfig(c.env)) });
}

export async function deleteAccount(c: AuthContext) {
  const ownerId = c.get("ownerId");
  const db = c.env.DB;
  const ids = [courseProgressId(ownerId, "en"), courseProgressId(ownerId, "ru")];
  await db.batch([
    db.prepare("DELETE FROM child_word_mastery WHERE owner_id IN (?, ?)").bind(...ids),
    db.prepare("DELETE FROM kids_progress WHERE owner_id IN (?, ?)").bind(...ids),
    db.prepare("DELETE FROM kids_google_identities WHERE owner_id = ?").bind(ownerId),
    db.prepare("DELETE FROM kids_sessions WHERE owner_id = ?").bind(ownerId),
  ]);
  deleteCookie(c, cookie(c, "parent"), options(c));
  deleteCookie(c, cookie(c, "guest"), options(c));
  return c.json({ ok: true });
}

export async function signOut(c: AuthContext) {
  const name = cookie(c, "parent");
  const token = getCookie(c, name);
  if (token && /^[\w-]{43}$/.test(token)) {
    await c.env.DB.prepare("DELETE FROM kids_sessions WHERE token_hash = ? AND kind = 'parent'")
      .bind(b64(await digest(token)))
      .run();
  }
  deleteCookie(c, name, options(c));
  return c.json({ ok: true });
}

export async function startGoogle(c: AuthContext) {
  const config = oauthConfig(c.env);
  if (!config) return c.json({ error: "google_unavailable" }, 503);
  if (await session(c, "parent")) return c.redirect(`${config.appOrigin}/#parent`);
  const state = random();
  const verifier = random();
  const nonce = random();
  const guest = await session(c, "guest");
  setCookie(c, cookie(c, "oauth"), [state, verifier, nonce, guest?.owner_id ?? ""].join("."), {
    ...options(c),
    maxAge: 600,
  });
  const target = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  target.search = new URLSearchParams({
    client_id: config.id,
    redirect_uri: config.callback,
    response_type: "code",
    scope: "openid",
    code_challenge: b64(await digest(verifier)),
    code_challenge_method: "S256",
    state,
    nonce,
    prompt: "select_account",
  }).toString();
  return c.redirect(target.href);
}

const tokenHeader = z.object({ alg: z.literal("RS256"), kid: z.string() });
const tokenClaims = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.string(),
  sub: z.string().min(1).max(255),
  nonce: z.string(),
  exp: z.number(),
  iat: z.number(),
});

async function verifyGoogleToken(token: string, clientId: string, nonce: string) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("invalid token");
  const [head = "", body = "", signature = ""] = parts;
  const header = tokenHeader.parse(JSON.parse(Buffer.from(head, "base64url").toString("utf8")));
  const response = await fetch("https://www.googleapis.com/oauth2/v3/certs", { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("verification unavailable");
  const { keys } = (await response.json()) as { keys: (JsonWebKey & { kid: string })[] };
  const jwk = keys.find((key) => key.kid === header.kid && key.kty === "RSA");
  if (!jwk) throw new Error("invalid key");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, [
    "verify",
  ]);
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    Uint8Array.from(Buffer.from(signature, "base64url")),
    new TextEncoder().encode(`${head}.${body}`),
  );
  if (!valid) throw new Error("invalid signature");
  const claims = tokenClaims.parse(JSON.parse(Buffer.from(body, "base64url").toString("utf8")));
  const now = Date.now() / 1000;
  if (claims.aud !== clientId || claims.nonce !== nonce || claims.exp <= now || claims.iat > now + 60) {
    throw new Error("invalid claims");
  }
  return claims.sub;
}

async function ownerHasSavedProgress(db: KidsDatabase, ownerId: string) {
  const ids = [courseProgressId(ownerId, "en"), courseProgressId(ownerId, "ru")];
  const row = await db
    .prepare(`
      SELECT 1 AS found
      WHERE EXISTS (SELECT 1 FROM kids_progress WHERE owner_id IN (?, ?))
         OR EXISTS (SELECT 1 FROM child_word_mastery WHERE owner_id IN (?, ?))
    `)
    .bind(...ids, ...ids)
    .first<{ found: number }>();
  return Boolean(row);
}

export async function finishGoogle(c: AuthContext) {
  const config = oauthConfig(c.env);
  if (!config) return c.json({ error: "google_unavailable" }, 503);
  const name = cookie(c, "oauth");
  const saved = getCookie(c, name);
  deleteCookie(c, name, options(c));
  const [state, verifier, nonce, guestId] = saved?.split(".") ?? [];
  const code = c.req.query("code");
  const failure = () => c.redirect(`${config.appOrigin}/#parent-login-error`);
  if (!code || code.length > 2048 || !state || !verifier || !nonce || c.req.query("state") !== state) {
    return failure();
  }

  let subject: string;
  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        code,
        client_id: config.id,
        client_secret: config.secret,
        redirect_uri: config.callback,
        grant_type: "authorization_code",
        code_verifier: verifier,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return failure();
    const { id_token } = z.object({ id_token: z.string() }).parse(await response.json());
    subject = await verifyGoogleToken(id_token, config.id, nonce);
  } catch {
    return failure();
  }

  const guest = await session(c, "guest");
  const ownerId = guest && guest.owner_id === guestId ? guest.owner_id : crypto.randomUUID();
  const db = c.env.DB;
  const ownerFor = () =>
    db
      .prepare("SELECT owner_id FROM kids_google_identities WHERE subject = ?")
      .bind(subject)
      .first<{ owner_id: string }>();
  await db
    .prepare("INSERT OR IGNORE INTO kids_google_identities (subject, owner_id) VALUES (?, ?)")
    .bind(subject, ownerId)
    .run();
  let identity = await ownerFor();
  if (!identity) {
    // Another login claimed this guest profile first.
    await db
      .prepare("INSERT OR IGNORE INTO kids_google_identities (subject, owner_id) VALUES (?, ?)")
      .bind(subject, crypto.randomUUID())
      .run();
    identity = await ownerFor();
  }
  if (!identity) return failure();
  // A returning Google account with no saved progress can take this device's
  // guest progress. If both sides already have progress, leave the account as-is
  // so two children's records are not merged silently.
  if (
    guest &&
    guest.owner_id === guestId &&
    identity.owner_id !== guest.owner_id &&
    (await ownerHasSavedProgress(db, guest.owner_id)) &&
    !(await ownerHasSavedProgress(db, identity.owner_id))
  ) {
    await db
      .prepare("UPDATE kids_google_identities SET owner_id = ? WHERE subject = ? AND owner_id = ?")
      .bind(guest.owner_id, subject, identity.owner_id)
      .run();
    identity = (await ownerFor()) ?? identity;
  }
  await issueSession(c, identity.owner_id, "parent");
  if (guest?.owner_id === identity.owner_id) deleteCookie(c, cookie(c, "guest"), options(c));
  const bothHaveProgress =
    guest &&
    guest.owner_id === guestId &&
    identity.owner_id !== guest.owner_id &&
    (await ownerHasSavedProgress(db, guest.owner_id)) &&
    (await ownerHasSavedProgress(db, identity.owner_id));
  if (bothHaveProgress && guest) {
    setCookie(c, cookie(c, "progress_choice"), guest.owner_id, { ...options(c), maxAge: 7 * 86400 });
    return c.redirect(`${config.appOrigin}/#parent-progress-choice`);
  }
  deleteCookie(c, cookie(c, "progress_choice"), options(c));
  return c.redirect(`${config.appOrigin}/#parent`);
}

const ownerIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function pendingProgressChoice(c: AuthContext) {
  const parent = await session(c, "parent");
  const guest = await session(c, "guest");
  const pendingGuest = getCookie(c, cookie(c, "progress_choice"));
  if (!parent || !guest || !pendingGuest || !ownerIdPattern.test(pendingGuest)) return null;
  if (guest.owner_id !== pendingGuest || parent.owner_id === guest.owner_id) return null;
  if (!(await ownerHasSavedProgress(c.env.DB, guest.owner_id))) return null;
  if (!(await ownerHasSavedProgress(c.env.DB, parent.owner_id))) return null;
  return { parent, guest };
}

async function progressSummary(db: KidsDatabase, ownerId: string) {
  const summary = async (course: Course) => {
    const profile = (await readStore(db, courseProgressId(ownerId, course))).getPath(courseProgressId(ownerId, course))
      .profile;
    return { xp: profile.xp, lessons: profile.completedLessonIds.length };
  };
  return { en: await summary("en"), ru: await summary("ru") };
}

export async function getProgressChoice(c: AuthContext) {
  const pending = await pendingProgressChoice(c);
  if (!pending) return c.json({ pending: false });
  return c.json({
    pending: true,
    account: await progressSummary(c.env.DB, pending.parent.owner_id),
    guest: await progressSummary(c.env.DB, pending.guest.owner_id),
  });
}

export async function resolveProgressChoice(c: AuthContext) {
  const pending = await pendingProgressChoice(c);
  if (!pending) return c.json({ error: "choice_unavailable" }, 409);
  const body = await c.req.json().catch(() => null);
  const keep = body && typeof body === "object" ? (body as { keep?: unknown }).keep : undefined;
  if (keep !== "account" && keep !== "guest") return c.json({ error: "invalid_payload" }, 400);

  if (keep === "guest") {
    const moved = await c.env.DB.prepare(
      "UPDATE kids_google_identities SET owner_id = ? WHERE owner_id = ?",
    )
      .bind(pending.guest.owner_id, pending.parent.owner_id)
      .run();
    if (!moved.meta.changes) return c.json({ error: "choice_unavailable" }, 409);
    const parentToken = getCookie(c, cookie(c, "parent"));
    if (parentToken && /^[\w-]{43}$/.test(parentToken)) {
      await c.env.DB.prepare("DELETE FROM kids_sessions WHERE token_hash = ? AND kind = 'parent'")
        .bind(b64(await digest(parentToken)))
        .run();
    }
    await issueSession(c, pending.guest.owner_id, "parent");
    deleteCookie(c, cookie(c, "guest"), options(c));
  }
  deleteCookie(c, cookie(c, "progress_choice"), options(c));
  return c.json({ ok: true, keep });
}
