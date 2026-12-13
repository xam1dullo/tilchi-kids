// Type-only entry point for RPC clients (apps/web). Importing it must never
// pull in server or database runtime code.
export type { AppType } from "./index";
