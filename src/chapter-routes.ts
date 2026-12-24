/** Shared by the reader, navigation and static production build. */
export const READ_PATH = "/readmode";
export const CHAPTERS = [
	{ title: "About Me", slug: "about-me", pages: "1-3", firstPage: 1 },
	{ title: "LIFE", slug: "life", pages: "4-11", firstPage: 4 },
	{ title: "Portfolio", slug: "portfolio", pages: "11-18", firstPage: 11 },
	{ title: "Social Media", slug: "social-media", pages: "19-26", firstPage: 19 },
	{ title: "EDU & EXP", slug: "edu-exp", pages: "27-34", firstPage: 27 },
	{ title: "Contact", slug: "contact", pages: "35-43", firstPage: 35 },
] as const;
export type Chapter = (typeof CHAPTERS)[number];
export const chapterPath = (chapter: Chapter) => READ_PATH + "/" + chapter.slug + "/";
export const chapterFromPath = (path = window.location.pathname) =>
	CHAPTERS.find(chapter => path.replace(/\/$/, "") === chapterPath(chapter).replace(/\/$/, ""));
export const isReaderPath = (path = window.location.pathname) =>
	path.replace(/\/$/, "") === READ_PATH || Boolean(chapterFromPath(path));
export function syncChapterUrl(chapter: Chapter) {
	if (isReaderPath()) window.history.replaceState(null, "", chapterPath(chapter));
}
