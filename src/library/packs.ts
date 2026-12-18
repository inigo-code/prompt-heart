// Prompt packs (Premium): sets of 10 to 15 prompts made for one job. A new pack each month arrives with an update over
// the air; the free library (prompts.ts) stays as it is, and nothing in it moves here. Blanks use the smart kinds
// (lib/templates.ts): {{name|A|B}} a choice, {{name #|5}} a number, {{name @}} a date, {{name ?|line}} a line to drop.
import type { ObjectName } from '@/components/Object3D';
import type { PaperKey } from '@/lib/paper';
import { POWER_PACKS } from '@/library/powerPacks';

export type PackPrompt = {
  /** Stable within the pack, so copies remember typed answers. Never reuse or rename. */
  id: string;
  title: string;
  body: string;
  /** Shown with the open prompt, never copied: what to switch on or attach first, or why it works in this AI. */
  tip?: string;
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
  /** Made for one AI, or for any: shown in the power row, not among the job packs. */
  power?: boolean;
  /** The AI it's made for, by its key in lib/ai.ts: Copy opens it, and saved prompts go in its category. */
  app?: string;
  prompts: PackPrompt[];
};

export const PACK_ID_PREFIX = 'pack:';

export const PACKS: Pack[] = [
  ...POWER_PACKS,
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

/** The power packs, in the order they're shown: one for each AI, then the one for any. */
export const powerPacks = (packs: Pack[] = PACKS): Pack[] => packs.filter((p) => p.power);

/** The job packs: the newest month's first one leads as the big cover; the rest follow as tiles. */
export function packsInOrder(packs: Pack[] = PACKS): Pack[] {
  return packs.filter((p) => !p.power).sort((a, b) => b.month.localeCompare(a.month));
}

/** "December" from "2026-12". */
export const monthName = (month: string) =>
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(month.slice(5, 7)) - 1] ?? '';
