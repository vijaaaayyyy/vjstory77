export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; html: string };

/**
 * The scripted opening conversation. Keep answers to two or three short lines:
 * they are the quick tour of the diary, not the whole thing.
 */
export const SCRIPTED: ChatMessage[] = [
	{ role: "user", html: "Hey — who are you?" },
	{
		role: "assistant",
		html: "<p>I&apos;m Vijay — vj for short — a builder from India studying at Amity University Bengaluru. My focus is quantum software engineering, mostly Python and C++, with a soft spot for web experiments like this one.</p>",
	},
	{ role: "user", html: "What are you working on right now?" },
	{
		role: "assistant",
		html: "<p>Most days split between university and my own builds: quantum computing fundamentals, data structures and algorithms, and whatever project has my attention. I&apos;d rather ship small things, learn from them, and keep going than wait for a perfect idea.</p>",
	},
	{ role: "user", html: "What have you built?" },
	{
		role: "assistant",
		html: "<p>BloodLink and the BloodLink app for hyperlocal blood-donor matching, Seek at stack2set.me, a live Cricket DRS for box cricket, hackMATCH, and this SocialBook site. Each one started as a question I wanted to answer with code.</p>",
	},
	{ role: "user", html: "What does your stack look like?" },
	{
		role: "assistant",
		html: "<p>Python and C++ for problem solving and quantum work; TypeScript, JavaScript, HTML and CSS on the web. I build in the browser with Three.js, GSAP and Vite — the 3D book behind this chat is Three.js — and everything lives on GitHub.</p>",
	},
	{ role: "user", html: "What's university like?" },
	{
		role: "assistant",
		html: "<p>I&apos;m at Amity University Bengaluru. It&apos;s where the fundamentals come from — data structures, algorithms, software engineering — and BloodLink actually began there as a group project for a Software Configuration Management course.</p>",
	},
	{ role: "user", html: "And the diary?" },
	{
		role: "assistant",
		html: "<p>It&apos;s <em>Hope on Him — The Social Diary of a Young Man</em>: six chapters and 43 pages about my life, work, education and contact. It&apos;s the long version of this chat, and it opens just after the last message.</p>",
	},
	{ role: "user", html: "Why a book instead of a normal portfolio?" },
	{
		role: "assistant",
		html: "<p>A portfolio lists things; a diary keeps them in order — messy parts included. The chat is the quick tour, and the book is where the detail lives. Scroll a little more and it swings in.</p>",
	},
];

export type Topic = { id: string; keywords: string[]; answer: string };

