import { bindings, defineConfig } from "cf/config";

/**
 * Wrangler environments are selected through ctx.mode and the cf --mode flag.
 * @see https://developers.cloudflare.com/workers/wrangler/environments/
 */

/**
 * This migration needs manual work. Resolve every TODO in this file, then remove the error below.
 */
/**
 * TODO(@cloudflare): cf migrate: d1_databases.0: The options `migrations_dir` at `d1_databases.0` require manual migration.
 */
/**
 * TODO(@cloudflare): cf migrate: env.dev.d1_databases.0: The options `migrations_dir` at `env.dev.d1_databases.0` require manual migration.
 */
throw new Error("Migration incomplete. Resolve every cf migrate TODO in `cloudflare.config.ts`.");

export default defineConfig((ctx) => {
	switch (ctx.mode) {
		case "dev": {
			return {
				worker: {
					name: "tilchi-kids-api-dev",
					compatibilityDate: "2026-10-20",
					compatibilityFlags: [
						"nodejs_compat",
					],
					entrypoint: "src/index.ts",
					env: {
						ENVIRONMENT: bindings.text("development"),
						ALLOWED_ORIGINS: bindings.text("http://localhost:5176,http://127.0.0.1:5176"),
						APP_ORIGIN: bindings.text("http://localhost:5176"),
						API_ORIGIN: bindings.text("http://localhost:8789"),
						DB: bindings.d1({
							name: "tilchi-kids-progress-dev",
							id: "00000000-0000-4000-8000-000000000001",
						}),
					},
					/**
					 * TODO(@cloudflare): cf migrate: The options `migrations_dir` at `env.dev.d1_databases.0` require manual migration.
					 */
				},
			};
		}
		default: {
			return {
				worker: {
					name: "tilchi-kids-api",
					compatibilityDate: "2026-10-20",
					compatibilityFlags: [
						"nodejs_compat",
					],
					entrypoint: "src/index.ts",
					domains: [
						"api.kids.tilchi.uz",
					],
					env: {
						ENVIRONMENT: bindings.text("production"),
						ALLOWED_ORIGINS: bindings.text("https://kids.tilchi.uz"),
						APP_ORIGIN: bindings.text("https://kids.tilchi.uz"),
						API_ORIGIN: bindings.text("https://api.kids.tilchi.uz"),
						DB: bindings.d1({
							name: "tilchi-kids-progress",
							id: "41363b7b-3ce9-45a5-ad5f-b55436855a2e",
						}),
					},
					/**
					 * TODO(@cloudflare): cf migrate: The options `migrations_dir` at `d1_databases.0` require manual migration.
					 */
				},
			};
		}
	}
});
