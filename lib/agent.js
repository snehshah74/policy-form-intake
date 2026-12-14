'use strict';
// The agent does the reading in a policy form intake: which clause an endorsement instruction written in loose words
// changes (from candidates code offers), which edition applies in a state with two, and which states the notes put in
// scope or keep on the base form. It runs check_plan (code applies every edit and checks every template), fixes what
// was rejected, then submits. The server rebuilds the result from the submission through validate(), so a clause,
// wording, edition or note line the inputs do not support never reaches the policy library or the go-live call.
const { makeClient } = require('./llm'); const D = require('./domain');

const PLAN = {
  blocks: { type: 'array', description: 'One entry per open endorsement block', items: { type: 'object', properties: {
    block: { type: 'string', description: 'Block id exactly as get_open_blocks shows it, like "FL 03 25 #4"' },
    action: { type: 'string', enum: ['replace', 'delete', 'add', 'amend', 'info'], description: 'info = the block changes no policy wording' },
    clause: { type: 'string', description: 'Clause id from the candidates or the clause list, like "I EXCLUSIONS A.3". For add, the lettered paragraph it goes under, like "I EXCLUSIONS A"' },
    old_words: { type: 'string', description: 'amend only: the words being replaced, copied exactly from the instruction' },
    new_words: { type: 'string', description: 'amend only: the new words, copied exactly from the instruction' } }, required: ['block', 'action'] } },
  scope: { type: 'array', items: { type: 'object', properties: { states: { type: 'array', items: { type: 'string' } }, line: { type: 'integer' } }, required: ['states', 'line'] }, description: 'States the notes put in this go-live, with the note line' },
  editions: { type: 'array', items: { type: 'object', properties: { state: { type: 'string' }, edition: { type: 'string', description: 'Like "06 24"' }, line: { type: 'integer' } }, required: ['state', 'edition', 'line'] }, description: 'Only for a state with more than one edition in the packet' },
  base_only: { type: 'array', items: { type: 'object', properties: { state: { type: 'string' }, line: { type: 'integer' } }, required: ['state', 'line'] }, description: 'States the notes say stay on the base form with no endorsement' },
};
const TOOLS = [
  { name: 'get_packet', description: 'The base form (form number, sections, every clause id and label), each endorsement (state, edition, blocks, how many code placed from standard wording), and the template library (count, states used).', input_schema: { type: 'object', properties: {} } },
  { name: 'get_notes', description: 'The kickoff notes, one numbered line each. Every scope, edition or base-form-only item you submit must cite one of these line numbers.', input_schema: { type: 'object', properties: {} } },
  { name: 'get_open_blocks', description: 'Endorsement instructions code could not place, with the instruction, the start of the new wording, why code left it open, and code-found candidate clauses.', input_schema: { type: 'object', properties: {} } },
  { name: 'get_clause', description: 'The base form wording of one clause.', input_schema: { type: 'object', properties: { id: { type: 'string', description: 'Clause id, like "I CONDITIONS C"' } }, required: ['id'] } },
  { name: 'check_plan', description: 'Applies every edit with your draft and checks every template in every go-live state. Returns the go-live call and blockers, open blocks, template failures, what was rejected and why, and note lines nothing uses yet.', input_schema: { type: 'object', properties: PLAN } },
  { name: 'submit_plan', description: 'Submit once, at the end. Same fields as check_plan plus "questions" for the carrier, "assumptions" you made (cite a line when one applies), and a one-sentence "summary".', input_schema: { type: 'object', properties: Object.assign({}, PLAN, {
    questions: { type: 'array', items: { type: 'object', properties: { question: { type: 'string' }, line: { type: 'integer' } }, required: ['question'] } },
    assumptions: { type: 'array', items: { type: 'object', properties: { text: { type: 'string' }, line: { type: 'integer' } }, required: ['text'] } },
    summary: { type: 'string' } }) } },
];

const SYSTEM = `You help an implementation engineer load a new insurance carrier's policy forms before its claim letters go live. You get the base policy form, the state amendatory endorsements, the carrier's letter template library and the kickoff notes.

Your job:
- blocks: for each open endorsement block, say what it does (replace, delete, add, amend, or info when it changes no policy wording) and which clause. Pick from the candidates or the clause list. When the paragraph number and the heading an instruction names disagree, go by the heading and the new wording, and ask the carrier to confirm.
- amend: copy the old and new words exactly from the instruction.
- scope: the states the notes put in this go-live.
- editions: for a state with two editions in the packet, the one the notes say applies to the letters going live.
- base_only: states the notes say stay on the base form, with no endorsement.
- questions: for the carrier, one plain sentence each, for anything unclear or that a check could not settle.
- assumptions: readings you chose where a block or a note could be taken two ways.

Rules:
- Never add a clause, wording, edition, state or note line the tools did not show you.
- Code applies every edit and checks every template. Never state or change those results yourself.
- When unsure, leave the block out and ask; an open block holds go-live, which is the safe outcome.
- Call check_plan before you submit, fix anything rejected, and look at the unused note lines. Finish by calling submit_plan once.
- Plain language, no exclamation marks.`;

