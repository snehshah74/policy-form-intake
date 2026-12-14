'use strict';
// Policy form intake: every edit and every check is code. The agent (lib/agent.js) only fills in what needs reading:
// which clause an endorsement instruction written in loose words changes, which edition applies in a state, which
// states are in scope or stay on the base form. validate() checks each of those against the forms and the notes and
// drops what fails; build() applies the edits and checks the letter templates against each state's policy as amended.
const S = require('./sample');

// ---------- text helpers ----------
const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9]+/g, ' ').trim();
const squash = s => String(s == null ? '' : s).replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const unquote = s => squash(s).replace(/"[^"]*"/g, ' ');
const flat = s => squash(s).toLowerCase().replace(/[\u2018\u2019]/g, "'");
// Exact words and punctuation, ignoring case, spacing and curly quotes: a quote that stops where the policy's sentence
// goes on is not the policy's sentence.
const quoted = (hay, needle) => { const n = flat(needle); return !!n && flat(hay).includes(n); };
const has = (hay, needle) => { const n = norm(needle); return !!n && (' ' + norm(hay) + ' ').includes(' ' + n + ' '); };
const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
const namesState = (text, st) => new RegExp('\\b' + st + '\\b').test(text) || (STATES[st] && new RegExp('\\b' + STATES[st] + '\\b', 'i').test(text));
const titleCase = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\b(And|Or|Of)\b/g, w => w.toLowerCase());
const edKey = e => { const m = String(e).match(/(\d{2}) (\d{2})/); return m ? +m[2] * 100 + +m[1] : 0; };

function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false; const s = String(text || '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim() !== ''));
}

// ---------- forms ----------
const SEC_RE = /^SECTIONS?\s+(I{1,3}|IV)(?:\s+AND\s+(I{1,3}|IV))?\s*[-–—:]\s*(.+?)\s*$/i;
function sectionOf(line) {
  const m = String(line).match(SEC_RE); if (!m) return null; const part = m[1].toUpperCase() + (m[2] ? '&' + m[2].toUpperCase() : '');
  return { key: part + ' ' + m[3].toUpperCase().replace(/\s+/g, ' '), part, title: m[3].toUpperCase().replace(/\s+/g, ' '), label: (m[2] ? 'Sections ' + m[1].toUpperCase() + ' and ' + m[2].toUpperCase() : 'Section ' + m[1].toUpperCase()) + ' - ' + titleCase(m[3]) };
}
const isHeading = s => s.length <= 60 && !/[.;:,]$/.test(s);
const MARK = /^(?:([A-Z])|(\d{1,2}))\.\s+(.+)$/;
function parseForm(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.trim()); const ne = lines.filter(Boolean);
  const out = { form: ne[0] || '', title: ne[1] || '', clauses: [], sections: [] }; let sec = null, page = 1, cur = null, letter = null;
  lines.slice(1).forEach(l => {
    if (!l) return; let m;
    if ((m = l.match(/^Page (\d+)\b/i))) { page = +m[1]; return; }
    const s = sectionOf(l); if (s) { sec = s; cur = null; letter = null; if (!out.sections.some(x => x.key === s.key)) out.sections.push(s); return; }
    if (!sec) return;
    if ((m = l.match(MARK)) && (m[1] || letter)) {
      if (m[1]) letter = m[1]; const num = m[2] ? +m[2] : null; const head = isHeading(m[3]);
      cur = { id: sec.key + ' ' + letter + (num ? '.' + num : ''), section: sec.key, section_label: sec.label, letter, num, heading: head ? m[3] : '', lines: head ? [] : [m[3]], page };
      if (out.clauses.some(c => c.id === cur.id)) { cur.dup = true; } else out.clauses.push(cur); return;
    }
    if (cur) cur.lines.push(l);
  });
  out.clauses.forEach(c => { c.text = c.lines.join(' '); delete c.lines; });
  return out;
}
const ref = c => c.letter + (c.num ? '.' + c.num : '');
const label = c => c.section_label + ' ' + ref(c) + (c.heading ? ' ' + c.heading : '');
// Body of a replacement or added clause: an optional "2. Heading" or "B. Heading" line, then the wording.
function parseBody(lines) {
  if (!lines.length) return { marker: null, heading: '', text: '' }; const m = lines[0].match(MARK);
  if (!m) return { marker: null, heading: '', text: lines.join(' ') };
  const head = isHeading(m[3]); return { marker: { letter: m[1] || null, num: m[2] ? +m[2] : null }, heading: head ? m[3] : '', text: (head ? [] : [m[3]]).concat(lines.slice(1)).join(' ') };
}
function parseEndorsements(text) {
  const forms = [], problems = [];
  String(text || '').replace(/\r/g, '').split(/^\s*-{3,}\s*$/m).forEach(chunk => {
    const groups = []; let g = []; chunk.split('\n').map(l => l.trim()).forEach(l => { if (l) g.push(l); else if (g.length) { groups.push(g); g = []; } }); if (g.length) groups.push(g);
    if (!groups.length) return; const head = groups[0]; const form = head[0]; const m = form.match(/\b([A-Z]{2})\s+(\d{2}\s\d{2})\s*$/);
    if (!m || !STATES[m[1]]) { problems.push('Could not tell the state and edition of "' + form.slice(0, 60) + '". End the form number with the state code and edition, like "HO 101 FL 03 25".'); return; }
    // The title can sit right under the form number or in its own group.
    let rest = groups.slice(1), title = head[1] || '';
    if (head.length > 2) rest = [head.slice(2)].concat(rest);
    if (!title && rest.length && rest[0].length === 1 && !/[:.]$/.test(rest[0][0])) title = rest.shift()[0];
    const st = m[1], ed = m[2];
    forms.push({ form, state: st, edition: ed, title, blocks: rest.map((b, i) => ({ id: st + ' ' + ed + ' #' + (i + 1), n: i + 1, form, state: st, edition: ed, instruction: squash(b[0]), body: b.slice(1) })) });
  });
  return { forms, problems };
}