export const TOPICS: Topic[] = [
	{
		id: "who",
		keywords: [
			"who is vijay",
			"who are you",
			"about vijay",
			"about you",
			"your name",
			"introduce yourself",
			"introduction",
			"who is this",
		],
		answer:
			"<p>Vijay — friends call me vj — from India, studying at Amity University Bengaluru. I work on quantum software engineering with Python and C++, and I build small web experiments when an idea sticks. This site is my story told as a chat.</p>",
	},
	{
		id: "now",
		keywords: [
			"what are you doing",
			"what do you do",
			"working on",
			"right now",
			"currently",
			"nowadays",
			"current work",
			"what are you building",
			"building these days",
			"busy",
		],
		answer:
			"<p>Right now it&apos;s university plus building: quantum computing fundamentals, Python and C++, data structures and algorithms, and shipping side projects end to end. I learn best by making things and then figuring out what I got wrong.</p>",
	},
	{
		id: "built",
		keywords: [
			"what have you built",
			"what did you build",
			"what have you made",
			"what did you make",
			"projects",
			"project",
			"portfolio",
			"your work",
			"things you built",
			"apps you built",
			"shipped",
		],
		answer:
			"<p>Recent builds: <strong>BloodLink</strong> and the BloodLink app for hyperlocal blood-donor matching, <strong>Seek</strong> at stack2set.me, a live <strong>Cricket DRS</strong> for box cricket, <strong>hackMATCH</strong>, and this SocialBook site. Ask me about any one of them and I&apos;ll go a level deeper.</p>",
	},
	{
		id: "bloodlink",
		keywords: ["bloodlink", "blood link", "blood donor", "donor", "blood donation", "scm course"],
		answer:
			"<p><strong>BloodLink</strong> is a hyperlocal blood-donor matching platform — it connects people who need blood with nearby donors instead of broadcasting a message and hoping. It started as a group project for my Software Configuration Management course at Amity University Bengaluru, and the app version adds a clean dark and light mode.</p>",
	},
	{
		id: "seek",
		keywords: ["seek", "stack2set", "stack 2 set"],
		answer:
			"<p><strong>Seek</strong> lives at stack2set.me — a product I&apos;ve been building and iterating on across TypeScript, JavaScript and Python. It&apos;s the project where I get to practise product thinking, not just code.</p>",
	},
	{
		id: "cricket",
		keywords: ["cricket", "drs", "umpire", "review system", "box cricket"],
		answer:
			"<p><strong>Cricket DRS</strong> is a live Decision Review System for local and box cricket — third umpire style reviews for games that never get a broadcast crew. It&apos;s a small HTML build and one of my favourite weekend ideas.</p>",
	},
	{
		id: "hackmatch",
		keywords: ["hackmatch", "hack match", "hackathon"],
		answer:
			"<p><strong>hackMATCH</strong> is a TypeScript build aimed at connecting people around hackathons — finding the right teammates and ideas. It&apos;s early, but it&apos;s the kind of tool I wanted for myself.</p>",
	},
	{
		id: "socialbook",
		keywords: ["socialbook", "this website", "this site", "vjstory", "vj story", "this chat"],
		answer:
			"<p>SocialBook is this site: my portfolio told as a conversation that opens into a 3D diary built with Three.js, GSAP, TypeScript and Vite. The chat covers the essentials; scroll to the end and the book swings in for the full story.</p>",
	},
	{
		id: "skills",
		keywords: [
			"stack",
			"skills",
			"tech stack",
			"technology",
			"languages",
			"tools",
			"framework",
			"technologies",
			"what do you code in",
			"what language",
		],
		answer:
			"<p>Python and C++ for quantum work and problem solving; TypeScript, JavaScript, HTML and CSS for the web. On the front end I use Three.js, GSAP and Vite, and I keep everything versioned on GitHub. My interests also cover data structures, algorithms and emerging tech.</p>",
	},
	{
		id: "python",
		keywords: ["python", "c++", "cpp", "coding", "programming", "programmer", "developer", "engineer"],
		answer:
			"<p>Python is home for quick experiments and quantum tooling; C++ is where I go for performance and understanding how things work underneath. Most days I&apos;m in one of the two, usually with a data-structures problem on the side.</p>",
	},
	{
		id: "quantum",
		keywords: ["quantum", "qubit", "qubits", "qiskit", "quantum computing", "quantum software"],
		answer:
			"<p>Quantum software engineering is my main focus: qubits, circuits and the maths underneath, explored with Python. I&apos;m early in that journey, so I build small experiments and write down what I learn instead of making big claims. The diary&apos;s About Me chapter goes into how I got started.</p>",
	},
	{
		id: "study",
		keywords: [
			"study",
			"studying",
			"student",
			"college",
			"university",
			"education",
			"course",
			"amity",
			"degree",
			"semester",
			"branch",
			"major",
			"school",
		],
		answer:
			"<p>I&apos;m a student at Amity University Bengaluru. Coursework gives me the fundamentals — data structures, algorithms, software engineering — and BloodLink grew out of a Software Configuration Management group project there. Education and experience details live in the diary&apos;s Edu &amp; Exp chapter.</p>",
	},
	{
		id: "contact",
		keywords: [
			"contact",
			"reach",
			"email",
			"mail",
			"linkedin",
			"twitter",
			"github",
			"hire",
			"connect",
			"collaborate",
			"collab",
			"dm",
			"social",
			"follow",
		],
		answer:
			"<p>The easiest places are GitHub — <strong>github.com/vijaaaayyyy</strong> — and X, where I&apos;m <strong>@vijayyyyy_7</strong>. Email and LinkedIn aren&apos;t printed in the chat yet; the Contact chapter of the diary has the links as they go live. For a project or a quantum question, GitHub issues or a DM both work.</p>",
	},
	{
		id: "diary",
		keywords: [
			"diary",
			"book",
			"chapter",
			"chapters",
			"hope on him",
			"pages",
			"readmode",
			"read mode",
			"open the book",
		],
		answer:
			"<p>The diary is <em>Hope on Him — The Social Diary of a Young Man</em>: six chapters — About Me, Life, Portfolio, Social Media, Edu &amp; Exp and Contact — across 43 turnable pages. Scroll to the end of this chat and it swings in, or tap <strong>Open the diary</strong> in the top bar. From inside the book, use <strong>Back to chat</strong> to return here.</p>",
	},
	{
		id: "location",
		keywords: [
			"where are you",
			"where do you live",
			"where you from",
			"location",
			"which city",
			"hometown",
			"country",
			"india",
			"bengaluru",
			"bangalore",
		],
		answer:
			"<p>I&apos;m based in India, and university takes me to Bengaluru. The Life chapter of the diary covers home and the places in between.</p>",
	},
	{
		id: "life",
		keywords: [
			"life",
			"hobby",
			"hobbies",
			"free time",
			"fun",
			"family",
			"friends",
			"outside code",
			"music",
			"movies",
			"books you read",
		],
		answer:
			"<p>Outside code it&apos;s the ordinary things — friends, family, cricket, and whatever I&apos;m curious about that week. The Life chapter is the honest version, written as a diary instead of a bio.</p>",
	},
	{
		id: "philosophy",
		keywords: ["philosophy", "motto", "why do you build", "your quote", "believe in", "principle", "advice"],
		answer:
			"<p>Learn continuously. Build creatively. Stay curious.</p><p>That&apos;s the short version: I treat every project as a chapter, and the point is to keep writing rather than to arrive.</p>",
	},
	{
		id: "thanks",
		keywords: ["thanks", "thank you", "thank u", "thx", "appreciate", "nice", "cool", "awesome", "great", "love it"],
		answer:
			"<p>Glad you liked it. GitHub is the best place to find me — and the diary is only one scroll away if you want the longer story.</p>",
	},
	{
		id: "greeting",
		keywords: ["hi", "hello", "hey", "yo", "namaste", "hola", "good morning", "good evening", "good afternoon"],
		answer:
			"<p>Hey — good to see you. Ask me anything about my work, projects or studies, or scroll on and the chat takes over the screen.</p>",
	},
];

