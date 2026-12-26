export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; html: string };

/** Shared obfuscated contact link (same source as the diary's E-Mail hotspot). */
export const contactHref = () =>
	atob(
		"=02bj5SZsBXbhhXZAxWah1WZtIXdvlnOvRHbpFWb"
			.split("")
			.reverse()
			.join(""),
	);

/** Plain text for placeholders / typewriter previews, safe outside the DOM. */
export const plainText = (html: string) =>
	html
		.replace(/<[^>]*>/g, " ")
		.replace(/&apos;/g, "'")
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&nbsp;/g, " ")
		.replace(/\s+/g, " ")
		.trim();

const shot = (src: string, caption: string) =>
	`<figure class="sb-shot"><img src="${src}" alt="" loading="lazy" decoding="async" /><figcaption>${caption}</figcaption></figure>`;

const shots = (items: [string, string][]) =>
	`<div class="sb-shots">${items.map(([src, caption]) => shot(src, caption)).join("")}</div>`;

const SHOT_IMAGES: Record<string, string> = {
	"A photo of me": "/img/landing/reader.webp",
	BloodLink: "/img/pages/heart.png",
	"BloodLink app": "/img/landing/heart.webp",
	Seek: "/img/landing/magnifier.webp",
	"Seek preview": "/img/landing/magnifier.webp",
	"Cricket DRS": "/img/landing/toys.webp",
	"Campus life": "/img/pages/abstract-people.webp",
	"Diary cover": "/img/landing/cover.webp",
	"Life moments": "/img/landing-blossoms.png",
};

/** Fills the chat's blank photo cards with real project images. */
const withShots = (html: string) =>
	html.replace(
		/<figure class="sb-shot"><figcaption>([^<]+)<\/figcaption><\/figure>/g,
		(_, caption: string) =>
			shot(SHOT_IMAGES[caption] ?? "/img/landing/reader.webp", caption),
	);

/**
 * The scripted opening conversation. Keep answers to two or three short lines:
 * they are the quick tour of the diary, not the whole thing.
 */