// ---------- references inside instructions and template citations ----------
function sectionIn(ctx, text, strict) {
  const titles = [...new Set(ctx.base.sections.map(s => s.title))].map(t => t.replace(/\s+/g, '\\s+')).join('|'); if (!titles) return null;
  const re = new RegExp('SECTIONS?\\s+(I{1,3}|IV)(?:\\s+AND\\s+(I{1,3}|IV))?\\s*' + (strict ? '[-\\u2013\\u2014]\\s*' : '(?:[-\\u2013\\u2014,:]\\s*)?') + '(' + titles + ')', 'i');
  const m = squash(text).match(re); if (!m) return null; const key = m[1].toUpperCase() + (m[2] ? '&' + m[2].toUpperCase() : '') + ' ' + m[3].toUpperCase().replace(/\s+/g, ' ');
  return ctx.base.sections.some(s => s.key === key) ? key : null;
}
const headingsIn = (ctx, text) => ctx.base.clauses.filter(c => c.heading && has(unquote(text), c.heading));
const clause = (ctx, id) => ctx.byId.get(id);
// What code can settle on its own: an instruction in one of the standard forms, with section and paragraph that agree
// with any heading it names.
function ruleBlock(ctx, b) {
  const ins = b.instruction, s = sectionIn(ctx, ins, true), p = ins.match(/\bParagraph\s+([A-Z])\.(?:(\d{1,2})\.?)?(?=[\s:,]|$)/);
  let action = null;
  if (/^the following is added to\b/i.test(ins)) action = 'add';
  else if (/the words\s+"[^"]+"\s+are replaced by\s+"[^"]+"/i.test(ins)) action = 'amend';
  else if (/is replaced by the following:?$/i.test(ins)) action = 'replace';
  else if (/is deleted\.?$/i.test(ins)) action = 'delete';
  if (!action) return { open: true, why: 'Not in a standard wording, so code will not guess which clause it changes.' };
  if (!s || !p) return { open: true, why: 'Does not give both a section and a paragraph number.' };
  if (action === 'add') { const id = s + ' ' + p[1]; return clause(ctx, id) && !p[2] ? { action, clause: id, from: 'rule' } : { open: true, why: 'The base form has no ' + id + ' to add to.' }; }
  const id = s + ' ' + p[1] + (p[2] ? '.' + p[2] : ''), c = clause(ctx, id);
  if (!c) return { open: true, why: 'The base form has no ' + id + '.' };
  const named = headingsIn(ctx, ins);
  if (named.length && !named.some(n => n.id === id)) return { open: true, conflict: true, why: 'Points at ' + label(c) + ' but names ' + named.map(n => n.heading).join(', ') + '.' };
  if (action === 'amend') { const m = ins.match(/the words\s+"([^"]+)"\s+are replaced by\s+"([^"]+)"/i); return { action, clause: id, old_words: m[1], new_words: m[2], from: 'rule' }; }
  return { action, clause: id, from: 'rule' };
}
// Candidate clauses for an open instruction: headings it names, and the clause its paragraph number points at.
function candidates(ctx, b) {
  const out = headingsIn(ctx, b.instruction).map(c => ({ clause: c.id, label: label(c), why: 'names its heading' }));
  const s = sectionIn(ctx, b.instruction, false), p = b.instruction.match(/\b(?:Paragraph\s+([A-Z])\.(?:(\d{1,2})\.?)?|item\s+(\d{1,2}))/i);
  if (s && p) { const id = p[1] ? s + ' ' + p[1] + (p[2] ? '.' + p[2] : '') : null; const c = id ? clause(ctx, id) : ctx.base.clauses.find(x => x.section === s && x.num === +p[3] && ctx.base.clauses.filter(y => y.section === s && y.num === +p[3]).length === 1);
    if (c && !out.some(o => o.clause === c.id)) out.push({ clause: c.id, label: label(c), why: 'its paragraph number points here' }); }
  return out;
}
function parseCite(ctx, cite) {
  const s = sectionIn(ctx, cite, false); const m = squash(cite).match(/\b([A-Z])(?:\.(\d{1,2}))?\.?\s*$/); if (!s || !m) return null;
  return s + ' ' + m[1] + (m[2] ? '.' + m[2] : '');
}