export const FALLBACK_ANSWER =
	"<p>I only know what&apos;s on the site so far — try &ldquo;who is Vijay&rdquo;, &ldquo;what have you built&rdquo;, &ldquo;what are you studying&rdquo;, or &ldquo;how do I reach you&rdquo;. The diary fills in the rest.</p>";

export const QUICK_QUESTIONS = [
	"Who is Vijay?",
	"What have you built?",
	"What are you studying?",
	"How do I reach you?",
];

const normalize = (value: string) =>
	` ${value
		.toLowerCase()
		.replace(/[^\p{L}\p{N}+#.]+/gu, " ")
		.trim()} `;

/**
 * Picks the topic whose keywords best match the visitor's question.
 * Word-boundary matching keeps short triggers like "hi" from firing on "this".
 */
export function answerFor(question: string): string {
	const query = normalize(question);
	if (query.trim().length < 2) return FALLBACK_ANSWER;

	let best: Topic | null = null;
	let bestScore = 0;
	for (const topic of TOPICS) {
		let score = 0;
		for (const keyword of topic.keywords) {
			const needle = normalize(keyword).trim();
			if (needle && query.includes(` ${needle} `)) score += needle.length;
		}
		if (score > bestScore) {
			best = topic;
			bestScore = score;
		}
	}
	return best ? best.answer : FALLBACK_ANSWER;
}