function runTool(name, input, ctx) {
  input = input || {};
  if (name === 'get_packet') return { base_form: ctx.base.form, title: ctx.base.title, sections: ctx.base.sections.map(s => s.label), clauses: ctx.base.clauses.map(c => ({ id: c.id, label: D.label(c) })),
    endorsements: ctx.forms.map(f => ({ form: f.form, state: f.state, edition: f.edition, blocks: f.blocks.length, placed_by_code: f.blocks.filter(b => !ctx.rule.get(b.id).open).length })),
    templates: ctx.templates.length, template_states: [...new Set([].concat(...ctx.templates.map(t => t.states)))], problems: ctx.problems };
  if (name === 'get_notes') return { lines: ctx.lines };
  if (name === 'get_open_blocks') return { blocks: ctx.blocks.filter(b => ctx.rule.get(b.id).open).map(b => ({ block: b.id, form: b.form, instruction: b.instruction, new_wording: b.body.join(' ').slice(0, 300), why_open: ctx.rule.get(b.id).why, candidates: D.candidates(ctx, b) })) };
  if (name === 'get_clause') { const c = ctx.base.clauses.find(x => x.id === String(input.id || '').toUpperCase().replace(/\s+/g, ' ')); return c ? { id: c.id, label: D.label(c), page: c.page, text: c.text } : { error: 'No clause with that id. Use an id from get_packet.' }; }
  if (name === 'check_plan') {
    const o = D.build(ctx, input, 'check');
    return { call: o.gate.call, blockers: o.gate.blockers.map(b => b.text), open_blocks: o.blocks.filter(b => b.status === 'open').map(b => b.id + ': ' + b.why),
      editions: o.states.map(s => s.state + ': ' + (s.edition ? s.edition + ' (' + s.edition_from + ')' : s.base_only ? 'base form only' : 'nothing')),
      template_failures: o.checked.fails + ' of ' + o.checked.pairs + ' template-state pairs', rejected: o.rejected, unused_note_lines: o.unused_lines.map(l => l.line) };
  }
  return { error: 'Unknown tool.' };
}
const describe = (n, i, o) => o && o.error ? n + ': ' + o.error
  : n === 'get_packet' ? 'Read the packet: ' + o.clauses.length + ' base clauses, ' + o.endorsements.length + ' endorsements, ' + o.templates + ' templates'
  : n === 'get_notes' ? 'Read ' + o.lines.length + ' note lines'
  : n === 'get_open_blocks' ? 'Looked at ' + o.blocks.length + ' instructions code could not place'
  : n === 'get_clause' ? 'Read ' + o.label
  : n === 'check_plan' ? 'Checked a plan: ' + o.call + ', ' + o.open_blocks.length + ' open, ' + o.template_failures + ' failing, ' + o.rejected.length + ' rejected' : n;

async function runAgent(o) {
  const ctx = o.ctx, client = o.client || makeClient(o.llm, { fetchImpl: o.fetchImpl, sleep: o.sleep }), maxTurns = o.maxTurns || 14;
  client.start(SYSTEM, TOOLS, 'New carrier: base form ' + ctx.base.form + ', ' + ctx.forms.length + ' endorsements, ' + ctx.templates.length + ' letter templates, ' + ctx.lines.length + ' note lines.\n\nRead the packet, the notes and the open blocks, check your plan, then submit it.');
  const trace = [], usage = { input: 0, output: 0 }; let sub = null;
  for (let t = 0; t < maxTurns && !sub; t++) {
    if (t === maxTurns - 2) client.nudge('You are almost out of turns. Call submit_plan now with your best plan.');
    const x = await client.step(); usage.input += x.usage.input; usage.output += x.usage.output;
    if (!x.calls.length) { client.nudge('Call a tool. When you are done, call submit_plan.'); continue; }
    const results = [];
    for (const c of x.calls) {
      if (c.name === 'submit_plan') { sub = c.input || {}; trace.push({ tool: 'submit_plan', note: 'Plan submitted' }); results.push({ id: c.id, content: 'Received.' }); continue; }
      const out = runTool(c.name, c.input || {}, ctx); trace.push({ tool: c.name, note: describe(c.name, c.input || {}, out) }); results.push({ id: c.id, content: JSON.stringify(out).slice(0, 14000) });
    }
    client.addResults(results);
  }
  if (!sub) { const b = D.base(ctx); b.note = 'The agent did not finish, so this is the result without it.'; return { result: b, trace, usage }; }
  return { result: D.build(ctx, sub, 'agent'), trace, usage, model: client.label };
}

module.exports = { TOOLS, SYSTEM, runTool, runAgent };
