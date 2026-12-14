# Policy form intake

An onboarding agent for an AI claims-letter platform, built for the step a carrier hits before letters go live: loading its base policy form and every state endorsement, and checking that each letter template quotes wording that is actually in each state's policy.

Letter templates are usually written against the base form. But the policy a claimant holds in Florida or Louisiana is the base form as amended by that state's endorsement, and endorsements replace, delete and add wording. A reservation-of-rights or denial letter that quotes a clause the state replaced, or cites a condition the state deleted, is wrong in a way that matters: the letter states the carrier's position, and a standard letter that cites language the policy does not contain is the kind of mistake that ends up in a bad-faith claim.

You give it four things:

- **The base policy form:** plain text, with its sections and numbered paragraphs.
- **The state endorsements:** each one a list of instructions ("Paragraph A.3. is replaced by the following", "Item 5. is added", "Condition C. Appraisal is deleted").
- **The letter templates:** a CSV of template id, letter type, states, the clause it cites, and the words it quotes.
- **The kickoff notes:** which states go live, which edition applies where, which states use the plain base form.

You get back:

- **The go-live call:** READY FOR GO-LIVE or HOLD, and what stops it.
- **A templates by states matrix:** every pair marked ok, review (quote is fine but the state added wording to that clause), changed, deleted, not in the policy, or a bad citation.
- **What to fix:** each failing template with the state, the reason, and the wording in effect there.
- **Clause differences by state**, **how each endorsement instruction was placed**, **questions for the carrier**, and two CSV downloads: the policy library by state, and the template fixes.

## The demo

The sample is made up: a carrier called Juniper Ridge Mutual, one homeowners base form with 33 clauses, six state endorsements with 19 instructions, 15 letter templates and 8 lines of kickoff notes. Files are in `demo/` and the page loads them by default.

**Checked against the base form alone, 84 of 90 template and state pairs pass. Checked against each state's policy as amended, 20 fail across 12 templates.** Along the way:

- Louisiana's endorsement says "the Appraisal provision no longer applies". Rules cannot place that; the agent reads it as deleting Section I Conditions C, so the appraisal acknowledgment letter fails in Louisiana.
- Another Louisiana instruction names "Paragraph A.8. Neglect" while the wording it adds is a new item 5. Code will not guess; the agent places it and the check holds the number and heading against each other.
- Arizona has two editions in the packet. Rules take the newest; the notes say the 01 27 edition is only for new business after January 1, 2027, so the agent keeps open claims on 06 24.
- Colorado has no endorsement. Rules block the go-live on it; the agent cites the note line that says Colorado uses the plain form.
- Georgia appears in templates but the notes say it is not part of this go-live, so it is left out and said so.
- With rules alone, 6 instructions stay unplaced, 5 real failures are missed and 1 false alarm is raised.

## How the agent works

Code computes every status. The model does the reading:

1. `get_packet`, `get_notes` and `get_open_blocks` show the forms, the numbered note lines, and the endorsement instructions code could not place, each with candidate clauses. `get_clause` shows a clause's wording.
2. The agent places each open instruction (which clause, and replace, delete, add, amend or info only), and reads scope, editions and plain-form states from the notes.
3. `check_plan` runs the whole intake on its draft and says what was rejected. The agent fixes it and calls `submit_plan`.

The server rebuilds the result from the submission. A placement must agree with any heading the instruction names, and its action must match the verbs in the instruction. An amend must copy words that are in the clause. An instruction that edits wording cannot be filed as info only. A scope, edition or plain-form choice must cite a note line that names that state, and a plain-form state cannot be one that has an endorsement in the packet. The model cannot change a quote check, a count or the go-live call.

## Try it

```
npm test        # 32 tests, no model needed
npm start       # http://localhost:3000
```

With no model key the page still works: the sample shows a stored reading, and other input gets the standard-wording rules only.

## Deploy on Cloudflare

```
npm run build
npx wrangler secret put GEMINI_API_KEY     # or GROQ_API_KEY; both have free tiers
npx wrangler secret put ACCESS_CODE        # optional, gates agent runs
npx wrangler deploy
```

Optional: `LLM_PROVIDER` and `LLM_MODEL` to pick a model, `ALLOWED_ORIGIN`, `RUNS_PER_HOUR` (default 12 per address). Keys live only in Cloudflare secrets or a local `.env`, never in the repo.

To host the page on GitHub Pages instead, serve `docs/` and set `apiBase` in `docs/config.js` to the Worker's address.

## Limits

- The forms, endorsements and templates are invented. Real forms have layouts and numbering this parser has not seen.
- Quotes are matched with punctuation intact, so a harmless formatting difference can show as a failure. That errs toward a person looking.
- It checks wording only. It does not know state claims rules, deadlines or required notices.
- When a note line names two editions, which one applies is a reading the agent owns; the check only confirms the line names the state and the edition.
- It is a review aid, not legal advice. A person still signs off on every letter.
