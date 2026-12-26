export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; html: string };

/** Public contact address, reversed base64 so it isn't scraped from the bundle as plain text. */
export const contactEmail = () =>
	atob("t92YuwWah12ZARzM0kGduVGZkVGcukXYqlmd".split("").reverse().join(""));

/** Shared contact link (same source as the diary's E-Mail hotspot). */
export const contactHref = (subject?: string, body?: string) => {
	const params = new URLSearchParams();
	if (subject) params.set("subject", subject);
	if (body) params.set("body", body);
	const query = params.toString().replace(/\+/g, "%20");
	return `mailto:${contactEmail()}${query ? `?${query}` : ""}`;
};

/** Plain text for placeholders / typewriter previews, safe outside the DOM. */
export const plainText = (html: string) =>
	html
		.replace(/<div class="sb-files">[\s\S]*?<\/div>/g, " ")
		.replace(/<[^>]*>/g, " ")
		.replace(/&apos;/g, "'")
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&nbsp;/g, " ")
		.replace(/&middot;/g, "·")
		.replace(/&rarr;/g, "→")
		.replace(/\s+/g, " ")
		.trim();

/* Small HTML builders for richer replies ---------------------------------- */

const shot = (src: string, caption: string) =>
	`<figure class="sb-shot"><img src="${src}" alt="" loading="lazy" decoding="async" /><figcaption>${caption}</figcaption></figure>`;

const shots = (items: [string, string][]) =>
	`<div class="sb-shots">${items.map(([src, caption]) => shot(src, caption)).join("")}</div>`;

type Verdict = "pass" | "progress" | "note";
const VERDICT_LABEL: Record<Verdict, string> = {
	pass: "Verified",
	progress: "In progress",
	note: "Noted",
};

/** An audit report card: one row per thing the AI checked. */
const audit = (title: string, rows: [string, string, Verdict][]) =>
	`<div class="sb-card sb-audit"><p class="sb-card-head"><span>${title}</span><span>${rows.length} checks</span></p><ul>${rows
		.map(
			([label, finding, verdict]) =>
				`<li><span class="sb-audit-label">${label}</span><span class="sb-audit-finding">${finding}</span><span class="sb-verdict sb-verdict--${verdict}">${VERDICT_LABEL[verdict]}</span></li>`,
		)
		.join("")}</ul></div>`;