const SCRIPTED_RAW: ChatMessage[] = [
	{
		role: "user",
		html:
			'<p>hey! <span class="sb-red">A</span>rt<span class="sb-red">I</span>ficial</p>' +
			'<p>are u gonna cook me ?? and take my place</p>' +
			'<p>hold my files and check it u chck??</p>',
	},
	{
		role: "assistant",
		html:
			'<p>nah, your files are safe with me <i class="sb-star sb-star--blue" aria-hidden="true"></i> not taking your place either. I&apos;m a <em>scripted</em> chat for <mark>Vijay&apos;s</mark> SocialBook — here&apos;s what I checked:</p>' +
			shots([
				["/img/landing/reader.webp", "Me"],
				["/img/landing/cover.webp", "Diary cover"],
				["/img/landing/contents.webp", "Contents"],
			]),
	},
	{ role: "user", html: "What are you working on right now?" },
	{
		role: "assistant",
		html: '<p class="sb-lead">University <i class="sb-star sb-star--orange" aria-hidden="true"></i> plus <em>my own builds.</em></p><p>Quantum computing <mark>fundamentals</mark>, data structures and algorithms, and whatever project has my attention. I&apos;d rather <span class="sb-underline">ship small things</span>, learn from them, and keep going than wait for a <span class="sb-circle">perfect</span> idea.</p>',
	},
	{ role: "user", html: "What have you built?" },
	{
		role: "assistant",
		html: '<p class="sb-lead">Ideas I turned into <mark>real things</mark>.</p><p><strong>BloodLink</strong> and its app for hyperlocal blood-donor matching, <strong>Seek</strong> at stack2set.me, a live <strong>Cricket DRS</strong> for box cricket, <strong>hackMATCH</strong>, and this SocialBook site. Each one started as a <span class="sb-circle">question</span> I wanted to answer with <em>code.</em></p><div class="sb-shots"><figure class="sb-shot"><figcaption>BloodLink</figcaption></figure><figure class="sb-shot"><figcaption>Seek</figcaption></figure><figure class="sb-shot"><figcaption>Cricket DRS</figcaption></figure></div>',
	},
	{ role: "user", html: "What does your stack look like?" },
	{
		role: "assistant",
		html: '<p class="sb-lead">Python <i class="sb-star sb-star--green" aria-hidden="true"></i> C++ <i class="sb-star sb-star--orange" aria-hidden="true"></i> <em>the web.</em></p><p>Python and C++ for problem solving and quantum work; TypeScript, JavaScript, HTML and CSS on the web. I build with <mark>Three.js, GSAP and Vite</mark> and everything lives on GitHub.</p><p class="sb-tags"><span>Python</span><span>C++</span><span>TypeScript</span><span>Three.js</span></p>',
	},
	{ role: "user", html: "What's university like?" },
	{
		role: "assistant",
		html: '<p class="sb-lead">Where the <mark>fundamentals</mark> come from.</p><p>At Amity University Bengaluru: data structures, algorithms, software engineering. <em>BloodLink</em> actually began there as a <span class="sb-underline">group project</span> for a Software Configuration Management course.</p><div class="sb-shots"><figure class="sb-shot"><figcaption>Campus life</figcaption></figure></div>',
	},
	{ role: "user", html: "And the diary?" },
	{
		role: "assistant",
		html: '<p class="sb-lead"><em>Hope on Him</em> <i class="sb-star sb-star--blue" aria-hidden="true"></i></p><p><em>The Social Diary of a Young Man</em>: <mark>six chapters</mark> and 43 pages about my life, work, education and contact. It&apos;s the long version of this chat, and it opens just after the last message.</p><div class="sb-shots"><figure class="sb-shot"><figcaption>Diary cover</figcaption></figure></div>',
	},
	{ role: "user", html: "Why a book instead of a normal portfolio?" },
	{
		role: "assistant",
		html: '<p class="sb-lead">A portfolio lists things. A diary <span class="sb-circle">keeps</span> them.</p><p>In order, <span class="sb-underline">messy parts included</span>. The chat is the quick tour, and the book is where the <mark>detail</mark> lives. Scroll a little more and it swings in.</p>',
	},
];

export const SCRIPTED: ChatMessage[] = SCRIPTED_RAW.map(message => ({
	...message,
	html: withShots(message.html),
}));

export type Topic = { id: string; keywords: string[]; answer: string };

