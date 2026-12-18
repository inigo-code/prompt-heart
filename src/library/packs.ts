// Prompt packs (Premium): sets of 10 to 15 prompts made for one job. A new pack each month arrives with an update over
// the air; the free library (prompts.ts) stays as it is, and nothing in it moves here. Blanks use the smart kinds
// (lib/templates.ts): {{name|A|B}} a choice, {{name #|5}} a number, {{name @}} a date, {{name ?|line}} a line to drop.
import type { ObjectName } from '@/components/Object3D';
import type { PaperKey } from '@/lib/paper';

export type PackPrompt = {
  /** Stable within the pack, so copies remember typed answers. Never reuse or rename. */
  id: string;
  title: string;
  body: string;
};

export type Pack = {
  id: string;
  title: string;
  /** One line under the title. */
  blurb: string;
  /** The month it arrived, YYYY-MM: the newest is the big cover. */
  month: string;
  /** The cover's paper, by name, so it follows the paper set in use. */
  paper: PaperKey;
  object: ObjectName;
  /** Tag added when a prompt from the pack is saved. */
  tag: string;
  prompts: PackPrompt[];
};

export const PACK_ID_PREFIX = 'pack:';

export const PACKS: Pack[] = [
  {
    id: 'ai-power',
    title: 'AI power prompts',
    blurb: 'Make any AI think harder, check itself and argue back',
    month: '2026-12',
    paper: 'aqua',
    object: 'prompting',
    tag: 'power',
    prompts: [
      {
        id: 'ask-first',
        title: 'Ask me before you answer',
        body: 'I want help with: {{what I want}}\n\nBefore you answer, ask me the {{questions #|5}} questions whose answers would change your response the most. Ask them all at once, numbered, each with your best guess in brackets so I can just say “yes” to the ones you got right. After I reply, give me the full answer, and start it with one line on what you understood.',
      },
      {
        id: 'draft-critique-rewrite',
        title: 'Draft, critique, rewrite',
        body: 'Task: {{task}}\nWho it’s for: {{audience}}\n\nWork in three passes and show all three:\n1. Draft: your best first version.\n2. Critique: as a demanding {{critic|editor|expert in this field|busy reader with no patience}}, list the {{points #|5}} biggest weaknesses, quoting the exact words that cause each one.\n3. Rewrite: a new version that fixes every point.\n\nEnd with one line on what still isn’t good enough.',
      },
      {
        id: 'check-your-facts',
        title: 'Check your own facts',
        body: '{{question}}\n\nAnswer it, then check yourself:\n1. List every factual claim in your answer, one per line.\n2. For each claim, write a question that would test it.\n3. Answer each question fresh, without looking back at your first answer.\n4. Mark each claim Confirmed, Unsure or Wrong.\n5. Give me a corrected final answer. Keep only what’s confirmed, and say plainly what I should look up myself and where.',
      },
      {
        id: 'pre-mortem',
        title: 'Pre-mortem',
        body: 'Here’s my plan:\n{{plan}}\n\nIt is now {{timeframe|six months|one year|three years}} later and the plan has failed badly. Write the story of how it happened, in the past tense, with the moment it started to go wrong. Then list the five most likely causes, ranked by how likely and how damaging, with the earliest warning sign of each and one thing I can do this week to prevent it.',
      },
      {
        id: 'devils-advocate',
        title: 'Devil’s advocate, then a verdict',
        body: 'I believe: {{belief or decision}}\n\nArgue against me as strongly and fairly as you can: the best evidence, the assumption I’m least likely to notice, and the strongest thing a smart opponent would say. Don’t soften it or add praise. Then step out of that role and give your honest verdict: where I’m right, where I’m wrong, how sure you are, and what would change your mind.',
      },
      {
        id: 'first-principles',
        title: 'Back to first principles',
        body: 'Help me think about {{problem}} from first principles.\n\n1. List the assumptions people usually make about it, including mine.\n2. Mark each one as a fact, a habit or a guess.\n3. Keep only the facts, and build a solution up from those as if nobody had solved it before.\n4. Compare it with the usual approach: what’s better, what’s worse, and what it would take to try it on a small scale.',
      },
      {
        id: 'expert-panel',
        title: 'A panel that disagrees',
        body: 'Question: {{question}}\n\nGather a panel of {{experts #|4}} experts who would see this differently, and name each one’s field and what they care about most. Let each give their view in a short paragraph. Then let them argue: each one challenges the point they disagree with most. Finish with what they all agree on, what’s still disputed and why, and the answer you’d give if you had to choose.',
      },
      {
        id: 'decision-scorecard',
        title: 'Score my options',
        body: 'I’m choosing between:\n{{options}}\n\nWhat matters to me:\n{{what matters}}\n\nTurn what matters into 5 to 7 criteria and suggest a weight for each out of 100, then ask me to adjust the weights before you score anything. After that, score each option from 1 to 10 on each criterion in a table, with a few words on why, and give the weighted totals. Then tell me which result would change if one weight moved a little, because that’s the one to think about.',
      },
      {
        id: 'blind-spots',
        title: 'What am I missing?',
        body: 'Here’s what I know about {{topic}} and what I’m planning:\n{{what I know}}\n\nTell me what I’m missing. Cover the questions I haven’t asked, the people affected that I left out, the numbers I should know but haven’t given, the laws or rules that could matter, and the one thing an expert would notice in the first minute. Put the most important first, and tell me how to find out each one.',
      },
      {
        id: 'steelman',
        title: 'Both sides at their best',
        body: 'Topic: {{topic}}\n\nMake the strongest honest case for each side, good enough that people on that side would say “yes, that’s what we mean”. Use real reasons and evidence, not slogans. Then list where the two sides agree, which disagreements are about facts and which are about values, and the one piece of evidence that would settle the most. Don’t tell me which side to take unless I ask.',
      },
      {
        id: 'teach-by-asking',
        title: 'Teach me by asking',
        body: 'Be my tutor for {{topic}}. I’m at {{level|beginner|some basics|fairly good}} level. Teach by asking, not telling: one question at a time, starting easy, and each next question built on my answer. If I’m wrong, don’t give the answer; give a hint or a simpler question. Every {{every #|4}} questions, sum up what I’ve got right and what’s still shaky. When I say “done”, test me with three mixed questions and tell me what to practise next.',
      },
      {
        id: 'five-levels',
        title: 'Explain it at five levels',
        body: 'Explain {{concept}} five times: to a curious 8-year-old, to a teenager, to a university student, to a graduate student, and to an expert in the field. Keep each one short, and make each level add something the one before left out. Finish with the single sentence someone should remember, and the most common misunderstanding about it.',
      },
      {
        id: 'research-brief',
        title: 'Deep research brief',
        body: 'Research this for me: {{question}}\nWhy I need it: {{purpose}}\n\nUse current sources, prefer original ones (studies, official data, company filings, the people involved) over articles about them, and look for at least {{sources #|8}} that don’t all repeat each other. Report back with:\n- The short answer in three sentences\n- The key findings, each with its source and how sure you are (high, medium, low)\n- Where sources disagree and why\n- What nobody seems to know\n- A short list of what to read next\n\nIf something can’t be confirmed, say so. Don’t fill gaps with guesses.',
      },
      {
        id: 'decision-memo',
        title: 'Turn a long document into a decision',
        body: 'Read the document below. I have to decide {{decision}} and I have five minutes.\n\nGive me one page:\n- What it says in three sentences\n- The points that matter for my decision, each with a short quote so I can find it\n- What it leaves out or glosses over\n- The questions to ask its author\n- Your recommendation, and what would change it\n\nDocument:\n{{document}}',
      },
      {
        id: 'next-step-only',
        title: 'Get me moving',
        body: 'I’m stuck on {{task}} and I keep putting it off. I have about {{minutes #|30}} minutes right now.\n\nAsk me one short question to find out what’s really in the way. Then give me only the very first step, small enough to finish in ten minutes, with exactly what to open and what to write first. When I say “done”, give me the next one. Don’t show me the whole plan unless I ask.',
      },
    ],
  },
  {
    id: 'prompt-workshop',
    title: 'Prompt workshop',
    blurb: 'Have AI write, test and fix your prompts',
    month: '2026-12',
    paper: 'lime',
    object: 'coding',
    tag: 'prompting',
    prompts: [
      {
        id: 'improve-prompt',
        title: 'Make my prompt stronger',
        body: 'Improve this prompt. Keep what I’m asking for; make it clearer and harder to misread.\n\nMy prompt:\n{{prompt}}\n\nWhat I want the answer to look like: {{goal}}\n\nFirst list what’s vague, missing or contradictory in it. Then write the improved version with a clear task, the context the AI needs, any rules, and the exact format of the answer. Finish with two lines on what you changed and why.',
      },
      {
        id: 'interview-then-prompt',
        title: 'Interview me, then write the prompt',
        body: 'I want a prompt that gets an AI to {{what it should do}}. Interview me first: ask one question at a time about the goal, who it’s for, what good looks like, what to avoid, the format and the length. Stop as soon as you have enough, after {{questions #|7}} questions at most. Then write the prompt, and a one-paragraph note on how to adapt it later.',
      },
      {
        id: 'custom-instructions',
        title: 'Write my custom instructions',
        body: 'Write custom instructions I can paste into my AI app’s settings so it always answers the way I like.\n\nAbout me: {{about me}}\nWhat I mostly use it for: {{uses}}\nHow I like answers: {{style|short and direct|detailed with reasons|step by step|friendly and casual}}\nThings that annoy me: {{pet peeves}}\n\nWrite them as plain rules, at most {{words #|250}} words, each specific enough that you could tell when it’s broken. Then show one question answered twice: the usual way, and following my rules.',
      },
      {
        id: 'assistant-setup',
        title: 'Set up a custom assistant',
        body: 'Write the full instructions for a custom assistant (a GPT, a Claude Project or a Gemini Gem) that {{job}}.\n\nInclude: who it is and who it helps, what it should always do, what it must never do, how it handles missing information, the format of its answers, and two example exchanges that show the tone. {{knowledge ?|List the files or facts I should add to its knowledge, and what to take out of them first.}} Keep it under {{words #|500}} words, and end with three test messages I can use to check it works.',
      },
      {
        id: 'debug-prompt',
        title: 'Why isn’t this prompt working?',
        body: 'This prompt isn’t giving me what I want.\n\nThe prompt:\n{{prompt}}\n\nWhat I got:\n{{answer I got}}\n\nWhat I wanted:\n{{what I wanted}}\n\nTell me the most likely reason, pointing to the exact words in my prompt that led there. Then give me the smallest change that should fix it, and a second, bigger rewrite in case it doesn’t. Say how I’ll know which one worked.',
      },
      {
        id: 'make-template',
        title: 'Turn a prompt into a template',
        body: 'Turn this prompt into a template I can reuse:\n\n{{prompt}}\n\nFind every part that would change from one use to the next and replace it with a blank, with its name in double curly brackets. Give each blank a short, clear name, and add a default after a vertical bar where one value is right most of the time. Keep the rest word for word. Then list the blanks with an example value for each.',
      },
      {
        id: 'prompt-from-examples',
        title: 'Learn the pattern from my examples',
        body: 'Here are {{examples #|3}} examples of the result I want:\n\n{{examples}}\n\nWork out what they have in common: structure, length, tone, what’s always there and what never is. Tell me the pattern in a short list so I can correct you. Then write a prompt that would make any AI produce more like them, including one of my examples inside the prompt as a model.',
      },
      {
        id: 'split-into-chain',
        title: 'Split a big job into steps',
        body: 'I want AI to help me {{big job}}, and it’s too much for one prompt. Split it into a chain of prompts, each doing one thing well and building on the answer before. For each step give: a title, the prompt itself, what I should check before moving on, and what to paste into the next step. Use as few steps as will do it well, and tell me which step matters most.',
      },
      {
        id: 'image-prompt',
        title: 'Image prompt builder',
        body: 'Help me write prompts for an AI image tool ({{tool|ChatGPT|Midjourney|Gemini|Firefly}}).\n\nWhat I want to see: {{subject}}\nWhere it’ll be used: {{use}}\n\nWrite three different prompts, each choosing a subject and action, setting, style, light, colours, framing and mood, in the order that tool works best with. Make them clearly different, not small variations. Keep these out of the picture: {{things to avoid|text and logos}}. Say in one line what each one will feel like, and which word to change first if it isn’t right.',
      },
      {
        id: 'video-prompt',
        title: 'Short video prompt',
        body: 'Write a prompt for an AI video tool for a {{seconds #|8}}-second clip of {{scene}}. Describe one continuous shot: what happens at the start, middle and end, how the camera moves, the light, the style, and the sound. Keep it physically possible and avoid text on screen. Then write a second version that tells the same moment from a different angle.',
      },
      {
        id: 'stress-test',
        title: 'Stress-test a prompt',
        body: 'Here’s a prompt I plan to use often:\n{{prompt}}\n\nInvent {{tests #|6}} realistic inputs for it, including a very short one, a messy one, one that’s missing information, and one that tempts it to do the wrong thing. For each, predict what a typical AI would answer and where it would go wrong. Then give me an improved prompt that handles all of them, with the added lines marked.',
      },
      {
        id: 'shorten-prompt',
        title: 'Cut a prompt in half',
        body: 'Cut this prompt to about half its length without losing anything that changes the answer:\n\n{{prompt}}\n\nRemove politeness, repetition and instructions the AI would follow anyway. Keep every rule, format and example that matters. Show the short version, then list what you removed and say if any of it might still be worth keeping.',
      },
    ],
  },
  {
    id: 'job-hunt',
    title: 'The job hunt',
    blurb: 'From a blank CV to the thank-you note',
    month: '2026-12',
    paper: 'coral',
    object: 'career',
    tag: 'job-hunt',
    prompts: [
      {
        id: 'cv-from-notes',
        title: 'A CV from rough notes',
        body: 'Turn these rough notes about my work history into a one-page CV for a {{role}} role.\n\nNotes:\n{{my notes}}\n\nUse short bullet points that start with a strong verb, put numbers on results wherever my notes allow, and leave out anything that doesn’t help for this role. Keep my own words where they’re specific.',
      },
      {
        id: 'cv-to-ad',
        title: 'Fit my CV to a job ad',
        body: 'Here is a job ad and my CV. Rewrite my CV’s summary and the {{bullets #|5}} most relevant bullet points so they answer what the ad asks for, using its own words where they’re true of me. Don’t invent anything. Then list the ad’s requirements I don’t show yet.\n\nJob ad:\n{{job ad}}\n\nMy CV:\n{{my cv}}',
      },
      {
        id: 'cover-letter',
        title: 'Cover letter that sounds like me',
        body: 'Write a cover letter for the {{role}} job at {{company}}. Tone: {{tone|warm and direct|formal|plain and brief}}. Open with why this company, not with my name. Use one real story from my background below, keep it under 250 words, and end with a clear next step.\n\nMy background:\n{{background}}',
      },
      {
        id: 'linkedin-headline',
        title: 'LinkedIn headline and About',
        body: 'Write five LinkedIn headlines and a short About section for me. I’m a {{what I do}} looking for {{what I want next}}. Headlines under 120 characters, no buzzwords like “passionate” or “guru”. The About section: three short paragraphs, first person, ending with what I’d like people to contact me about.',
      },
      {
        id: 'company-research',
        title: 'Research a company in ten minutes',
        body: 'I have an interview at {{company}} for a {{role}} role. Tell me what I should know: what they sell and to whom, how they make money, recent news worth mentioning, likely challenges for this team, and three smart questions to ask. Mark anything you’re unsure of so I can check it.',
      },
      {
        id: 'interview-questions',
        title: 'Likely interview questions',
        body: 'List the {{questions #|10}} questions I’m most likely to be asked in an interview for {{role}} at a {{company type|startup|large company|charity|public sector}} employer, with what each one is really testing. Put the hardest first.',
      },
      {
        id: 'star-answers',
        title: 'Practise with STAR answers',
        body: 'Help me answer “{{question}}” using the STAR method (situation, task, action, result). Ask me three short questions about a real example first, wait for my answers, then write a 90-second answer from them in plain spoken English.',
      },
      {
        id: 'mock-interview',
        title: 'A mock interview',
        body: 'Run a mock interview for a {{role}} role. Ask me one question at a time and wait for my answer. After each answer, give one thing that worked and one thing to sharpen, then ask the next question. Stop after {{rounds #|6}} questions and sum up my two biggest improvements.',
      },
      {
        id: 'salary',
        title: 'Plan the salary talk',
        body: 'I’ve been offered {{offer}} for a {{role}} job in {{city}}. Help me plan how to ask for more: a realistic range to aim for with how to check it, the exact words for my first reply, and what to say if they say the budget is fixed. {{extras ?|Include things to ask for besides salary, like leave or training.}}',
      },
      {
        id: 'thank-you',
        title: 'Thank-you note after the interview',
        body: 'Write a short thank-you email to {{interviewer}} after my interview for {{role}} today. Mention {{one thing we talked about}}, add one sentence on why I’d be good at the job, and keep it under 120 words. No grovelling.',
      },
      {
        id: 'follow-up',
        title: 'A follow-up when they go quiet',
        body: 'It’s been {{days #|10}} days since my interview for {{role}} at {{company}} and I haven’t heard back. Write a polite, brief follow-up email that restates my interest and asks about the timeline, without sounding impatient.',
      },
      {
        id: 'decline-offer',
        title: 'Turn down an offer kindly',
        body: 'Write a gracious email turning down the {{role}} offer from {{company}}. I’m saying no because {{reason|I’ve accepted another role|the timing isn’t right|the package doesn’t work for me}}. Thank them by name, keep the door open, and keep it to four sentences.',
      },
    ],
  },
  {
    id: 'small-shop',
    title: 'Small shop',
    blurb: 'Words for a shop of one: listings, posts and replies',
    month: '2026-12',
    paper: 'butter',
    object: 'business',
    tag: 'small-shop',
    prompts: [
      {
        id: 'product-description',
        title: 'Product description that sells',
        body: 'Write a product description for {{product}}, sold to {{customer}}. Lead with what it does for them, then the details that matter (size, material, care), then one line that answers the most common doubt. Under {{words #|120}} words. Warm, plain, no exclamation marks.',
      },
      {
        id: 'listing-title',
        title: 'Marketplace listing titles',
        body: 'Write ten listing titles for {{product}} on {{platform|Etsy|Amazon|eBay|my own shop}}. Put the words buyers search for first, stay under 80 characters, and don’t repeat the same opening twice.',
      },
      {
        id: 'about-us',
        title: 'Our story, short',
        body: 'Write an About page for my shop, {{shop name}}. Here’s how it started: {{how it started}}. Three short paragraphs: why it exists, how things are made or chosen, and what a customer can expect. First person, friendly, no clichés like “passion” or “journey”.',
      },
      {
        id: 'week-of-posts',
        title: 'A week of social posts',
        body: 'Plan {{posts #|5}} posts for {{platform|Instagram|Facebook|TikTok|LinkedIn}} for my shop selling {{what I sell}}. Mix: one behind the scenes, one customer favourite, one tip, one new item, one question for followers. For each: the idea, the caption, and what to photograph.',
      },
      {
        id: 'sale-announcement',
        title: 'Announce a sale',
        body: 'Write a short announcement for {{sale}} that ends on {{end date @}}. One version for email (subject line plus 80 words) and one for social media (under 40 words). Make the deadline clear without shouting.',
      },
      {
        id: 'newsletter',
        title: 'A newsletter people open',
        body: 'Write this month’s email newsletter for {{shop name}}. News to share: {{news}}. Give me three subject lines to choose from, then a newsletter under 250 words with one story, one product and one small personal note.',
      },
      {
        id: 'customer-reply',
        title: 'Reply to an unhappy customer',
        body: 'A customer wrote: “{{their message}}”. Write a reply that thanks them, owns what went wrong without excuses, says exactly what I’ll do ({{fix|a refund|a replacement|a discount on the next order}}), and keeps it short and human.',
      },
      {
        id: 'review-reply',
        title: 'Answer a public review',
        body: 'Write a public reply to this {{stars #|2}}-star review: “{{review}}”. Calm, kind and brief, the kind of reply that reassures the next reader more than the reviewer.',
      },
      {
        id: 'faq',
        title: 'FAQ from real questions',
        body: 'Here are questions customers have asked me:\n{{questions}}\n\nGroup them and write a short FAQ: plain answers, the most asked first, and nothing I haven’t told you is true.',
      },
      {
        id: 'pricing',
        title: 'Check my prices',
        body: 'Help me price {{product}}. Materials cost {{materials}}, it takes {{hours}} hours to make, and similar items sell for {{market price}}. Show the cost per item, a price with a healthy margin, and how it compares. Tell me plainly if I’m undercharging.',
      },
      {
        id: 'shipping-policy',
        title: 'Shipping and returns, clearly',
        body: 'Write a clear shipping and returns policy for a small shop selling {{what I sell}} from {{country}}. Processing time: {{days #|3}} days. Returns: {{returns|within 14 days, unused|within 30 days|no returns on custom items}}. Short headings, plain sentences, no legal fog.',
      },
      {
        id: 'wholesale-pitch',
        title: 'Pitch to a stockist',
        body: 'Write a short email pitching my products to {{shop}}, a shop that sells {{what they sell}}. Say why my {{product}} suits their customers, give wholesale terms ({{terms}}), and offer to send samples. Under 150 words.',
      },
      {
        id: 'market-stall',
        title: 'Plan a market stall',
        body: 'I’m doing a stall at {{market}} on {{date @}}. Make me a checklist: what to bring, how to lay out the table to draw people in, three things to say to someone who stops, and how to take payment smoothly.',
      },
      {
        id: 'slow-month',
        title: 'Ideas for a slow month',
        body: 'Sales are slow this month for my shop selling {{what I sell}} to {{customer}}. Give me {{ideas #|8}} low-cost ideas I could start this week, each with the effort it takes and why it might work. Nothing that needs a big ad budget.',
      },
    ],
  },
  {
    id: 'thesis-season',
    title: 'Thesis season',
    blurb: 'Reading, structure and the last read-through',
    month: '2026-12',
    paper: 'lilac',
    object: 'research',
    tag: 'thesis',
    prompts: [
      {
        id: 'narrow-topic',
        title: 'Narrow a topic to a question',
        body: 'My broad topic is {{topic}} in {{field}}. Help me narrow it to a research question I can answer in {{months #|6}} months. Offer five options, each with why it matters, what data it would need, and how risky it is.',
      },
      {
        id: 'reading-plan',
        title: 'A reading plan',
        body: 'I’m researching {{question}}. Suggest the kinds of sources and the key debates I should read first, in a sensible order, with search terms for {{database|Google Scholar|JSTOR|PubMed|my library}}. Don’t invent paper titles: tell me what to look for instead.',
      },
      {
        id: 'summarise-paper',
        title: 'Summarise a paper for my notes',
        body: 'Summarise this paper for my research notes: the question, method, main findings, limits, and how it relates to my question ({{my question}}). Quote the sentences you rely on so I can check them.\n\n{{paper text}}',
      },
      {
        id: 'literature-map',
        title: 'Map the literature',
        body: 'Here are my notes on the sources I’ve read:\n{{notes}}\n\nGroup them into themes, show where they agree and disagree, and point out the gap my project could fill. A table, then one paragraph.',
      },
      {
        id: 'outline',
        title: 'Chapter outline',
        body: 'Draft an outline for a {{length|10,000-word dissertation|master’s thesis|PhD chapter}} on {{question}}. For each section: its job in the argument, what goes in it, and a rough word count.',
      },
      {
        id: 'methods-check',
        title: 'Check my method',
        body: 'Here is my planned method:\n{{method}}\n\nPlay a careful examiner. What are its weaknesses, what threats to validity should I name, and what would make it stronger within a student’s means?',
      },
      {
        id: 'argument-paragraph',
        title: 'Tighten a paragraph',
        body: 'Tighten this paragraph from my {{chapter}}. Keep my argument and my voice, make the claim clear in the first sentence, cut filler, and point out any claim that needs a citation.\n\n{{paragraph}}',
      },
      {
        id: 'abstract',
        title: 'Write the abstract',
        body: 'Write a {{words #|250}}-word abstract from this summary of my thesis: background in one sentence, the question, the method, the main findings, and why they matter.\n\n{{summary}}',
      },
      {
        id: 'viva-prep',
        title: 'Viva and defence practice',
        body: 'I’m defending a thesis on {{topic}}. Ask me one hard examiner’s question at a time and wait for my answer. After each, tell me what was strong and what an examiner would push on. {{rounds #|8}} questions.',
      },
      {
        id: 'supervisor-email',
        title: 'Email to my supervisor',
        body: 'Write a short email to my supervisor, {{name}}. Update: {{progress}}. I need help with: {{question}}. Suggest a meeting before {{date @}}. Clear and respectful, under 150 words.',
      },
      {
        id: 'final-read',
        title: 'The last read-through',
        body: 'Proofread this section of my thesis. Fix spelling, grammar and consistency ({{spelling|British|American}} spelling), and list any sentence that’s unclear instead of rewriting it. Don’t change my meaning.\n\n{{text}}',
      },
    ],
  },
  {
    id: 'product-photos',
    title: 'Product photos',
    blurb: 'Studio shots for image AI, with no studio',
    month: '2026-12',
    paper: 'rose',
    object: 'image',
    tag: 'product-photos',
    prompts: [
      { id: 'white-studio', title: 'Clean white studio', body: 'Product photo of {{product}} on a seamless white background, soft even studio light from both sides, a gentle shadow beneath, sharp focus across the whole product, centred, {{ratio|1:1|4:5|3:2}}.' },
      { id: 'lifestyle-kitchen', title: 'In a sunny kitchen', body: 'Lifestyle photo of {{product}} on a wooden kitchen counter in morning sunlight, a plant and a coffee cup softly out of focus behind, warm natural colours, shot at eye level with a 50mm lens.' },
      { id: 'flat-lay', title: 'Flat lay from above', body: 'Top-down flat lay of {{product}} with {{props}} arranged around it on a {{surface|linen|marble|kraft paper|terrazzo}} surface, even daylight, plenty of space around the edges, tidy and calm.' },
      { id: 'hero-dark', title: 'Dark and dramatic', body: 'Moody hero shot of {{product}} on dark slate, one hard side light with deep shadows, a thin rim of light along its edge, black background, premium and quiet.' },
      { id: 'in-hand', title: 'Held in a hand', body: 'Close-up photo of a hand holding {{product}}, natural skin tones, shallow depth of field, soft window light, a blurred {{setting|café|street|living room|office}} behind.' },
      { id: 'scale', title: 'Show the size', body: 'Photo of {{product}} beside everyday objects that show its size ({{objects|a phone and keys|a coffee mug|a hand}}), on a light neutral surface, even light, realistic proportions.' },
      { id: 'colourways', title: 'Every colour in a row', body: 'Product photo of {{product}} in {{colours #|4}} colourways lined up side by side on a pale background, identical angle and lighting for each, evenly spaced.' },
      { id: 'detail', title: 'Texture close-up', body: 'Macro photo of the {{detail|stitching|surface texture|label|clasp}} on {{product}}, raking light that shows the texture, extremely sharp, the rest falling softly out of focus.' },
      { id: 'outdoor', title: 'Out in nature', body: 'Photo of {{product}} outdoors on {{ground|a mossy rock|sand|a forest floor|a picnic blanket}}, golden hour light, soft background, natural and unstaged.' },
      { id: 'pastel-pop', title: 'Pastel colour block', body: 'Playful product photo of {{product}} on a {{colour}} paper backdrop with a matching block shape beside it, hard sun-like light with crisp shadows, bold and graphic.' },
      { id: 'floating', title: 'Floating with motion', body: 'Photo of {{product}} floating in mid-air at a slight angle, with {{elements|splashing water|flying ingredients|falling petals}} around it frozen in motion, clean background, crisp and energetic.' },
      { id: 'packaging', title: 'Unboxing moment', body: 'Photo of {{product}} half out of its {{packaging}}, tissue paper folded back, on a soft-lit table, an inviting first-look feeling, slightly from above.' },
      { id: 'model-wearing', title: 'Worn by a person', body: 'Natural photo of a person wearing {{product}}, candid relaxed pose, {{setting|city street|studio with a grey backdrop|park}}, soft light, the product clearly in focus, face partly out of frame.' },
      { id: 'seasonal', title: 'Seasonal scene', body: 'Product photo of {{product}} in a {{season|winter|spring|summer|autumn}} scene with fitting props kept small and tasteful, warm and inviting, the product the clear hero.' },
      { id: 'banner', title: 'Web banner with room for words', body: 'Wide banner photo of {{product}} placed on the {{side|right|left}} third of the frame, simple soft background with empty space on the other side for a headline, 16:9, even light.' },
    ],
  },
  {
    id: 'plan-a-trip',
    title: 'Plan a trip',
    blurb: 'From where to go to what to pack',
    month: '2026-12',
    paper: 'sky',
    object: 'productivity',
    tag: 'travel',
    prompts: [
      {
        id: 'where-to-go',
        title: 'Where should I go?',
        body: 'Suggest five places for a {{days #|5}}-day trip in {{month}} from {{home city}}. I like {{what I like}} and my budget is {{budget|tight|middling|comfortable}}. For each: why it fits, rough cost, and the weather to expect.',
      },
      {
        id: 'itinerary',
        title: 'Day-by-day plan',
        body: 'Plan {{days #|4}} days in {{place}} for {{who|me alone|two of us|a family with kids|a group of friends}}. Morning, afternoon and evening for each day, grouped by area so we don’t cross town twice, with one slow morning. Mark anything that needs booking ahead.',
      },
      {
        id: 'budget',
        title: 'What will it cost?',
        body: 'Estimate the cost of {{days #|5}} days in {{place}} for {{people #|2}} people: travel from {{home city}}, a place to stay, food, local transport and two paid activities. A low and a high figure for each, and three ways to spend less.',
      },
      {
        id: 'packing',
        title: 'Packing list',
        body: 'Make a packing list for {{days #|5}} days in {{place}} in {{month}}, carry-on only. Activities: {{activities}}. Group it by bag area, and list what I can skip because I can buy it there.',
      },
      {
        id: 'local-food',
        title: 'What to eat there',
        body: 'What should I eat in {{place}}? Ten local dishes with what they are, when people eat them, and what to say when ordering. Flag anything for my diet: {{diet|none|vegetarian|vegan|halal|gluten-free}}.',
      },
      {
        id: 'phrases',
        title: 'Phrases worth knowing',
        body: 'Give me the twenty phrases a visitor to {{country}} most needs, in the local language, with how to say each one and when to use it. Include polite forms and how to ask for help.',
      },
      {
        id: 'rainy-day',
        title: 'A rainy-day backup',
        body: 'It’s raining in {{place}} today. Suggest a full day indoors for {{who|me alone|two of us|a family with kids}}: places to go, where to eat, and how to get between them, with opening times to check.',
      },
      {
        id: 'with-kids',
        title: 'Keep the kids happy',
        body: 'We’re travelling to {{place}} with kids aged {{ages}}. Plan things they’ll love each day, the breaks we’ll need, and how to make the journey there easier. Keep it realistic, not packed.',
      },
      {
        id: 'documents',
        title: 'Before-you-go checklist',
        body: 'Make a checklist for travelling from {{home country}} to {{country}} leaving on {{departure @}}: documents, money, phone and data, health, bookings to confirm, and what to do at home before leaving. Tell me what to check on official sites rather than guessing rules.',
      },
      {
        id: 'trip-journal',
        title: 'Turn my notes into a trip story',
        body: 'Here are my notes from the trip to {{place}}:\n{{notes}}\n\nTurn them into a short story I can keep: one paragraph per day, in my voice, with the small moments kept in. {{post ?|Then write a short caption for sharing a photo from the trip.}}',
      },
    ],
  },
];

/** The newest month's first pack leads as the big cover; the rest follow as tiles. */
export function packsInOrder(packs: Pack[] = PACKS): Pack[] {
  return [...packs].sort((a, b) => b.month.localeCompare(a.month));
}

/** "December" from "2026-12". */
export const monthName = (month: string) =>
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(month.slice(5, 7)) - 1] ?? '';