/** A key/value spec sheet for a project or topic. */
const spec = (title: string, rows: [string, string][]) =>
	`<div class="sb-card sb-spec"><p class="sb-card-head"><span>${title}</span></p><dl>${rows
		.map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`)
		.join("")}</dl></div>`;

/** A row of outbound links to live work. */
const links = (items: [string, string][]) =>
	`<p class="sb-links">${items
		.map(
			([label, href]) =>
				`<a href="${href}" target="_blank" rel="noopener noreferrer">${label}<span aria-hidden="true">↗</span></a>`,
		)
		.join("")}</p>`;

const tags = (items: string[]) =>
	`<p class="sb-tags">${items.map(item => `<span>${item}</span>`).join("")}</p>`;

const GITHUB = "https://github.com/vijaaaayyyy";
const LIVE = {
	bloodlinkApp: "https://bloodlink-app-ten.vercel.app",
	bloodlinkSite: "https://v0-code-my-new-main-1.vercel.app",
	seek: "https://www.stack2set.me/",
	socialbook: "https://vjstory77.vercel.app",
};

/* The scripted conversation ------------------------------------------------ */

/**
 * Vijay challenges an AI to audit his work and tell him whether it can
 * replace him. Every claim here maps to a public repo or live deployment.
 * Seven question/answer pairs keep the scroll pacing unchanged.
 */
export const SCRIPTED: ChatMessage[] = [
	{
		role: "user",
		html:
			'<p>hey <span class="sb-red">AI</span>. straight question.</p>' +
			"<p>are you going to cook me? take my job?</p>" +
			"<p>here are my files. check them. can you do what I do, or not?</p>" +
			'<div class="sb-files"><span>github.com/vijaaaayyyy</span><span>9 public repos</span><span>4 live sites</span><span>socialbook/</span></div>',
	},
	{
		role: "assistant",
		html:
			'<p class="sb-lead">Files received. <em>Audit complete.</em></p>' +
			"<p>I went through every public repo and opened every live link. Here&apos;s what a hiring manager would see:</p>" +
			audit("Audit · github.com/vijaaaayyyy", [
				["Shipping", "4 projects deployed and live, not just pushed", "pass"],
				["Range", "TypeScript, Python, C++, HTML — web apps to a 3D WebGL book", "pass"],
				["Teamwork", "BloodLink built as a group project under configuration management", "pass"],
				["Depth", "Quantum computing and post-quantum cryptography", "progress"],
			]) +
			'<p>Short answer: I can generate code. I can&apos;t decide <mark>what&apos;s worth building</mark>, ship it, and own it when it breaks. <span class="sb-underline">That part is him.</span></p>',
	},
	{
		role: "user",
		html: "<p>fine. a recruiter has 30 seconds. which project do you show first?</p>",
	},
	{
		role: "assistant",
		html:
			'<p class="sb-lead"><em>BloodLink.</em> It solves a real problem.</p>' +
			"<p>When someone needs blood, the usual move is to broadcast on WhatsApp and hope. BloodLink matches requests with <mark>donors who are nearby</mark>, so the right people see it first.</p>" +
			spec("Project brief · BloodLink", [
				["Problem", "Urgent blood requests reach everyone except the donors close by"],
				["Approach", "Hyperlocal donor matching instead of mass broadcast"],
				["Built as", "Group project for a Software Configuration Management course"],
				["Stack", "TypeScript, deployed on Vercel, dark and light themes"],
			]) +
			links([
				["BloodLink app", LIVE.bloodlinkApp],
				["Project site", LIVE.bloodlinkSite],
			]) +
			shots([["/img/landing/heart.webp", "BloodLink app"]]),
	},
	{
		role: "user",
		html: "<p>anyone can follow a tutorial. show me something that wasn&apos;t one.</p>",
	},
	{
		role: "assistant",
		html:
			'<p class="sb-lead">You&apos;re <em>inside</em> it right now.</p>' +
			"<p>This site is a scroll-driven chat that hands off to a <mark>3D diary</mark> with real page-curl physics, written from scratch in TypeScript on Three.js. No template, no site builder.</p>" +
			spec("Beyond the tutorial", [
				["SocialBook", "Three.js page-curl flipbook, scroll choreography, custom loader — this site"],
				["Seek", "A product at stack2set.me, iterated across TypeScript and Python"],
				["Cricket DRS", "A live Decision Review System for local and box cricket"],
				["hackMATCH", "TypeScript tool for forming hackathon teams"],
			]) +
			links([
				["stack2set.me", LIVE.seek],
				["All repos", GITHUB],
			]) +
			shots([
				["/img/landing/magnifier.webp", "Seek"],
				["/img/landing/toys.webp", "Cricket DRS"],
			]),
	},
	{
		role: "user",
		html: "<p>quantum is on my profile. be honest — real interest, or buzzword?</p>",
	},
	{
		role: "assistant",
		html:
			'<p class="sb-lead">Real. And <em>honest about the level.</em></p>' +
			"<p>He&apos;s a student, not a researcher, and he doesn&apos;t pretend otherwise. What he does have is the <mark>fundamentals</mark> and the habit of building small experiments to test them.</p>" +
			spec("Quantum · what he works on", [
				["Foundations", "Qubits, superposition, entanglement, measurement and the linear algebra behind them"],
				["Circuits", "Gate-model circuits, simulated in Python"],
				["Why it matters", "Shor&apos;s algorithm is the reason today&apos;s public-key crypto has an expiry date"],
				["Next", "Connecting the theory to the security problem it creates"],
			]) +
			'<p>The <span class="sb-underline">curiosity is the credential</span> right now. The repos are the proof.</p>',
	},
	{
		role: "user",
		html: "<p>and post-quantum cryptography? why should a security team care that I care?</p>",
	},
	{
		role: "assistant",
		html:
			'<p class="sb-lead">Because the migration <em>already started.</em></p>' +
			"<p>A large enough quantum computer running Shor&apos;s algorithm breaks RSA and elliptic-curve crypto. Attackers can <mark>harvest encrypted data now and decrypt it later</mark>, so the deadline is today, not Q-day.</p>" +
			spec("The PQC landscape he follows", [
				["Breaks", "RSA, ECDH, ECDSA — the key exchange and signatures behind TLS"],
				["Weakens", "Symmetric crypto under Grover — the fix is larger keys, like AES-256"],
				["FIPS 203", "ML-KEM (from CRYSTALS-Kyber), key encapsulation"],
				["FIPS 204 / 205", "ML-DSA (Dilithium) and SLH-DSA (SPHINCS+), signatures"],
				["In production", "Hybrid X25519 + ML-KEM key exchange in Chrome and Cloudflare"],
			]) +
			'<p>He wants to work where quantum meets security: <span class="sb-circle">crypto-agility</span>, hybrid key exchange, and moving real systems off RSA before they have to.</p>',
	},
	{
		role: "user",
		html: "<p>stack. and how do I actually work with other people?</p>",
	},
	{
		role: "assistant",
		html:
			'<p class="sb-lead">Python <i class="sb-star sb-star--green" aria-hidden="true"></i> C++ <i class="sb-star sb-star--orange" aria-hidden="true"></i> <em>and the web.</em></p>' +
			"<p>Python and C++ for problem solving and quantum work. TypeScript for everything that ships to a browser.</p>" +
			tags(["Python", "C++", "TypeScript", "JavaScript", "Three.js", "GSAP", "Vite", "Git"]) +
			spec("How he works", [
				["Version control", "Everything on GitHub; branching and releases learned in an SCM course"],
				["Delivery", "Ships to Vercel early, then iterates in public"],
				["Team", "BloodLink was split across a group with shared repos and reviews"],
				["Fundamentals", "Data structures, algorithms and software engineering at Amity University Bengaluru"],
			]),
	},
	{
		role: "user",
		html: "<p>final answer. am I cooked?</p>",
	},
	{
		role: "assistant",
		html:
			'<p class="sb-lead">Verdict: <em>not cooked.</em></p>' +
			'<div class="sb-card sb-stamp"><p class="sb-stamp-mark">Not replaceable</p><p>I&apos;m a tool he uses, not the engineer. He picks the problem, ships the fix, and keeps learning the parts that are hard — quantum and post-quantum security included.</p></div>' +
			spec("If you&apos;re hiring", [
				["Looking for", "Internships and early-career roles in quantum software, post-quantum or applied cryptography, and software engineering"],
				["Based in", "Bengaluru, India"],
				["Reach him", '<a class="sb-inline-link" data-sb-email>Email Vijay</a> · <a class="sb-inline-link" href="https://github.com/vijaaaayyyy" target="_blank" rel="noopener noreferrer">GitHub</a>'],
			]) +
			"<p>Got a question I didn&apos;t cover? Ask below. If it&apos;s outside what I&apos;ve verified, I&apos;ll send you straight to his inbox. Or scroll on — <mark>the diary</mark> has the long version.</p>",
	},
];

/* Visitor questions -------------------------------------------------------- */

export type Topic = { id: string; keywords: string[]; answer: string };

export const TOPICS: Topic[] = [
	{
		id: "who",
		keywords: [
			"who is vijay",
			"who are you",
			"about vijay",
			"about you",
			"about him",
			"your name",
			"introduce yourself",
			"introduce",
			"introduction",
			"tell me about yourself",
			"tell me about him",
			"who is this",
			"background",
			"summary",
		],
		answer:
			'<p class="sb-lead"><mark>Vijay</mark> — friends call him vj.</p><p>A computer science student at Amity University Bengaluru who builds and ships: web apps, a 3D book, tools for local cricket. His focus is <em>quantum software</em> and where it collides with security — post-quantum cryptography.</p>' +
			links([["GitHub", GITHUB]]),
	},
	{
		id: "replace",
		keywords: [
			"cooked",
			"cook",
			"replace",
			"replaced",
			"replacement",
			"take his job",
			"take my job",
			"ai replace",
			"automation",
			"verdict",
		],
		answer:
			'<p class="sb-lead">Still <em>not cooked.</em></p><p>I can write a function. I can&apos;t notice that blood requests never reach nearby donors, decide that&apos;s worth fixing, and ship the app. <mark>Judgement and ownership</mark> are the job, and those are his.</p>',
	},
	{
		id: "now",
		keywords: [
			"what are you doing",
			"what is he doing",
			"what do you do",
			"working on",
			"right now",
			"currently",
			"nowadays",
			"current work",
			"what are you building",
			"what is he building",
			"building these days",
			"focus",
		],
		answer:
			'<p class="sb-lead">Right now: <em>fundamentals and shipping.</em></p><p>Quantum computing foundations, data structures and algorithms in Python and C++, and iterating on <mark>Seek</mark> at stack2set.me. Reading on the side: the NIST post-quantum standards and how teams migrate to them.</p>',
	},
	{
		id: "built",
		keywords: [
			"what have you built",
			"what has he built",
			"what did you build",
			"what have you made",
			"what did you make",
			"projects",
			"project",
			"portfolio",
			"your work",
			"his work",
			"things you built",
			"apps",
			"shipped",
			"repos",
			"repositories",
		],
		answer:
			'<p class="sb-lead">Nine public repos, <em>four live sites.</em></p>' +
			spec("Selected work", [
				["BloodLink", "Hyperlocal blood-donor matching, web and app"],
				["Seek", "Product at stack2set.me"],
				["SocialBook", "This site — chat plus a Three.js 3D diary"],
				["Cricket DRS", "Decision Review System for box cricket"],
				["hackMATCH", "Hackathon team matching"],
			]) +
			links([
				["BloodLink", LIVE.bloodlinkApp],
				["Seek", LIVE.seek],
				["GitHub", GITHUB],
			]),
	},
	{
		id: "bloodlink",
		keywords: ["bloodlink", "blood link", "blood donor", "donor", "blood donation", "scm course"],
		answer:
			'<p class="sb-lead"><em>BloodLink:</em> donors who are <mark>nearby</mark>.</p><p>Matches urgent blood requests with donors close by instead of broadcasting and hoping. Started as a group project in a Software Configuration Management course; the app version is TypeScript on Vercel with dark and light themes.</p>' +
			links([
				["BloodLink app", LIVE.bloodlinkApp],
				["Project site", LIVE.bloodlinkSite],
			]),
	},
	{
		id: "seek",
		keywords: ["seek", "stack2set", "stack 2 set"],
		answer:
			'<p class="sb-lead"><em>Seek</em> at <mark>stack2set.me</mark></p><p>His most actively iterated product, built across TypeScript and Python. It&apos;s where he practises <span class="sb-underline">product thinking</span>, not just code.</p>' +
			links([["stack2set.me", LIVE.seek]]),
	},
	{
		id: "cricket",
		keywords: ["cricket", "drs", "umpire", "review system", "box cricket"],
		answer:
			'<p class="sb-lead"><em>Cricket DRS:</em> a third umpire for everyone.</p><p>A live Decision Review System for local and box cricket — the games that never get a broadcast crew. Built in HTML as a fast weekend idea that people actually used.</p>',
	},
	{
		id: "hackmatch",
		keywords: ["hackmatch", "hack match", "hackathon", "hackathons"],
		answer:
			'<p class="sb-lead"><em>hackMATCH:</em> find your team.</p><p>A TypeScript tool for pairing people with the right teammates and ideas before a hackathon. Early stage, built because he wanted it himself.</p>',
	},
	{
		id: "socialbook",
		keywords: ["socialbook", "this website", "this site", "vjstory", "vj story", "this chat", "how was this built", "three.js", "threejs", "webgl", "3d"],
		answer:
			'<p class="sb-lead">This site is the <em>portfolio.</em></p><p>A scroll-driven conversation that opens into a <mark>3D diary</mark> with page-curl geometry, written in TypeScript on Three.js with GSAP and Vite. No template.</p>' +
			links([["Source on GitHub", `${GITHUB}/vjstory77`]]),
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
			"frameworks",
			"technologies",
			"what do you code in",
			"what language",
			"python",
			"c++",
			"cpp",
			"typescript",
			"javascript",
			"coding",
			"programming",
		],
		answer:
			'<p class="sb-lead">The <mark>toolbox</mark></p><p>Python and C++ for algorithms and quantum work. TypeScript, JavaScript, HTML and CSS for the web, with Three.js, GSAP and Vite on the front end. Git and GitHub for everything, Vercel for deploys.</p>' +
			tags(["Python", "C++", "TypeScript", "Three.js", "GSAP", "Git"]),
	},
	{
		id: "quantum",
		keywords: ["quantum", "qubit", "qubits", "qiskit", "quantum computing", "quantum software", "superposition", "entanglement", "shor", "grover"],
		answer:
			'<p class="sb-lead"><mark>Quantum</mark> is the main focus.</p><p>Qubits, superposition, entanglement and gate-model circuits, simulated in Python. He&apos;s early and says so — the claim is solid fundamentals and steady experiments, not research papers. The interest that pulls it together: Shor&apos;s algorithm and what it does to today&apos;s cryptography.</p>',
	},
	{
		id: "pqc",
		keywords: [
			"post quantum",
			"post-quantum",
			"pqc",
			"cryptography",
			"crypto",
			"encryption",
			"security",
			"cybersecurity",
			"kyber",
			"dilithium",
			"sphincs",
			"ml kem",
			"ml-kem",
			"ml dsa",
			"nist",
			"rsa",
			"lattice",
		],
		answer:
			'<p class="sb-lead">Post-quantum: <em>where he wants to work.</em></p><p>Shor&apos;s algorithm breaks RSA and elliptic-curve crypto, and “harvest now, decrypt later” makes that a present-day risk. NIST&apos;s answer is FIPS 203 (ML-KEM), FIPS 204 (ML-DSA) and FIPS 205 (SLH-DSA). He follows the <mark>migration side</mark>: crypto-agility and hybrid key exchange like X25519 + ML-KEM.</p>',
	},
	{
		id: "role",
		keywords: [
			"hire",
			"hiring",
			"job",
			"jobs",
			"role",
			"roles",
			"position",
			"internship",
			"intern",
			"looking for",
			"open to",
			"opportunity",
			"opportunities",
			"available",
			"availability",
			"full time",
			"part time",
			"remote",
			"relocate",
		],
		answer:
			'<p class="sb-lead">Open to <em>the right problem.</em></p><p>Internships and early-career roles in <mark>quantum software</mark>, post-quantum or applied cryptography, and software engineering teams that ship. Based in Bengaluru, India. For dates, location and terms, <a class="sb-inline-link" data-sb-email>email him directly</a>.</p>',
	},
	{
		id: "team",
		keywords: ["team", "teamwork", "collaborate", "collaboration", "group", "work with others", "communication", "conflict", "git workflow", "version control"],
		answer:
			'<p class="sb-lead">Works in <em>shared repos</em>, not silos.</p><p>BloodLink was a group build under a Software Configuration Management course: shared GitHub repos, branches, reviews and releases. He prefers shipping a small version early so the team argues about something real.</p>',
	},
	{
		id: "strengths",
		keywords: ["strength", "strengths", "why should we hire", "why hire", "what makes you different", "unique", "best at", "good at", "stand out"],
		answer:
			'<p class="sb-lead">Finishes <em>and</em> ships.</p><p>Four live deployments as a student says more than a list of courses. He picks real problems (blood donors, local cricket), learns the stack he needs, and puts it online. Pair that with a <mark>long-term bet on quantum security</mark> and you get someone who builds now and studies ahead.</p>',
	},
	{
		id: "weakness",
		keywords: ["weakness", "weaknesses", "improve", "improving", "gap", "gaps", "lacking", "struggle"],
		answer:
			'<p class="sb-lead">The honest gap: <em>depth over breadth.</em></p><p>He&apos;s built across many stacks quickly; the next step is going deep on one — quantum and cryptography — with sustained, rigorous work. That&apos;s exactly why he&apos;s looking for a team where he can learn from <mark>people further along</mark>.</p>',
	},
	{
		id: "experience",
		keywords: ["experience", "work experience", "worked", "career", "years", "previous", "employment", "resume", "cv"],
		answer:
			'<p class="sb-lead">Experience so far is <em>project-led.</em></p><p>Shipped projects, a group build under configuration management, and a public GitHub trail you can audit yourself. The diary&apos;s <mark>Edu &amp; Exp</mark> chapter has the timeline; for a formal CV, <a class="sb-inline-link" data-sb-email>email him</a>.</p>',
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
			"graduate",
			"graduation",
		],
		answer:
			'<p class="sb-lead">Student at <mark>Amity University Bengaluru</mark>.</p><p>Coursework covers data structures, algorithms and software engineering. BloodLink grew out of a group project there. The diary&apos;s Edu &amp; Exp chapter has more.</p>',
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
			"connect",
			"dm",
			"social",
			"follow",
			"how do i reach",
			"get in touch",
		],
		answer:
			'<p class="sb-lead">Get in <em>touch.</em></p>' +
			spec("Contact", [
				["Email", '<a class="sb-inline-link" data-sb-email>Write to Vijay</a>'],
				["GitHub", '<a class="sb-inline-link" href="https://github.com/vijaaaayyyy" target="_blank" rel="noopener noreferrer">github.com/vijaaaayyyy</a>'],
				["X", '<a class="sb-inline-link" href="https://x.com/vijayyyyy_7" target="_blank" rel="noopener noreferrer">@vijayyyyy_7</a>'],
			]),
	},
	{
		id: "diary",
		keywords: ["diary", "book", "chapter", "chapters", "hope on him", "pages", "readmode", "read mode", "open the book"],
		answer:
			'<p class="sb-lead"><em>Hope on Him</em></p><p><em>The Social Diary of a Young Man</em>: <mark>six chapters</mark> — About Me, Life, Portfolio, Social Media, Edu &amp; Exp and Contact — across 43 pages. Scroll past this chat and it swings in, or use the book icon in the top bar.</p>',
	},
	{
		id: "location",
		keywords: ["where are you", "where is he", "where do you live", "where you from", "location", "which city", "hometown", "country", "india", "bengaluru", "bangalore"],
		answer:
			'<p class="sb-lead">Based in <mark>Bengaluru, India</mark>.</p><p>For relocation or remote arrangements, <a class="sb-inline-link" data-sb-email>email him</a> — that&apos;s a conversation, not a chatbot answer.</p>',
	},
	{
		id: "greeting",
		keywords: ["hi", "hello", "hey", "yo", "namaste", "hola", "good morning", "good evening", "good afternoon"],
		answer:
			'<p class="sb-lead"><em>Hey.</em> Ask me like an interviewer would.</p><p>Try: “What&apos;s his strongest project?”, “Why post-quantum cryptography?” or “What roles is he open to?”</p>',
	},
];

export const FALLBACK_ANSWER =
	'<p class="sb-lead">That&apos;s outside what I&apos;ve <em>verified.</em></p><p>I only answer from Vijay&apos;s public work, and I won&apos;t guess. Send it to him directly — your question is already in the draft.</p>';

/** Fallback reply with a mailto link pre-filled with the visitor's question. */
export const fallbackFor = (question: string) =>
	FALLBACK_ANSWER +
	`<p class="sb-links"><a href="${contactHref(
		"Question from your SocialBook",
		`Hi Vijay,\n\n${question}\n\n`,
	)}">Email Vijay<span aria-hidden="true">↗</span></a></p>`;

export const QUICK_QUESTIONS = [
	"What's his strongest project?",
	"Why post-quantum cryptography?",
	"What roles is he open to?",
	"What's his biggest weakness?",
];

const normalize = (value: string) =>
	` ${value
		.toLowerCase()
		.replace(/[^\p{L}\p{N}+#.-]+/gu, " ")
		.replace(/(\p{L})[.?!]+(?=\s|$)/gu, "$1")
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