// ---------- inputs ----------
function prepare(body) {
  body = body || {}; const given = k => body[k] != null && String(body[k]).trim() !== '';
  const own = given('base');
  const baseText = own ? body.base : S.BASE, endText = given('endorsements') ? body.endorsements : own ? '' : S.ENDORSEMENTS;
  const tplText = given('templates') ? body.templates : own ? '' : S.TEMPLATES, notesText = given('notes') ? body.notes : own ? '' : S.NOTES;
  if ([baseText, endText, tplText, notesText].join('').length > 1500000) return { error: 'The forms, templates and notes are too large together. Send up to about 1.5 MB.' };
  const base = parseForm(baseText); if (base.clauses.length < 3) return { error: 'Could not read the base form. It needs section headings like "SECTION I - EXCLUSIONS" and paragraphs like "A." or "1." under them.' };
  const en = parseEndorsements(endText); if (en.forms.length > 120) return { error: 'More than 120 endorsements. Send one line of business at a time.' };
  const grid = parseCSV(tplText); const h = (grid[0] || []).map(x => norm(x));
  const col = names => h.findIndex(x => names.includes(x));
  const tc = { id: col(['template id', 'template', 'id']), type: col(['letter type', 'type']), states: col(['states', 'state']), cites: col(['cites', 'citation', 'cited section', 'section']), quote: col(['quoted text', 'quote', 'policy text', 'quoted wording']) };
  const templates = tc.quote < 0 || tc.cites < 0 ? [] : grid.slice(1, 2001).map((r, i) => ({ id: String((tc.id >= 0 ? r[tc.id] : '') || 'row ' + (i + 2)).trim(), type: tc.type >= 0 ? String(r[tc.type] || '').trim() : '', states: String(tc.states >= 0 ? r[tc.states] || '' : '').toUpperCase().split(/[;|\s/]+/).filter(x => STATES[x]), cites: String(r[tc.cites] || '').trim(), quote: String(r[tc.quote] || '').trim() })).filter(t => t.quote);
  const lines = String(notesText).split(/\r?\n/).map(t => t.trim()).filter(Boolean).slice(0, 80).map((text, i) => ({ line: i + 1, text: text.slice(0, 400) }));
  const ctx = { base, forms: en.forms, problems: en.problems.concat(tplText.trim() && !templates.length ? ['Could not read the templates CSV. It needs columns for cites and quoted_text.'] : []), templates, lines };
  ctx.byId = new Map(base.clauses.map(c => [c.id, c])); ctx.blocks = [].concat(...en.forms.map(f => f.blocks));
  ctx.isSample = squash(baseText) === squash(S.BASE) && squash(endText) === squash(S.ENDORSEMENTS) && squash(tplText) === squash(S.TEMPLATES) && squash(notesText) === squash(S.NOTES);
  ctx.rule = new Map(ctx.blocks.map(b => [b.id, ruleBlock(ctx, b)]));
  return { ctx };
}

