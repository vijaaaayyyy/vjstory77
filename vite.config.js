import { defineConfig } from "vite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { CHAPTERS } from "./src/chapter-routes.ts";

// Emit real static entry points so refreshing or sharing a chapter URL works
// even on a host without single-page application rewrite rules.
function staticReaderRoutes() {
	let outputDirectory;
	return {
		name: "static-reader-routes",
		apply: "build",
		configResolved(config) {
			outputDirectory = resolve(config.root, config.build.outDir);
		},
		closeBundle() {
			const html = readFileSync(resolve(outputDirectory, "index.html"), "utf8");
			for (const route of ["readmode", ...CHAPTERS.map(chapter => "readmode/" + chapter.slug)]) {
				const directory = resolve(outputDirectory, route);
				mkdirSync(directory, { recursive: true });
				writeFileSync(resolve(directory, "index.html"), html);
			}
		},
	};
}
export default defineConfig({
	plugins: [staticReaderRoutes()],
	server: { host: "0.0.0.0" },
});
