import { defineConfig } from "vite";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
				for (const route of ["socialbook", "readmode", ...CHAPTERS.map(chapter => "readmode/" + chapter.slug)]) {
				const directory = resolve(outputDirectory, route);
				mkdirSync(directory, { recursive: true });
				writeFileSync(resolve(directory, "index.html"), html);
			}
		},
	};
}
function customNotFound() {
		const known = new Set(["/", "/index.html", "/credits", "/portfolio", "/resume", "/socialbook", "/readmode", ...CHAPTERS.map(chapter => "/readmode/" + chapter.slug)]);
	const install = (server, directory) => {
		server.middlewares.use((req, res, next) => {
			const path = new URL(req.url ?? "/", "http://localhost").pathname;
			const normalized = path.replace(/\/$/, "") || "/";
			if (!req.headers.accept?.includes("text/html") || known.has(normalized) || path.includes(".") || existsSync(resolve(directory, "." + path))) return next();
			res.statusCode = 404;
			res.setHeader("content-type", "text/html; charset=utf-8");
			res.end(readFileSync(resolve(directory, "404.html"), "utf8"));
		});
	};
	return {
		name: "custom-404",
		configureServer(server) { install(server, resolve(server.config.root, "public")); },
		configurePreviewServer(server) { install(server, resolve(server.config.root, server.config.build.outDir)); },
	};
}
export default defineConfig({
	build: {
		rollupOptions: {
			input: { home: resolve("index.html"), credits: resolve("credits/index.html"), portfolio: resolve("portfolio/index.html"), resume: resolve("resume/index.html") },
		},
	},
	plugins: [staticReaderRoutes(), customNotFound()],
	server: { host: "0.0.0.0" },
});