// ---------- the rules reading of the notes (no model) ----------
function readRules(ctx) {
  const plan = { blocks: [], scope: [], editions: [], base_only: [], questions: [] };
  ctx.lines.forEach(({ line, text }) => {
    if (/(go-live|in scope|states)/i.test(text) && !/\bnot\b|n't\b/i.test(text)) { const st = (text.match(/\b[A-Z]{2}\b/g) || []).filter(x => STATES[x]); if (st.length) plan.scope.push({ states: st, line }); }
    if (/\bbase form only\b|\bno amendatory\b/i.test(text)) Object.keys(STATES).forEach(st => { if (namesState(text, st)) plan.base_only.push({ state: st, line }); });
  });
  return plan;
}

// ---------- validate a plan ----------
const VERB = { replace: /replace|instead|read as follows|following applies/i, delete: /delet|no longer appl|does not apply|is removed|is withdrawn/i, add: /\badd/i, amend: /amend|replaced by|\bread\b|changed/i };
const EDITS = /replace|delet|\badd|no longer appl|instead|amend|\bread\b|changed|withdrawn/i;
function checkBlock(ctx, b, x) {
  const ins = b.instruction, a = String(x.action || '').toLowerCase(), body = parseBody(b.body);
  if (!['replace', 'delete', 'add', 'amend', 'info'].includes(a)) return { why: 'Action must be replace, delete, add, amend or info.' };
  if (a === 'info') return EDITS.test(unquote(ins)) ? { why: 'The instruction changes policy wording, so it cannot be kept as a note only.' } : { res: { action: 'info', from: 'agent' } };
  if (!VERB[a].test(unquote(ins) + ' ' + (a === 'amend' ? ins : ''))) return { why: 'The instruction does not say to ' + a + ' anything.' };
  const id = String(x.clause || '').trim().toUpperCase().replace(/\s+/g, ' '), c = clause(ctx, id);
  if (!c) return { why: 'The base form has no ' + (id || 'clause given') + '.' };
  const named = headingsIn(ctx, ins), sec = sectionIn(ctx, ins, false);
  if (a === 'add') {
    if (c.num) return { why: 'An added item goes under a lettered paragraph, like I EXCLUSIONS A.' };
    if (sec !== c.section) return { why: 'The instruction does not name ' + c.section_label + '.' };
    if (!body.marker || !body.text) return { why: 'The block has no numbered or lettered wording to add.' };
    const nid = body.marker.num ? id + '.' + body.marker.num : c.section + ' ' + body.marker.letter; if (clause(ctx, nid)) return { why: nid + ' is already in the base form.' };
    return { res: { action: 'add', clause: id, from: 'agent' } };
  }
  if (named.length) { if (!named.some(n => n.id === id)) return { why: 'The instruction names ' + named.map(n => n.heading).join(', ') + ', not ' + label(c) + '.' }; }
  else { const tok = new RegExp('\\b(?:' + c.letter + '\\.' + (c.num || '') + (c.num ? '' : '(?!\\d)') + (c.num ? '|item\\s+' + c.num : '') + ')\\b', 'i'); if (sec !== c.section || !tok.test(ins)) return { why: 'The instruction neither names ' + label(c) + ' nor gives its section and number.' }; }
  if (a === 'replace' && !body.text) return { why: 'The block has no new wording to put in place.' };
  if (a === 'amend') {
    const o = squash(x.old_words), n = squash(x.new_words);
    if (!o || !n) return { why: 'An amendment needs the old words and the new words.' };
    if (!squash(ins).includes(o) || !squash(ins).includes(n)) return { why: 'The old and new words must be copied exactly from the instruction.' };
    return { res: { action: 'amend', clause: id, old_words: o, new_words: n, from: 'agent' } };
  }
  return { res: { action: a, clause: id, from: 'agent' } };
}
function validate(ctx, plan) {
  plan = plan || {}; const rej = []; const lineText = n => (ctx.lines.find(l => l.line === +n) || {}).text; const used = new Set();
  const res = new Map(); ctx.blocks.forEach(b => { const r = ctx.rule.get(b.id); if (!r.open) res.set(b.id, r); });
  (Array.isArray(plan.blocks) ? plan.blocks : []).slice(0, 300).forEach(x => {
    const b = ctx.blocks.find(k => k.id === String(x.block || '').trim()), what = 'Block ' + (x.block || '?') + ' as ' + (x.action || '?') + (x.clause ? ' ' + x.clause : '');
    if (!b) return rej.push({ what, why: 'No such block in the endorsements.' });
    if (res.has(b.id) && res.get(b.id).from === 'rule') return; // code already placed it from its standard wording
    const r = checkBlock(ctx, b, x); if (r.why) return rej.push({ what, why: r.why }); res.set(b.id, r.res);
  });
  const statesIn = new Set(ctx.forms.map(f => f.state));
  let scope = [];
  (Array.isArray(plan.scope) ? plan.scope : []).slice(0, 10).forEach(x => { const t = lineText(x.line); (Array.isArray(x.states) ? x.states : [x.state]).forEach(st => {
    st = String(st || '').toUpperCase(); const what = 'In scope: ' + st;
    if (!STATES[st]) return rej.push({ what, why: 'Not a state code.' }); if (!t) return rej.push({ what, why: 'Cites no note line.' });
    if (!namesState(t, st)) return rej.push({ what, why: 'Note line ' + x.line + ' does not name ' + st + '.' }); if (/\bnot\b|n't\b/i.test(t) && !/go-live states|in scope:/i.test(t)) return rej.push({ what, why: 'Note line ' + x.line + ' says it is not in scope.' });
    if (!scope.some(s => s.state === st)) { scope.push({ state: st, line: +x.line }); used.add(+x.line); } }); });
  const scopeFrom = scope.length ? 'notes' : 'packet'; if (!scope.length) scope = [...statesIn].map(st => ({ state: st, line: null }));
  const inScope = new Set(scope.map(s => s.state));
  const editions = new Map();
  (Array.isArray(plan.editions) ? plan.editions : []).slice(0, 60).forEach(x => {
    const st = String(x.state || '').toUpperCase(), ed = String(x.edition || '').replace(/\D+/g, ' ').trim(), t = lineText(x.line), what = 'Edition ' + ed + ' for ' + st;
    if (!ctx.forms.some(f => f.state === st && f.edition === ed)) return rej.push({ what, why: 'No ' + st + ' endorsement with that edition in the packet.' });
    if (!t) return rej.push({ what, why: 'Cites no note line.' });
    if (!namesState(t, st) || !new RegExp('\\b' + ed.replace(' ', '[ /]') + '\\b').test(t)) return rej.push({ what, why: 'Note line ' + x.line + ' does not name ' + st + ' and edition ' + ed + '.' });
    editions.set(st, { edition: ed, line: +x.line, from: 'notes' }); used.add(+x.line);
  });
  const baseOnly = new Map();
  (Array.isArray(plan.base_only) ? plan.base_only : []).slice(0, 60).forEach(x => {
    const st = String(x.state || '').toUpperCase(), t = lineText(x.line), what = 'Base form only in ' + st;
    if (!STATES[st]) return rej.push({ what, why: 'Not a state code.' }); if (!t) return rej.push({ what, why: 'Cites no note line.' });
    if (statesIn.has(st)) return rej.push({ what, why: 'The packet has an endorsement for ' + st + '.' });
    if (!namesState(t, st) || !/plain form|base form|no amendatory|nothing to layer|no endorsement|without (an )?endorsement|unendorsed/i.test(t)) return rej.push({ what, why: 'Note line ' + x.line + ' does not say ' + st + ' stays on the base form.' });
    baseOnly.set(st, { line: +x.line }); used.add(+x.line);
  });
  const cite = arr => (Array.isArray(arr) ? arr : []).slice(0, 30).map(x => ({ text: String((x && (x.question || x.text)) || '').slice(0, 400), line: x && lineText(x.line) ? +x.line : null })).filter(x => x.text);
  const questions = cite(plan.questions), assumptions = cite(plan.assumptions); questions.concat(assumptions).forEach(x => x.line && used.add(x.line));
  ctx.lines.forEach(l => { if (l.text.includes(ctx.base.form) && ctx.base.form) used.add(l.line); });
  return { res, scope, scopeFrom, inScope, editions, baseOnly, rejected: rej, questions, assumptions, used };
}

// ---------- apply the edits for one state ----------
function stateLibrary(ctx, form, res) {
  const lib = ctx.base.clauses.map(c => Object.assign({}, c, { status: 'base', source: ctx.base.form + ', page ' + c.page })), notes = [], failed = [];
  const find = id => lib.find(c => c.id === id);
  (form ? form.blocks : []).forEach(b => {
    const r = res.get(b.id); if (!r) return; const src = b.form + ', block ' + b.n; const body = parseBody(b.body);
    if (r.action === 'info') return notes.push({ block: b.id, text: b.instruction });
    const c = find(r.clause);
    if (r.action === 'add') { const nid = body.marker.num ? r.clause + '.' + body.marker.num : c.section + ' ' + body.marker.letter; if (find(nid)) return failed.push({ block: b.id, why: nid + ' is already there.' });
      const kids = lib.filter(k => k.section === c.section && k.letter === c.letter); const at = lib.indexOf(kids[kids.length - 1]) + 1;
      return lib.splice(at, 0, { id: nid, section: c.section, section_label: c.section_label, letter: body.marker.letter || c.letter, num: body.marker.num, heading: body.heading, text: body.text, page: null, status: 'added', source: src }); }
    if (!c || c.status === 'deleted') return failed.push({ block: b.id, why: r.clause + ' is not in this state\'s policy by then.' });
    if (r.action === 'delete') { c.status = 'deleted'; c.text = ''; c.source = src; return; }
    if (r.action === 'replace') { c.text = body.text; if (body.heading) c.heading = body.heading; c.status = 'replaced'; c.source = src; return; }
    const t = squash(c.text); let i = t.indexOf(r.old_words); if (i < 0) i = t.toLowerCase().indexOf(r.old_words.toLowerCase());
    if (i < 0) return failed.push({ block: b.id, why: 'The words "' + r.old_words + '" are not in ' + r.clause + '.' });
    c.text = t.slice(0, i) + r.new_words + t.slice(i + r.old_words.length); c.status = c.status === 'base' ? 'amended' : c.status; c.source = src;
  });
  return { lib, notes, failed };
}
function checkQuote(ctx, lib, t) {
  const id = parseCite(ctx, t.cites), b = id && clause(ctx, id); if (!b) return { status: 'bad_cite', detail: 'Cites "' + t.cites + '", which is not a paragraph of the base form.' };
  const c = lib.find(x => x.id === id);
  if (!c || c.status === 'deleted') return { status: 'deleted', clause: id, detail: label(b) + ' is deleted here' + (c ? ' by ' + c.source : '') + '.' };
  if (quoted(c.text, t.quote)) return c.status === 'base' || c.text.length <= b.text.length + 10 ? { status: 'ok', clause: id }
    : { status: 'review', clause: id, detail: 'The quote still reads correctly, but ' + c.source + ' adds wording to this clause that the letter does not mention.', in_effect: c.text };
  if (c.status !== 'base' && quoted(b.text, t.quote)) return { status: 'changed', clause: id, detail: 'Quotes base wording that ' + c.source + ' ' + c.status + '.', in_effect: c.text };
  return { status: 'not_in_policy', clause: id, detail: 'The quoted words are not in ' + label(b) + ' or anywhere in that paragraph as it reads here.', in_effect: c.text };
}

// ---------- build the result ----------
const ORDER = { not_in_policy: 0, deleted: 1, changed: 2, bad_cite: 3, review: 4, ok: 5 };
const BAD = s => s !== 'ok' && s !== 'review';
function build(ctx, plan, source) {
  const v = validate(ctx, plan); const questions = [], blockers = [];
  const byState = new Map(); ctx.forms.forEach(f => { if (!byState.has(f.state)) byState.set(f.state, []); byState.get(f.state).push(f); });
  const states = [], libs = new Map(), failedAll = [];
  const allStates = [...new Set(v.scope.map(s => s.state).concat([...byState.keys()]))];
  allStates.forEach(st => {
    const forms = (byState.get(st) || []).slice().sort((a, b) => edKey(b.edition) - edKey(a.edition)); const inScope = v.inScope.has(st);
    let form = null, edFrom = null, edLine = null;
    if (forms.length === 1) { form = forms[0]; edFrom = 'only edition'; }
    else if (forms.length > 1) { const e = v.editions.get(st); if (e) { form = forms.find(f => f.edition === e.edition); edFrom = 'notes'; edLine = e.line; } else { form = forms[0]; edFrom = 'latest in packet';
      if (inScope) questions.push({ question: st + ' has editions ' + forms.map(f => f.edition).join(' and ') + ' in the packet. Which one applies to the claims going live? I used ' + form.edition + ', the latest.', line: null }); } }
    const L = stateLibrary(ctx, form, v.res); libs.set(st, L.lib); L.failed.forEach(f => failedAll.push(Object.assign({ state: st }, f)));
    const cnt = { replaced: 0, amended: 0, deleted: 0, added: 0 }; L.lib.forEach(c => { if (cnt[c.status] != null) cnt[c.status]++; });
    const base_only = v.baseOnly.get(st);
    states.push({ state: st, in_scope: inScope, scope_line: (v.scope.find(s => s.state === st) || {}).line || null, form: form ? form.form : null, edition: form ? form.edition : null, edition_from: edFrom, edition_line: edLine, editions: forms.map(f => f.edition),
      base_only: !!base_only, base_only_line: base_only ? base_only.line : null, changes: cnt, notes: L.notes });
  });
  // endorsement instructions
  const chosen = new Set(states.map(s => s.form).filter(Boolean));
  const blocks = ctx.blocks.map(b => { const r = v.res.get(b.id), rule = ctx.rule.get(b.id), c = r && r.clause ? clause(ctx, r.clause) : null, fail = failedAll.find(f => f.block === b.id);
    const used = chosen.has(b.form); const status = !used ? 'not used' : fail ? 'open' : r ? (r.action === 'info' ? 'note' : 'placed') : 'open';
    return { id: b.id, form: b.form, state: b.state, edition: b.edition, n: b.n, instruction: b.instruction, action: r ? r.action : null, clause: r && r.clause ? r.clause : null, clause_label: c ? label(c) : '', from: r ? (r.from === 'rule' ? 'standard wording' : 'agent') : '', status,
      why: fail ? fail.why : !r ? rule.why : '', conflict: !!(rule && rule.conflict), candidates: !r ? candidates(ctx, b) : [] }; });
  const open = blocks.filter(b => b.status === 'open' && v.inScope.has(b.state));
  open.forEach(b => questions.push({ question: b.form + ', block ' + b.n + ': ' + b.why + ' Which clause does it change, and how?', line: null }));
  // states in scope with nothing to layer
  const missing = states.filter(s => s.in_scope && !s.form && !s.base_only);
  missing.forEach(s => questions.push({ question: 'There is no ' + s.state + ' amendatory endorsement in the packet. Is ' + s.state + ' on the base form only, or can you send it?', line: null }));
  // templates against each state's policy as amended, and against the base form alone
  const pairs = [], naive = { pairs: 0, fails: 0 }, skipped = new Set(); const baseLib = ctx.base.clauses.map(c => Object.assign({ status: 'base' }, c));
  ctx.templates.forEach(t => { t.states.forEach(st => {
    if (!v.inScope.has(st)) { skipped.add(st); return; }
    const k = checkQuote(ctx, libs.get(st) || baseLib, t), n0 = checkQuote(ctx, baseLib, t); naive.pairs++; if (BAD(n0.status)) naive.fails++;
    pairs.push(Object.assign({ template: t.id, type: t.type, state: st, cites: t.cites, quote: t.quote }, k)); }); });
  const tpl = ctx.templates.map(t => { const ps = pairs.filter(p => p.template === t.id); const bad = ps.filter(p => BAD(p.status)).sort((a, b) => ORDER[a.status] - ORDER[b.status]);
    return { template: t.id, type: t.type, cites: t.cites, quote: t.quote, states: ps.map(p => p.state), ok: ps.filter(p => !BAD(p.status)).map(p => p.state), review: ps.filter(p => p.status === 'review').map(p => ({ state: p.state, detail: p.detail, in_effect: p.in_effect })), bad: bad.map(p => ({ state: p.state, status: p.status, detail: p.detail, in_effect: p.in_effect || '' })), worst: bad.length ? bad[0].status : ps.some(p => p.status === 'review') ? 'review' : 'ok' }; })
    .sort((a, b) => ORDER[a.worst] - ORDER[b.worst] || b.bad.length - a.bad.length);
  const failing = tpl.filter(t => t.bad.length); const checked = { pairs: pairs.length, fails: pairs.filter(p => BAD(p.status)).length, review: pairs.filter(p => p.status === 'review').length, templates: failing.length, variants: [].concat(...failing.map(t => t.bad.filter(b => b.status === 'changed').map(b => t.template + ' ' + b.state))).length };
  tpl.filter(t => t.worst === 'not_in_policy' && t.bad.length === t.states.length).forEach(t => questions.push({ question: t.template + ' quotes words that are not in the policy in any go-live state. Which clause should it quote?', line: null }));
  tpl.filter(t => t.bad.some(b => b.status === 'deleted')).forEach(t => questions.push({ question: t.template + ' cites ' + t.cites + ', which ' + t.bad.filter(b => b.status === 'deleted').map(b => b.state).join(', ') + ' deletes. Should that state stop using this letter?', line: null }));
  // matrix of clauses that differ from the base form somewhere in scope
  const scopeStates = states.filter(s => s.in_scope).map(s => s.state); const ids = [];
  scopeStates.forEach(st => (libs.get(st) || []).forEach(c => { if (c.status !== 'base' && !ids.includes(c.id)) ids.push(c.id); }));
  const order = id => { const i = ctx.base.clauses.findIndex(c => c.id === id); if (i >= 0) return i; const g = id.replace(/\.\d+$/, ''); let k = -1; ctx.base.clauses.forEach((c, j) => { if (c.id === g || c.id.startsWith(g + '.')) k = j; }); return k + 0.5; };
  const matrix = ids.sort((a, b) => order(a) - order(b)).map(id => { const any = scopeStates.map(st => (libs.get(st) || []).find(c => c.id === id)).find(Boolean); return { id, label: any ? (any.section_label + ' ' + ref(any) + (any.heading ? ' ' + any.heading : '')) : id, cells: Object.fromEntries(scopeStates.map(st => { const c = (libs.get(st) || []).find(x => x.id === id); return [st, c ? c.status : 'absent']; })) }; });
  // the go-live call
  if (ctx.problems.length) blockers.push({ type: 'packet', text: ctx.problems.join(' '), fix: 'Fix the form numbers or the CSV and run again.' });
  if (open.length) blockers.push({ type: 'endorsements', text: open.length + ' endorsement instruction' + (open.length === 1 ? ' is' : 's are') + ' not placed on a clause: ' + open.map(b => b.state + ' block ' + b.n).join(', ') + '.', fix: 'Answer the questions, or run the agent to place them.' });
  if (missing.length) blockers.push({ type: 'states', text: 'No endorsement and no word that it stays on the base form for ' + missing.map(s => s.state).join(', ') + '.', fix: 'Get the endorsement, or a note that the state is base form only.' });
  if (failing.length) blockers.push({ type: 'templates', text: failing.length + ' of ' + tpl.length + ' templates quote wording that is not in force in at least one go-live state (' + checked.fails + ' template-state pairs).', fix: 'Make a state version of each, or point it at the wording in force. The download lists the wording to use.' });
  const call = blockers.length ? 'HOLD' : 'READY FOR GO-LIVE';
  const qs = questions.concat(v.questions.map(q => ({ question: q.text, line: q.line })));
  const summary = call === 'HOLD' ? (open.length || missing.length ? 'The policy library is not complete yet' : 'Every endorsement instruction is placed') + ', and ' + (failing.length ? failing.length + ' templates would quote wording that is not in force in at least one state.' : 'no template problems were found.')
    : 'Every endorsement instruction is placed and every template quotes wording in force in each state it is used in.';
  return {
    source, note: source === 'sample' ? 'No model key is set, so this shows the stored reading of the sample\'s open instructions and notes. Edit the inputs to see the rules alone.' : source === 'rules' ? 'No model key is set, so instructions are placed only when written in a standard form, and the notes are read with keyword rules.' : '',
    base: { form: ctx.base.form, title: ctx.base.title, clauses: ctx.base.clauses.length, sections: ctx.base.sections.length },
    forms: ctx.forms.map(f => ({ form: f.form, state: f.state, edition: f.edition, title: f.title, blocks: f.blocks.length, used: chosen.has(f.form) })),
    states, blocks, matrix, templates: tpl, pairs, naive, checked, skipped_states: [...skipped],
    counts: { blocks: blocks.filter(b => b.status !== 'not used').length, placed: blocks.filter(b => b.status === 'placed' || b.status === 'note').length, by_rule: blocks.filter(b => b.status !== 'not used' && b.from === 'standard wording').length, open: open.length, states: scopeStates.length },
    gate: { call, blockers }, summary, agent_summary: plan && plan.summary && source === 'agent' ? String(plan.summary).slice(0, 300) : '',
    questions: qs, assumptions: v.assumptions.map(a => a.text + (a.line ? ' (note line ' + a.line + ')' : '')), rejected: v.rejected,
    unused_lines: ctx.lines.filter(l => !v.used.has(l.line)), scope_from: v.scopeFrom, libraries: Object.fromEntries([...libs].filter(([st]) => v.inScope.has(st)).map(([st, lib]) => [st, lib.map(c => ({ id: c.id, label: c.section_label + ' ' + ref(c) + (c.heading ? ' ' + c.heading : ''), status: c.status, source: c.source, text: c.text }))])),
  };
}
function base(ctx) { return ctx.isSample ? build(ctx, S.READING, 'sample') : build(ctx, readRules(ctx), 'rules'); }

// ---------- downloads ----------
const cell = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function libraryCSV(r) { const out = [['state', 'clause_id', 'clause', 'status', 'source', 'wording'].join(',')]; Object.entries(r.libraries).forEach(([st, lib]) => lib.forEach(c => out.push([st, c.id, c.label, c.status, c.source, c.text].map(cell).join(',')))); return out.join('\n') + '\n'; }
function templateCSV(r) { const out = [['template_id', 'letter_type', 'state', 'cites', 'problem', 'detail', 'quoted_text', 'wording_in_force'].join(',')]; r.pairs.filter(p => p.status !== 'ok').sort((a, b) => ORDER[a.status] - ORDER[b.status]).forEach(p => out.push([p.template, p.type, p.state, p.cites, p.status, p.detail, p.quote, p.in_effect || ''].map(cell).join(','))); return out.join('\n') + '\n'; }

module.exports = { parseCSV, parseForm, parseEndorsements, parseBody, prepare, readRules, validate, build, base, candidates, ruleBlock, label, norm, has, libraryCSV, templateCSV, STATES };
