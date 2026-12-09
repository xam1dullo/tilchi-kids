import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "tilchi-kids-web",
		compatibilityDate: "2026-10-20",
		assets: {
			notFoundHandling: "single-page-application",
		},
		domains: [
			"kids.tilchi.uz",
		],
	},
});
