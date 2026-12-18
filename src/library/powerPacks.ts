// Power packs (Premium): prompts written for one AI, around what that AI does best and how its makers say to talk to it
// (Anthropic's, OpenAI's, Google's and Perplexity's own guides; for Grok, its X search). Every prompt is our own writing.
// Checked against the apps' help pages on 2026-12-18, and a few prompts from each AI's pack were run in the real websites
// that day. These apps change fast: when a feature that a prompt or a tip names (Artifacts, Deep research, Study, Canvas,
// connected apps) is renamed or retired, fix it here.
import type { Pack } from '@/library/packs';

export const POWER_PACKS: Pack[] = [
  {
    id: 'claude-power',
    title: 'Claude power pack',
    blurb: 'Long documents, your own voice, and small apps it builds for you',
    month: '2026-12',
    paper: 'butter',
    object: 'writing',
    tag: 'claude',
    power: true,
    app: 'claude',
    prompts: [
      {
        id: 'read-long-document',
        title: 'Read a long document properly',
        tip: 'Claude does best with the long text first and the question last, and when it finds its quotes before it answers.',
        body: `<document>
{{document}}
</document>

I need to {{what I need to do}}.

First find the passages that matter for this and copy them word for word inside <quotes> tags. Then answer using only those quotes, and say after each point which quote it rests on. If the document doesn’t cover something I need, say so plainly instead of filling the gap. Finish with the {{questions #|3}} questions I should ask whoever wrote it.`,
      },
      {
        id: 'compare-documents',
        title: 'Compare two documents',
        tip: 'The tags keep the two texts apart, so Claude can tell which one said what.',
        body: `<document name="A">
{{first document}}
</document>

<document name="B">
{{second document}}
</document>

Compare A and B for someone who has to {{decision}}. Give me a table of every difference that matters: what A says, what B says (short exact quotes), and what it means for me. Put the biggest difference first. Then list anything one of them covers and the other leaves out, and tell me which you’d choose and why.`,
      },
      {
        id: 'write-in-my-voice',
        title: 'Write in my voice',
        tip: 'Use three real samples that differ from each other. Examples steer Claude better than describing your style.',
        body: `<examples>
<example>
{{sample 1}}
</example>
<example>
{{sample 2}}
</example>
<example>
{{sample 3}}
</example>
</examples>

These are things I wrote. Study how I open, how long my sentences run, which words I reach for and what I never do. Tell me what you noticed in five short lines.

Then write {{what to write}} for {{who will read it}} in that same voice. It goes out under my name, so people who know me should believe I wrote it. Use my habits, but don’t reuse my sentences.`,
      },
      {
        id: 'build-small-app',
        title: 'Build me a small app',
        tip: 'Claude makes this as an Artifact, on every plan. Use a normal chat: an incognito one can’t publish it.',
        body: `Build a small app as an Artifact: {{what the app does}}.

I’ll use it on my phone, {{when and where I use it}}, so make it work with one thumb and in a hurry. Go beyond the basics: think about what I’d want on the tenth use, not only the first. Design every state, including before anything is entered and when I type something wrong, and make errors say how to fix them. Give it a look that suits the subject, not a generic template.

When it’s done, tell me in three lines what it does, what you decided for me, and what you’d add next.`,
      },
      {
        id: 'app-with-claude-inside',
        title: 'An app with Claude inside',
        tip: 'Artifacts can ask Claude things themselves. Anyone you share it with uses their own Claude account.',
        body: `Build an Artifact that has Claude working inside it: {{what it should help with}}.

The person using it is {{who uses it}}. They give it {{what they type in}}, and it should use Claude to give back {{what they get back}}. Write the instructions it sends to Claude carefully, with the role, the rules and the exact shape of the answer, and show me those instructions too so I can change them.

Show that it’s working while it thinks, let people ask for another version, and handle an empty or odd answer without breaking.`,
      },
      {
        id: 'interactive-lesson',
        title: 'Turn a topic into an interactive lesson',
        tip: 'Best for things you understand by moving them: science, money, music, maps.',
        body: `Make an interactive Artifact that teaches {{topic}} to {{who is learning|a curious adult|a school student|a beginner at work}}.

Choose the one idea everything else depends on, and build the lesson around something I can drag, change or play with to see it happen. Explain each step in a sentence or two next to the thing that moves. Add {{questions #|4}} questions that check I understood, and when I’m wrong, show me why using the same model. No walls of text.`,
      },
      {
        id: 'human-prose',
        title: 'Make it read like a person wrote it',
        tip: 'Telling Claude what to do, and why, works better than a list of things to avoid.',
        body: `<draft>
{{draft}}
</draft>

Rewrite this for {{who will read it}}. They’ll read it once, quickly, and decide whether to trust me, so it should sound like one person talking to another.

Write in flowing paragraphs with sentences of different lengths. Say each thing once, in plain words, with a concrete detail wherever the draft is vague. Keep every fact and figure exactly as it is, and mark anything you think is missing in [square brackets]. After the rewrite, list the three changes that made the most difference.`,
      },
      {
        id: 'contract-check',
        title: 'Check a contract before I sign',
        tip: 'A careful first read, not legal advice. Take out names and numbers you don’t want to share.',
        body: `<contract>
{{contract}}
</contract>

I’m the {{my side|tenant|employee|freelancer|customer}} and I’m thinking of signing this. Go through it clause by clause and find everything that could cost me money, time or rights. For each one give:
- the exact words
- what they mean in plain language
- how worried I should be (high, medium, low) and why
- the change I could ask for, written so I can send it

Report everything you find, including things you’re unsure about, and mark those as unsure. Then list what a fair contract of this kind usually has that this one doesn’t, and what I should ask a lawyer.`,
      },
      {
        id: 'code-review',
        title: 'A code review that finds everything',
        tip: 'Asking for every finding, each with a severity, keeps Claude from leaving out the small ones.',
        body: `<code>
{{code}}
</code>

This {{language|TypeScript}} code is meant to {{what it should do}}. Review it as the senior engineer who’ll be woken up when it breaks.

Report every problem you find, even ones you’re not certain of, and give each a severity and how sure you are. For each: the line, the input or situation that triggers it, what goes wrong, and the fix as code. Cover wrong results first, then security, then slowness, then clarity. Don’t rewrite parts that are fine. End with the one test you’d add first.`,
      },
      {
        id: 'project-instructions',
        title: 'Set up a Claude Project',
        tip: 'Paste the result into a Project’s instructions. The free plan has Projects too.',
        body: `Write the instructions for a Claude Project I’ll use for {{what the project is for}}.

About me and the work: {{background}}
What a great answer looks like: {{what good looks like}}

Write them as you’d brief a brilliant new colleague who knows nothing about how I work. Give the reason behind each rule, because that helps you apply it to cases I didn’t think of. Cover the role, what to do by default, when to ask me first, the format of answers, and one short example of a good answer inside <example> tags.

Then list the {{files #|5}} files I should add to the project, most useful first.`,
      },
      {
        id: 'slide-deck',
        title: 'A presentation worth sitting through',
        tip: 'Claude makes the slides as an Artifact. You can export them to PowerPoint or PDF.',
        body: `<material>
{{notes, facts and figures}}
</material>

Create a presentation of {{slides #|8}} slides on {{topic}} for {{audience}}. By the end they should {{what they should do}}.

Start with the story: one sentence per slide that makes sense read on its own, top to bottom. Then design it. Each slide makes one point, its title says that point in full, and a chart or picture does the work wherever there are numbers. Keep the look consistent and suited to the audience. Use only facts from my material, and mark gaps I need to fill. Add short speaker notes.`,
      },
      {
        id: 'find-what-we-decided',
        title: 'Find what we decided',
        tip: 'Searching your past chats needs a paid Claude plan.',
        body: `Search our past chats about {{topic}}.

Tell me what we decided and when, what we left open, and anything I said I’d do. If we changed our minds along the way, show the earlier version and what changed it. Keep what the chats really say apart from what you’re guessing. Then pick up where we left off: tell me the next step and start on it.`,
      },
    ],
  },
  {
    id: 'chatgpt-power',
    title: 'ChatGPT power pack',
    blurb: 'Finished work, daily briefs, and pictures with the words right',
    month: '2026-12',
    paper: 'lime',
    object: 'productivity',
    tag: 'chatgpt',
    power: true,
    app: 'chatgpt',
    prompts: [
      {
        id: 'finish-the-job',
        title: 'Do it, don’t ask me',
        tip: 'ChatGPT follows you closely when you say how far to go and how long the answer should be.',
        body: `{{task}}

Take this all the way to a finished result. Don’t stop at a plan, and don’t ask me questions you can settle with a sensible guess: choose, carry on, and tell me what you assumed. Before you answer, check the result against what I asked for and fix what’s missing.

Lead with the finished thing. After it, in at most {{lines #|4}} short lines, give your assumptions and the one decision that really is mine to make.`,
      },
      {
        id: 'judge-my-idea',
        title: 'Stop agreeing with me',
        tip: 'If it gives in when you push back, reply: “Judge that on its merits. Did I give you a new fact?”',
        body: `Here’s my idea: {{idea}}

Judge it on its merits. I’d rather be corrected than pleased.

First line: your verdict in one sentence, either do it, change it or drop it. Then exactly three short paragraphs: the strongest reason for that verdict, the assumption most likely to be wrong, and the cheapest way to test it within {{time|a day|a week|a month}}. At most {{words #|150}} words in all, with no tables, no praise and no summary of what I said.

If I argue back, change your mind only when I bring a new fact or a better reason, and tell me which one it was.`,
      },
      {
        id: 'deep-research',
        title: 'A research report I can check',
        tip: 'Choose Deep research from the + menu first. How many reports you get depends on your plan.',
        body: `Research {{question}}. I’ll use the answer to {{what it is for}}.

Scope: {{place or market}}, from {{how far back|the last 12 months|the last 3 years|any time}}. Prefer original sources such as official data, studies and the organisations involved, over articles about them.

Report:
1. The answer in three sentences, with how sure you are.
2. The findings that support it, each with its source and date.
3. Where good sources disagree, and who is more believable and why.
4. What you looked for and couldn’t find.
5. What I should do next.

Put comparisons in a table. If a number appears in only one place, say so.`,
      },
      {
        id: 'study-session',
        title: 'Study with me',
        tip: 'Best with Study on: type @study in the message box and choose it, or look in the + menu.',
        body: `I’m studying {{topic}} for {{what it is for|an exam|work|my own interest}} and I have {{minutes #|30}} minutes.

Start by asking me two questions to see what I already know. Then teach me in small steps: one idea, one example, one question for me. Wait for my answer each time. If I’m wrong, give me a hint before the answer. Bring back the things I got wrong later in the session.

When time’s nearly up, give me a five-question test, mark it honestly, and tell me the one thing to revise tomorrow.`,
      },
      {
        id: 'morning-brief',
        title: 'A brief every morning',
        tip: 'Send it and ChatGPT sets up a scheduled task. The free plan keeps three, each running once a day at most.',
        body: `Every {{days|weekday|day|Monday}} at {{time|7:00 am}}, send me a short brief on {{topics}}.

Search for what’s new since the last one. Give me at most {{items #|5}} items, the most important first. For each: what happened in one sentence, why it matters to someone who {{about me}}, and a link. Skip anything that’s only a rumour or a repeat of the last brief. If nothing important happened, say so in one line instead of padding it out.`,
      },
      {
        id: 'keep-watch',
        title: 'Keep watch for me',
        tip: 'ChatGPT checks on a schedule and tells you. Turn its notifications on.',
        body: `Keep checking for this and let me know when it happens: {{what to watch for}}.

It counts only if {{what must be true}}. Check the official page or the original source, not posts repeating it. When it happens, tell me what changed, when, the link, and what I should do first. Don’t message me when nothing has changed. Stop on {{end date @}}.`,
      },
      {
        id: 'edit-one-thing',
        title: 'Change one thing in a photo',
        tip: 'Attach the photo. Saying what must stay matters as much as the change, so make one change at a time.',
        body: `Edit the attached photo. Change only this: {{what to change}}.

Keep everything else exactly as it is: the composition, the framing, the light, the colours, the background and any text. If there are people, don’t change their faces, hair, expressions, skin or bodies. Match the new part to the photo’s own light, shadows, grain and focus, so it looks as if it was always there. Do not change anything else.`,
      },
      {
        id: 'poster-with-text',
        title: 'A poster with the words spelled right',
        tip: 'Use a normal chat, as temporary chats can’t make pictures. If a letter is wrong, ask it to fix only that line.',
        body: `Create a {{format|portrait poster|square post|wide banner}} for {{what it is for}}.

Scene: {{what it shows}}
Style: {{style|bold flat illustration|real photograph|vintage print|clean and modern}}

Text, each line exactly once, spelled exactly like this, clear and easy to read:
Headline: "{{headline}}"
Smaller line: "{{second line}}"

Make the headline readable from across a room, with calm space around it. No other text, no logos and no watermarks.`,
      },
      {
        id: 'same-character',
        title: 'One character, many pictures',
        tip: 'Use a normal chat, not a temporary one, and stay in it so the character carries over.',
        body: `Design a character: {{who they are}}, in this style: {{style|soft 3D|ink and watercolour|flat and bold|comic}}.

First make one picture of them from head to toe on a plain background, and write down what must never change: face, hair, body shape, clothes, colours, and one small detail that makes them easy to recognise.

Then, each time I describe a scene, draw the same character in it. Change only the pose, the expression and the place. The first scene is: {{first scene}}.`,
      },
      {
        id: 'read-my-spreadsheet',
        title: 'Ask my spreadsheet',
        tip: 'Attach the file before you send it.',
        body: `I’ve attached {{what the file is}}. I want to know: {{question}}

First tell me what each column seems to mean and any problems you see: blanks, duplicates, odd values, mixed formats. Say how you’ll handle them, and don’t change my data silently.

Then calculate the answer, don’t estimate it. Lead with the answer in one sentence, show one chart that makes it obvious, and give the figures behind it. Add the {{surprises #|2}} most surprising things in the data that I didn’t ask about, and say what the data can’t tell me.`,
      },
      {
        id: 'about-me-check',
        title: 'What do you know about me?',
        tip: 'Uses ChatGPT’s memory, so it works best once you’ve used it for a while with memory on.',
        body: `Using your memory and what you can see of our past chats, tell me what you know about me that’s relevant to {{part of my life|my work|my goals|how I like answers}}.

Split it into: things I told you, things you worked out, and things that may be out of date. For each thing you worked out, say what made you think so. Ask me about the three you’re least sure of, one at a time, and correct what you remember from my answers. Then tell me the most useful thing you could do for me that I’ve never asked for.`,
      },
      {
        id: 'custom-instructions',
        title: 'Write my custom instructions',
        tip: 'Paste the result into ChatGPT’s settings, under Personalization.',
        body: `Write custom instructions for my ChatGPT, so every answer suits me without my asking.

About me: {{about me}}
What I use it for most: {{what I use it for}}
Answers I like: {{answers I like|short and direct|detailed with reasons|step by step|warm and chatty}}
What annoys me: {{what annoys me}}

Write short rules, each clear enough that I could tell when it’s broken. Include how long answers should be, how to open them, when to ask and when to just get on with it, and what to do when you’re not sure. Make sure no two rules pull against each other. Then answer one question I might ask, the usual way and the new way, so I can see the difference.`,
      },
    ],
  },
  {
    id: 'gemini-power',
    title: 'Gemini power pack',
    blurb: 'Your Gmail, Maps and Drive, plus video, sound and photos',
    month: '2026-12',
    paper: 'sky',
    object: 'image',
    tag: 'gemini',
    power: true,
    app: 'gemini',
    prompts: [
      {
        id: 'inbox-catch-up',
        title: 'Catch me up on my inbox',
        tip: 'Connect Gmail in Gemini’s settings first. If it doesn’t look there by itself, type @ and choose Gmail.',
        body: `@Gmail Go through my email from the last {{days #|3}} days.

Make three lists: needs a reply from me, has a date or a deadline, and good to know. For each one give who it’s from, what they want in one line, and by when. Leave out newsletters, offers and automatic notices, but tell me how many you left out.

Then take the {{replies #|2}} most urgent and write a short reply to each in a {{tone|friendly|formal|brief}} tone. Show me the drafts. Don’t send anything.`,
      },
      {
        id: 'plan-my-week',
        title: 'Plan my week from my calendar',
        tip: 'Uses Google Calendar and Gmail together, so connect both in Gemini’s settings first.',
        body: `Look at my @Google Calendar for the week starting {{week starting @}} and at recent messages in @Gmail about those events.

This week I most need to {{main goal}}. Show me the week day by day: what’s fixed, what clashes, what needs preparing and where I have real free time of an hour or more. Suggest when to work on my main goal, and which meetings could be shorter, moved or dropped. Give me detail here, not only a summary. Ask before you add or change anything.`,
      },
      {
        id: 'trip-from-email',
        title: 'Build my trip from my bookings',
        tip: 'Finds your bookings in Gmail and places in Google Maps, so connect both first.',
        body: `Find my bookings for my trip to {{place}} in @Gmail: flights, trains, hotels and tickets. Put them in order with dates, times, addresses and booking numbers, and point out any gap or clash.

Then use @Google Maps to plan each day around them. I like {{what I like}} and I’m travelling {{company|alone|as a couple|with children|with older parents}}. Keep each day in one part of town, give the travel time between stops, and add one place to eat near where I’ll be. Mark anything I should book now.`,
      },
      {
        id: 'video-to-notes',
        title: 'Turn a YouTube video into notes',
        tip: 'Paste the link in the blank, then check one or two of the times it gives you.',
        body: `@YouTube {{video link}}

Go through this video for me. I want to {{what I want from it}}.

Give me the main point in two sentences, then notes in the order of the video with the time each part starts, so I can jump to it. Include every step, figure and name that matters. Say which claims I should check for myself. Finish with the {{minutes #|3}} minutes most worth watching, and why.`,
      },
      {
        id: 'find-in-drive',
        title: 'Find it in my Drive',
        tip: 'Connect Google Drive first. Say what you remember, even if it’s vague.',
        body: `Search my @Google Drive for {{what I am looking for}}. I think it’s from around {{when}} and I remember {{what I remember}}.

Show me the files that fit, best match first, with the name, the date and the part that matches. Then, from the best one, answer this: {{question}}. Quote the lines you used and tell me which file they’re from. If two files disagree, show me both and say which is newer.`,
      },
      {
        id: 'listen-for-me',
        title: 'Notes from a recording',
        tip: 'Attach the recording. The free plan takes up to 10 minutes of audio; Google AI Pro and Ultra take up to 3 hours.',
        body: `I’ve attached a recording of {{what it is|a meeting|a lecture|an interview|a voice note}}.

Listen to all of it and write it up in detail, in {{language|English}}:
- What it was about, in three sentences
- Each topic in order, with the time it starts
- Decisions, and who made them
- Things to do: who, what and by when
- Questions nobody answered

Name the speakers if you can tell who they are, or call them Speaker 1 and Speaker 2. Mark words you couldn’t hear as [unclear] rather than guessing.`,
      },
      {
        id: 'watch-me-do-it',
        title: 'Watch me and coach me',
        tip: 'Attach a video, up to 5 minutes on the free plan. Keep your whole body, or your hands, in view.',
        body: `I’ve attached a video of me {{what I am doing}}. I’m {{level|a beginner|getting better|experienced}} and I want to {{what I want to improve}}.

Watch it through, then coach me. Start with one thing I do well. Then give the {{fixes #|3}} changes that would help most, in order. For each: the time in the video where I can see it, what’s happening, what it should look like instead, and one simple exercise to practise it. Tell me if something looks unsafe, and say what you can’t judge from this angle.`,
      },
      {
        id: 'what-is-this-fix-it',
        title: 'What’s wrong here, and can I fix it?',
        tip: 'Attach one wide photo and one close-up.',
        body: `Look at the attached photos of {{what it is}}. The problem: {{what is wrong}}

Based on the photos, tell me what you see, what the cause most likely is and what else it could be. Say what to check first to be sure. Then tell me if it’s safe to fix myself. If it is, give me detailed steps, the tools and parts I need, and a photo to take halfway so you can check my work. If it isn’t, tell me who to call and what to say so I’m not overcharged.`,
      },
      {
        id: 'blend-photos',
        title: 'Put my photos together',
        tip: 'Attach two pictures, in the order you describe them.',
        body: `Use the attached pictures to make one new image.

Take {{what to take from the first}} from the first picture and put it in {{the place in the second}} from the second. Keep its shape, colours, materials and any writing on it exactly as they are. Match the light, the shadows and the size so it looks like one photograph, taken with {{look|a phone in daylight|a studio camera|film at golden hour}}. Frame it {{framing|wide|square|tall, for a phone}}. Don’t add anything I haven’t mentioned.`,
      },
      {
        id: 'local-deep-research',
        title: 'Deep research, close to home',
        tip: 'First tap +, then More tools, then Deep Research. You can edit its plan before it starts.',
        body: `Help me choose {{what I am choosing}} near {{place}}. My budget is {{budget}} and it has to {{must have}}.

Look at official sites, local news, forums and recent reviews. Compare the best {{options #|5}} in a table: price, what’s good, what people complain about, distance, and how recent the information is. Tell me which you’d pick and which to avoid. List what I should ask before I pay, and anything you couldn’t confirm.`,
      },
      {
        id: 'everything-then-ask',
        title: 'Give it everything, then ask',
        tip: 'Gemini is brief unless you ask for detail, and Google’s guide puts the question after the material.',
        body: `{{notes or text}}

Based on the information above, {{question}}

Use only what’s above. Where something isn’t there, say “not in what you gave me”, and you may then add what you know, clearly marked as your own. Work out any figures step by step and check them. Give me a full, detailed answer with headings, not a summary, and finish with the three lines I should remember.`,
      },
      {
        id: 'notes-to-quiz',
        title: 'Turn my notes into a quiz page',
        tip: 'First tap +, then More tools, then Canvas. You can keep changing the page by asking.',
        body: `Here are my notes on {{subject}}:
{{notes}}

Make an interactive page from them. At the top, a diagram that shows how the main ideas connect. Below it, a quiz of {{questions #|10}} questions that gets harder, mixing choices and short answers. After each answer, explain why it’s right or wrong using my notes. At the end, show which ideas I’m weak on and let me try only those again. Make it work well on a phone.`,
      },
    ],
  },
  {
    id: 'grok-power',
    title: 'Grok power pack',
    blurb: 'What people are saying on X right now, and how much of it is true',
    month: '2026-12',
    paper: 'stone',
    object: 'marketing',
    tag: 'grok',
    power: true,
    app: 'grok',
    prompts: [
      {
        id: 'pulse-on-x',
        title: 'What is X saying right now?',
        tip: 'Naming X and a time window points Grok at live posts, not at what it already knew.',
        body: `Search X for posts about {{topic}} from the last {{window|24 hours|6 hours|7 days}}.

Tell me the {{themes #|4}} main things people are saying, biggest first. For each: roughly how common it is, who is saying it (customers, experts, fans, critics), and two typical posts with links. Then give the overall mood and whether it’s changing. Point out anything that looks like bots, adverts or one joke repeated. If there aren’t many real posts, say so.`,
      },
      {
        id: 'breaking-news',
        title: 'Breaking news: what is confirmed?',
        tip: 'Ask again in an hour: “What changed since your last answer?”',
        body: `What’s happening with {{event}}? Search X and the web for the last {{window|3 hours|12 hours|24 hours}}.

Give me a timeline with times and links, then three lists:
- Confirmed: by officials, or by two or more independent news organisations
- Reported: by one credible source or someone who was there
- Not confirmed: claims going round with nothing behind them

Treat a post as what one person said, not as proof, however many times it’s been shared. Give the time of the newest thing you found, and tell me what to watch for next.`,
      },
      {
        id: 'trace-a-claim',
        title: 'Trace a viral claim to its start',
        tip: 'Paste the post’s words or its link.',
        body: `Trace this claim: {{claim}}

Search X and the web. Start with a verdict in one line: true, false, misleading or not proven, and how sure you are.

Then give me a timeline, from the earliest post or article you can find to today. One line for each step: the date, who said it, how the words, picture or number changed, and a link. Mark the step that made it big. If you can’t link a step, say so.

Then find the original clip, photo, study or document, link it, and tell me what it really shows next to what people say it shows. Check whether any picture is older or from somewhere else. End by saying if an even earlier source could exist that you can’t see.`,
      },
      {
        id: 'both-sides-on-x',
        title: 'Both sides at their best',
        tip: 'Good for arguments where each side only sees its own posts.',
        body: `People on X are arguing about {{topic}}. Search X for the best posts on each side from the last {{window|week|month|3 months}}, judged by how good the argument is, not by likes.

For each side: its case in three sentences that its own supporters would agree with, the two strongest posts with links, and its weakest point. Then show what they’re really disagreeing about: facts, values, or two different questions. Check the main factual claims on the web and tell me who has them right. Don’t give me a fake balance if the evidence is clearly on one side.`,
      },
      {
        id: 'what-account-says',
        title: 'What has this account been saying?',
        tip: 'For public accounts: companies, officials, teams, creators.',
        body: `Search X for posts from {{account handle}} over the last {{window|month|3 months|year}} about {{topic}}.

Summarise what they’ve said, with dates and links. Show where their position stayed the same and where it moved, with the before and after posts side by side. Separate what they posted from what others say they said. List anything they promised and whether it’s happened yet. Stick to their public posts, and leave out guesses about their private life.`,
      },
      {
        id: 'before-i-buy',
        title: 'What owners really say',
        tip: 'People often complain on X before it shows up in reviews.',
        body: `I’m thinking of buying {{product}} for {{how I would use it}}. Search X and the web for what people who own it have said in the last {{window|3 months|6 months|year}}.

Leave out adverts, paid posts, giveaways and people who haven’t used it. Tell me the problems that come up again and again, how soon they start, and whether the company fixes them. Then what owners still love after the first month. Link two real posts for each. Finish with: buy, wait or skip, what would change your mind, and one alternative that owners switched to.`,
      },
      {
        id: 'follow-live',
        title: 'Follow an event live',
        tip: 'Stay in the same chat and just say “update” to get only what’s new.',
        body: `Follow {{event}} for me using X and the web. I care most about {{what I care about}}.

Right now, tell me where things stand in two sentences, then the {{updates #|5}} newest developments with times and links, newest first. Use posts from people who are there and from official accounts before commentary. Add the best moment people are sharing.

When I say “update”, search again and give me only what’s new since your last message, and say how long ago the newest post was.`,
      },
      {
        id: 'who-to-follow',
        title: 'Who is worth following?',
        tip: 'Open a few of the accounts before you follow them, as handles can be wrong.',
        body: `Search X for {{people #|10}} people worth following to learn about {{topic}}. I’m {{level|new to it|fairly experienced|an expert}}.

Choose people who do the work themselves and post useful things regularly, not the biggest accounts. Include a few who disagree with each other. Check that each has posted in the last month. For each give the handle, who they are, what they’re best on, and one recent post with a link that shows why. Then name three large accounts on this topic that I can skip, and why.`,
      },
      {
        id: 'post-ideas',
        title: 'Post ideas from what’s moving today',
        tip: 'These come from live conversations, so use them the same day.',
        body: `I post about {{my topic}} for {{my audience}}. Search X for what people in that world are talking about in the last {{window|24 hours|3 days|week}}.

Find {{ideas #|5}} conversations I could add something to. For each: what’s being said, with a link, what everyone is missing, and a post for me under 280 characters that says it. My style is {{style|plain and useful|funny|bold|thoughtful}}. No hashtags, no questions just to get replies, and nothing that makes a joke of someone’s bad news. Tell me which one to post first.`,
      },
      {
        id: 'around-me-now',
        title: 'What’s going on near me?',
        tip: 'For power cuts, roadworks, storms, strikes and crowds. In an emergency, go to the official service first.',
        body: `What’s going on in {{place}} right now with {{what is happening|a power cut|traffic|the weather|public transport}}? Search X and local news for the last {{window|2 hours|6 hours|day}}.

Start with what officials or the company have said, with the time and a link. Then what people nearby are reporting, and whether it fits. Tell me which areas are affected, when it’s expected to end, and what I should do now. Be clear about how old each report is. If it’s serious, give me the official page or number to check.`,
      },
    ],
  },
  {
    id: 'perplexity-power',
    title: 'Perplexity power pack',
    blurb: 'Answers with sources you can open and check',
    month: '2026-12',
    paper: 'lilac',
    object: 'research',
    tag: 'perplexity',
    power: true,
    app: 'perplexity',
    prompts: [
      {
        id: 'answer-with-proof',
        title: 'A straight answer with proof',
        tip: 'Sign in first, as it stops after a question or two without an account. Ask one full, specific question.',
        body: `{{question}}

Answer for {{place}} as of today. Start with the answer in one or two sentences. Then give the {{points #|4}} facts it rests on, each with its own source and the date of that source. Use original sources such as official pages, studies and company statements wherever they exist. Tell me how sure you are, and what would have to be true for the answer to be wrong.`,
      },
      {
        id: 'compare-to-buy',
        title: 'Compare before I buy',
        tip: 'Name the exact models if you know them. Specific words find better pages.',
        body: `Compare {{options to compare}} for someone who {{how I would use it}}, with a budget of {{budget}} in {{country}}.

Make one table: current price and where, the specs that matter for my use, what independent tests measured, the most common complaint from owners, warranty, and how long it gets support or updates. Link a source in each row. Don’t count a maker’s own claims as test results.

Under the table: the one to buy, who should buy one of the others instead, and whether a newer model is expected soon.`,
      },
      {
        id: 'what-changed',
        title: 'What has changed since…',
        tip: 'For rules, prices and software you learned about a while ago.',
        body: `What has changed about {{topic}} in {{place}} since {{since when @}}?

List the changes in date order: what it was, what it is now, when it started, and the source. Put changes that are announced but not in force yet in their own list. Tell me which older advice, still found online, is now wrong. End with what someone in my situation should do differently: {{my situation}}`,
      },
      {
        id: 'official-rules',
        title: 'Official rules only',
        tip: 'For visas, tax, benefits and permits. Open the official page yourself before you act.',
        body: `What are the current official rules if I want to {{what I want to do}} in {{country}}? My situation: {{my situation}}

Use only government or official sources. Name each page, link it and give the date it was last updated. Tell me: whether I qualify, the documents, the cost, how long it takes, the steps in order and the deadlines. If a blog or forum says something different, trust the official page and tell me about the difference. If the official page is unclear, say so and tell me which office to ask.`,
      },
      {
        id: 'weigh-the-evidence',
        title: 'What do the studies say?',
        tip: 'Helps you understand the evidence. It doesn’t replace a doctor.',
        body: `What does the research say about {{claim or question}} for {{who it is about|healthy adults|children|older people}}?

Look for systematic reviews and large trials first, then single studies. For each important one: link, year, how many people, what it measured, and how big the effect was in everyday terms, not only “significant”. Say who paid for it if that’s known.

Then tell me: what’s well supported, what’s only suggested, what’s been disproved, and how good the evidence is overall. Point out where headlines go further than the studies.`,
      },
      {
        id: 'fact-check',
        title: 'Check this claim',
        tip: 'Check one claim at a time for the best result.',
        body: `Check this claim: “{{claim}}”

Find where it first came from, and what that source really said. Look for evidence for it and, just as hard, evidence against it. Give a verdict in the first line: true, mostly true, misleading, false or not provable. Then the best source on each side, what context is missing, and a corrected version of the sentence that I could share safely.`,
      },
      {
        id: 'find-the-source',
        title: 'Find the real source of a number',
        tip: 'Many statistics online only quote each other. This follows them back.',
        body: `I keep seeing this figure: {{figure or statistic}}

Follow it back through the pages that quote each other until you reach the original study, survey or report. Give me its title, who published it, the year, how they measured it, and the exact sentence with the number. Tell me whether the way it’s quoted today matches what it meant. If it’s out of date, find the newest figure measured the same way. If you can’t find an original, say so.`,
      },
      {
        id: 'before-the-meeting',
        title: 'Brief me before I meet them',
        tip: 'For companies and organisations, not for digging into private people.',
        body: `I have {{what it is|a job interview|a sales meeting|a first meeting|a partnership talk}} with {{company}} on {{meeting date @}}.

Brief me from recent sources: what they do and how they make money, the latest news from the last six months, who they compete with, what’s going well, and what they must be worried about. Link each point. Then give me {{questions #|5}} questions that show I’ve done my homework, and one thing to avoid bringing up. Keep it to one page.`,
      },
      {
        id: 'timeline',
        title: 'The story so far',
        tip: 'For catching up with a long-running story.',
        body: `Explain {{story or event}} to someone who’s hearing about it for the first time.

Give me the situation today in three sentences. Then a timeline of the {{moments #|8}} moments that mattered, with dates, one line each and a source. Then who the main people or groups are and what each of them wants. Finish with what’s still argued about, what happens next and when. Where reports conflict, show both instead of choosing one.`,
      },
      {
        id: 'fair-price',
        title: 'What should this cost?',
        tip: 'Useful before you agree to a repair or a quote.',
        body: `What’s a fair price for {{what I am paying for}} in {{town or area}} right now? I’ve been quoted {{my quote}}.

Find recent prices from several different kinds of source: providers, official guides, and people who say what they paid. Give a low, typical and high price, and what makes the difference. Tell me if my quote is fair, what should be included, which extras are often added, and the exact words I could use to ask for a better price. Say how old the prices are.`,
      },
      {
        id: 'research-in-rounds',
        title: 'Deep research in rounds',
        tip: 'On a paid plan, choose Deep Research from the + menu first. Start broad, then narrow down.',
        body: `I want to understand {{topic}} well enough to {{what I need to do}}.

Start broad. Give me a map of the subject: the {{parts #|5}} parts that matter, what experts agree on, what they argue about, and the best source to read for each part. Then tell me which part matters most for my goal and suggest three sharper questions about it.

I’ll choose one, and we’ll go deeper from there. Keep a running list of what we’ve established, with sources, and what’s still open.`,
      },
    ],
  },
  {
    id: 'any-ai-power',
    title: 'Any AI power pack',
    blurb: 'Make any AI ask first, check itself and argue back',
    month: '2026-12',
    paper: 'rose',
    object: 'prompting',
    tag: 'power',
    power: true,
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
        id: 'teach-by-asking',
        title: 'Teach me by asking',
        body: 'Be my tutor for {{topic}}. I’m at {{level|beginner|some basics|fairly good}} level. Teach by asking, not telling: one question at a time, starting easy, and each next question built on my answer. If I’m wrong, don’t give the answer; give a hint or a simpler question. Every {{every #|4}} questions, sum up what I’ve got right and what’s still shaky. When I say “done”, test me with three mixed questions and tell me what to practise next.',
      },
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
        id: 'debug-prompt',
        title: 'Why isn’t this prompt working?',
        body: 'This prompt isn’t giving me what I want.\n\nThe prompt:\n{{prompt}}\n\nWhat I got:\n{{answer I got}}\n\nWhat I wanted:\n{{what I wanted}}\n\nTell me the most likely reason, pointing to the exact words in my prompt that led there. Then give me the smallest change that should fix it, and a second, bigger rewrite in case it doesn’t. Say how I’ll know which one worked.',
      },
      {
        id: 'split-into-chain',
        title: 'Split a big job into steps',
        body: 'I want AI to help me {{big job}}, and it’s too much for one prompt. Split it into a chain of prompts, each doing one thing well and building on the answer before. For each step give: a title, the prompt itself, what I should check before moving on, and what to paste into the next step. Use as few steps as will do it well, and tell me which step matters most.',
      },
      {
        id: 'make-template',
        title: 'Turn a prompt into a template',
        body: 'Turn this prompt into a template I can reuse:\n\n{{prompt}}\n\nFind every part that would change from one use to the next and replace it with a blank, with its name in double curly brackets. Give each blank a short, clear name, and add a default after a vertical bar where one value is right most of the time. Keep the rest word for word. Then list the blanks with an example value for each.',
      },
    ],
  },
];