const TOPICS_RAW: Topic[] = [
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
			'<p class="sb-lead"><mark>Vijay</mark> <i class="sb-star sb-star--blue" aria-hidden="true"></i> friends call me vj.</p><p>From India, studying at Amity University Bengaluru. I work on <span class="sb-circle">quantum</span> software engineering with Python and C++, and I build small web experiments when an idea sticks. This site is <em>my story told as a chat.</em></p><div class="sb-shots"><figure class="sb-shot"><figcaption>A photo of me</figcaption></figure></div>',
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
			'<p class="sb-lead">University <i class="sb-star sb-star--orange" aria-hidden="true"></i> plus <em>building.</em></p><p>Quantum computing <mark>fundamentals</mark>, Python and C++, data structures and algorithms, and shipping side projects end to end. I learn best by <span class="sb-underline">making things</span> and then figuring out what I got wrong.</p>',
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
			'<p class="sb-lead">Recent <mark>builds</mark> <i class="sb-star sb-star--green" aria-hidden="true"></i></p><p><strong>BloodLink</strong> and the BloodLink app for hyperlocal blood-donor matching, <strong>Seek</strong> at stack2set.me, a live <strong>Cricket DRS</strong> for box cricket, <strong>hackMATCH</strong>, and this SocialBook site. <em>Ask me about any one of them</em> and I&apos;ll go a level deeper.</p><div class="sb-shots"><figure class="sb-shot"><figcaption>BloodLink</figcaption></figure><figure class="sb-shot"><figcaption>Seek</figcaption></figure><figure class="sb-shot"><figcaption>Cricket DRS</figcaption></figure></div>',
	},
	{
		id: "bloodlink",
		keywords: ["bloodlink", "blood link", "blood donor", "donor", "blood donation", "scm course"],
		answer:
			'<p class="sb-lead"><em>BloodLink:</em> donors who are <mark>nearby</mark>.</p><p>A hyperlocal blood-donor matching platform that connects people who need blood with donors close by <span class="sb-underline">instead of broadcasting and hoping</span>. It started as a group project for my Software Configuration Management course, and the app version adds a clean dark and light mode.</p><div class="sb-shots"><figure class="sb-shot"><figcaption>BloodLink app</figcaption></figure></div>',
	},
	{
		id: "seek",
		keywords: ["seek", "stack2set", "stack 2 set"],
		answer:
			'<p class="sb-lead"><em>Seek</em> <i class="sb-star sb-star--blue" aria-hidden="true"></i> at <mark>stack2set.me</mark></p><p>A product I&apos;ve been building and iterating on across TypeScript, JavaScript and Python. It&apos;s where I practise <span class="sb-circle">product</span> thinking, not just code.</p><div class="sb-shots"><figure class="sb-shot"><figcaption>Seek preview</figcaption></figure></div>',
	},
	{
		id: "cricket",
		keywords: ["cricket", "drs", "umpire", "review system", "box cricket"],
		answer:
			'<p class="sb-lead"><em>Cricket DRS:</em> <mark>third umpire</mark> for everyone.</p><p>A live Decision Review System for local and box cricket, for games that <span class="sb-underline">never get a broadcast crew</span>. It&apos;s a small HTML build and one of my favourite weekend ideas.</p><div class="sb-shots"><figure class="sb-shot"><figcaption>Cricket DRS</figcaption></figure></div>',
	},
	{
		id: "hackmatch",
		keywords: ["hackmatch", "hack match", "hackathon"],
		answer:
			'<p class="sb-lead"><em>hackMATCH:</em> find your <mark>team</mark> <i class="sb-star sb-star--orange" aria-hidden="true"></i></p><p>A TypeScript build for connecting people around hackathons, with the right teammates and ideas. It&apos;s early, but it&apos;s the kind of tool I <span class="sb-circle">wanted</span> for myself.</p>',
	},
	{
		id: "socialbook",
		keywords: ["socialbook", "this website", "this site", "vjstory", "vj story", "this chat"],
		answer:
			'<p class="sb-lead">This site <i class="sb-star sb-star--green" aria-hidden="true"></i> is my <em>portfolio.</em></p><p>Told as a conversation that opens into a <mark>3D diary</mark> built with Three.js, GSAP, TypeScript and Vite. The chat covers the essentials; scroll to the end and the book swings in for the <span class="sb-underline">full story</span>.</p>',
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
			'<p class="sb-lead">My <mark>toolbox</mark> <i class="sb-star sb-star--blue" aria-hidden="true"></i></p><p>Python and C++ for quantum work and problem solving; TypeScript, JavaScript, HTML and CSS for the web. On the front end I use <em>Three.js, GSAP and Vite,</em> and I keep everything versioned on GitHub. My interests also cover data structures, algorithms and emerging tech.</p><p class="sb-tags"><span>Python</span><span>C++</span><span>TypeScript</span><span>Three.js</span><span>GSAP</span></p>',
	},
	{
		id: "python",
		keywords: ["python", "c++", "cpp", "coding", "programming", "programmer", "developer", "engineer"],
		answer:
			'<p class="sb-lead">Python to <span class="sb-circle">explore</span>, C++ to <em>understand.</em></p><p>Python is home for quick experiments and quantum tooling; C++ is where I go for <mark>performance</mark> and understanding how things work underneath.</p>',
	},
	{
		id: "quantum",
		keywords: ["quantum", "qubit", "qubits", "qiskit", "quantum computing", "quantum software"],
		answer:
			'<p class="sb-lead"><mark>Quantum</mark> is my main focus <i class="sb-star sb-star--blue" aria-hidden="true"></i></p><p>Qubits, circuits and the maths underneath, explored with Python. I&apos;m <span class="sb-underline">early in that journey</span>, so I build small experiments and write down what I learn instead of making big claims. The diary&apos;s <em>About Me</em> chapter goes into how I got started.</p>',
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
			'<p class="sb-lead">A student at <mark>Amity Bengaluru</mark>.</p><p>Coursework gives me the fundamentals: data structures, algorithms, software engineering. <em>BloodLink</em> grew out of a <span class="sb-underline">group project</span> there. More lives in the diary&apos;s Edu &amp; Exp chapter.</p><div class="sb-shots"><figure class="sb-shot"><figcaption>Campus life</figcaption></figure></div>',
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
			'<p class="sb-lead">Say <em>hello</em> <i class="sb-star sb-star--orange" aria-hidden="true"></i></p><p>GitHub: <mark>github.com/vijaaaayyyy</mark><br />X: <mark>@vijayyyyy_7</mark></p><p>Email and LinkedIn aren&apos;t printed in the chat yet; the Contact chapter of the diary has the links as they go live. For a project or a quantum question, GitHub issues or a DM both work.</p>',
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
			'<p class="sb-lead"><em>Hope on Him</em> <i class="sb-star sb-star--blue" aria-hidden="true"></i></p><p><em>The Social Diary of a Young Man</em>: <mark>six chapters</mark> (About Me, Life, Portfolio, Social Media, Edu &amp; Exp and Contact) across 43 turnable pages. Scroll to the end of this chat and it swings in, or tap <strong>Open the diary</strong> in the top bar. From inside the book, use <strong>Back to chat</strong> to return here.</p><div class="sb-shots"><figure class="sb-shot"><figcaption>Diary cover</figcaption></figure></div>',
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
			'<p class="sb-lead">Based in <mark>India</mark> <i class="sb-star sb-star--green" aria-hidden="true"></i></p><p>University takes me to <span class="sb-circle">Bengaluru</span>. The Life chapter of the diary covers home and the places in between.</p>',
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
			'<p class="sb-lead">Outside code, <em>ordinary things.</em></p><p>Friends, family, <mark>cricket</mark>, and whatever I&apos;m <span class="sb-circle">curious</span> about that week. The Life chapter is the honest version, written as a diary instead of a bio.</p><div class="sb-shots"><figure class="sb-shot"><figcaption>Life moments</figcaption></figure></div>',
	},
	{
		id: "philosophy",
		keywords: ["philosophy", "motto", "why do you build", "your quote", "believe in", "principle", "advice"],
		answer:
			'<p class="sb-lead">Learn <mark>continuously</mark>.<br />Build <em>creatively.</em><br />Stay <span class="sb-circle">curious</span>.</p><p>That&apos;s the short version: I treat every project as a chapter, and the point is to keep writing rather than to arrive.</p>',
	},
	{
		id: "thanks",
		keywords: ["thanks", "thank you", "thank u", "thx", "appreciate", "nice", "cool", "awesome", "great", "love it"],
		answer:
			'<p class="sb-lead"><em>Glad you liked it</em> <i class="sb-star sb-star--orange" aria-hidden="true"></i></p><p>GitHub is the best place to find me, and the diary is <span class="sb-underline">only one scroll away</span> if you want the longer story.</p>',
	},
	{
		id: "greeting",
		keywords: ["hi", "hello", "hey", "yo", "namaste", "hola", "good morning", "good evening", "good afternoon"],
		answer:
			'<p class="sb-lead"><em>Hey,</em> good to see you <i class="sb-star sb-star--blue" aria-hidden="true"></i></p><p>Scroll on to watch Vijay and the AI talk about his work, projects and studies.</p>',
	},
];

export const TOPICS: Topic[] = TOPICS_RAW.map(topic => ({
	...topic,
	answer: withShots(topic.answer),
}));

export const FALLBACK_ANSWER =
	'<p class="sb-lead">That one isn&apos;t <span class="sb-circle">here</span> yet.</p><p>This chat only covers Vijay&apos;s story — for anything else, <a class="sb-email-link" data-sb-email>email Vijay directly</a>.</p>';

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
