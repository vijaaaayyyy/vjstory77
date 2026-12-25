import { CHAT_BEATS, chatBeatEnter, chatCursor } from "./chat-scroll";

describe("chat scroll conversation", () => {
	it("maps scroll progress onto every beat", () => {
		expect(chatCursor(0, CHAT_BEATS.length)).toBe(0);
		expect(chatCursor(1, CHAT_BEATS.length)).toBe(CHAT_BEATS.length + 1);
		expect(chatBeatEnter(chatCursor(0, CHAT_BEATS.length), 1)).toBe(0);
		expect(chatBeatEnter(chatCursor(1, CHAT_BEATS.length), CHAT_BEATS.length)).toBe(1);
	});

	it("explains the portfolio topics in a real conversation", () => {
		const transcript = CHAT_BEATS.map(beat => beat.text).join(" ");
		for (const topic of [
			"Vijay",
			"quantum software engineer",
			"Cricket Review",
			"bubble-sort",
			"four-bit",
			"Six chapters",
			"Full screen reader",
			"No. The prompt",
		]) {
			expect(transcript).toContain(topic);
		}
		expect(CHAT_BEATS.some(beat => beat.role === "user")).toBe(true);
		expect(CHAT_BEATS.some(beat => beat.role === "ai")).toBe(true);
	});
});
