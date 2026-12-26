import { answerFor, FALLBACK_ANSWER, TOPICS } from "./socialbook-story";

const topic = (id: string) => TOPICS.find(entry => entry.id === id)!.answer;

describe("answerFor", () => {
	it("matches identity, work and study questions", () => {
		expect(answerFor("Who is Vijay?")).toBe(topic("who"));
		expect(answerFor("what are you building right now?")).toBe(topic("now"));
		expect(answerFor("Where do you study?")).toBe(topic("study"));
	});

	it("matches projects and contact questions", () => {
		expect(answerFor("What have you built?")).toBe(topic("built"));
		expect(answerFor("Tell me about BloodLink")).toBe(topic("bloodlink"));
		expect(answerFor("How can I reach you?")).toBe(topic("contact"));
	});

	it("does not treat 'hi' inside another word as a greeting", () => {
		expect(answerFor("What is this website?")).toBe(topic("socialbook"));
		expect(answerFor("hi")).toBe(topic("greeting"));
	});

	it("falls back for unrelated questions", () => {
		expect(answerFor("What is the weather on Mars?")).toBe(FALLBACK_ANSWER);
	});
});
