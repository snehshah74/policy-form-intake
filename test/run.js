'use strict';
// Checks for the intake: parsing the forms, placing endorsement instructions, each state's policy as amended, the
// template checks, the notes checks and the go-live call. No model needed.
const assert = require('assert'); const D = require('../lib/domain'); const S = require('../lib/sample');
let n = 0; const t = (name, f) => { f(); n++; console.log('ok  ' + name); };
const CTX = D.prepare({}).ctx; const R = D.base(CTX); const RULES = D.build(CTX, D.readRules(CTX), 'rules');
const withPlan = extra => D.build(CTX, Object.assign({}, S.READING, extra), 'agent');
const lib = (r, st, id) => r.libraries[st].find(c => c.id === id);
const pair = (r, tpl, st) => r.pairs.find(p => p.template === tpl && p.state === st);
const bad = r => new Set(r.pairs.filter(p => !['ok', 'review'].includes(p.status)).map(p => p.template + ' ' + p.state));

t('parsing: sections, lettered and numbered clauses, headings and pages', () => {
  assert.equal(CTX.base.form, 'JRM HO 100 01 24'); assert.equal(CTX.base.clauses.length, 33); assert.equal(CTX.base.sections.length, 6);
  const w = CTX.base.clauses.find(c => c.id === 'I EXCLUSIONS A.3'); assert.equal(w.heading, 'Water'); assert.equal(w.page, 3); assert.match(w.text, /^Water means flood/);
  const a = CTX.base.clauses.find(c => c.id === 'I EXCLUSIONS A'); assert.equal(a.heading, ''); assert.match(a.text, /^We do not insure/);
  assert.ok(CTX.byId.get('I&II CONDITIONS B')); assert.deepEqual(D.parseCSV('a,b\n"x, y","he said ""hi"""\n'), [['a', 'b'], ['x, y', 'he said "hi"']]); });
t('endorsements: state and edition from the form number, one block per instruction', () => {
  assert.deepEqual(CTX.forms.map(f => f.state + ' ' + f.edition), ['FL 03 25', 'LA 06 24', 'TX 07 22', 'AZ 06 24', 'AZ 01 27', 'NV 03 25']); assert.equal(CTX.blocks.length, 19);
  assert.equal(CTX.forms[0].title, 'SPECIAL PROVISIONS - FLORIDA'); assert.equal(CTX.blocks[0].body[0], '2. Earth Movement');
  const p = D.parseEndorsements('HO 101 EDITION\nTitle\n\nSomething.'); assert.equal(p.forms.length, 0); assert.match(p.problems[0], /state and edition/); });
t('code places standard wording on its own and leaves loose wording open', () => {
  const open = CTX.blocks.filter(b => CTX.rule.get(b.id).open).map(b => b.id); assert.deepEqual(open, ['FL 03 25 #4', 'FL 03 25 #6', 'LA 06 24 #2', 'LA 06 24 #4', 'TX 07 22 #2', 'NV 03 25 #1']);
  assert.deepEqual(CTX.rule.get('TX 07 22 #3'), { action: 'amend', clause: 'I CONDITIONS E', old_words: '60 days after we receive your proof of loss', new_words: '5 business days after we notify you that we will pay the claim', from: 'rule' });
  assert.equal(CTX.rule.get('FL 03 25 #5').action, 'add'); assert.equal(CTX.rule.get('TX 07 22 #1').action, 'delete'); });
t('a paragraph number that disagrees with the heading it names is not guessed', () => {
  const r = CTX.rule.get('LA 06 24 #4'); assert.ok(r.open && r.conflict); assert.match(r.why, /A\.8 Intentional Loss but names Neglect/);
  const c = D.candidates(CTX, CTX.blocks.find(b => b.id === 'LA 06 24 #4')).map(x => x.clause); assert.deepEqual(c, ['I EXCLUSIONS A.5', 'I EXCLUSIONS A.8']);
  assert.equal(lib(RULES, 'LA', 'I EXCLUSIONS A.8').status, 'base'); assert.equal(lib(R, 'LA', 'I EXCLUSIONS A.5').status, 'replaced'); });
t('each state gets its policy as amended: replace, amend, delete and add', () => {
  assert.match(lib(R, 'FL', 'I EXCLUSIONS A.2').text, /catastrophic ground cover collapse/); assert.equal(lib(R, 'NV', 'I EXCLUSIONS A.2').text, 'Earth Movement means earthquake, landslide, mudflow or subsidence, whether caused by natural or human forces.');
  assert.match(lib(R, 'TX', 'I&II CONDITIONS D').text, /at least 30 days, with the reason for nonrenewal, before/); assert.equal(lib(R, 'LA', 'I CONDITIONS C').status, 'deleted');
  const fl = R.libraries.FL.map(c => c.id); assert.equal(fl.indexOf('I EXCLUSIONS A.10'), fl.indexOf('I EXCLUSIONS A.9') + 1); assert.equal(lib(R, 'FL', 'I EXCLUSIONS A.10').source, 'JRM HO 101 FL 03 25, block 5');
  assert.ok(R.libraries.CO.every(c => c.status === 'base')); assert.deepEqual(R.states.find(s => s.state === 'FL').notes.map(x => x.block), ['FL 03 25 #6']); });
t('the hook: against the base form one template fails; against each state as amended, twelve do', () => {
  assert.deepEqual(R.naive, { pairs: 90, fails: 6 }); assert.equal(R.checked.fails, 20); assert.equal(R.checked.templates, 12); assert.equal(R.templates.length, 15); assert.equal(R.checked.review, 1);
  assert.deepEqual(R.skipped_states, ['GA']); assert.equal(R.templates[0].template, 'DEN-PWR-01'); assert.equal(R.templates[0].worst, 'not_in_policy'); });
t('template checks: changed wording, a deleted clause, a quote that stops mid-sentence, and added wording to review', () => {
  assert.equal(pair(R, 'DEN-EM-01', 'FL').status, 'changed'); assert.match(pair(R, 'DEN-EM-01', 'FL').detail, /FL 03 25, block 1 replaced/); assert.equal(pair(R, 'DEN-EM-01', 'TX').status, 'ok');
  assert.equal(pair(R, 'APR-ACK-01', 'LA').status, 'deleted'); assert.equal(pair(R, 'DEN-MLD-01', 'TX').status, 'deleted');
  assert.equal(pair(R, 'DEN-NEG-01', 'LA').status, 'changed'); assert.equal(pair(R, 'DEN-INT-01', 'FL').status, 'review'); assert.equal(pair(R, 'DEN-WAR-01', 'LA').status, 'ok');
  assert.match(pair(R, 'PAY-01', 'TX').in_effect, /5 business days/); });
t('rules alone miss five real problems and raise one false alarm, because of the open blocks and the AZ edition', () => {
  const a = bad(R), r = bad(RULES); assert.deepEqual([...a].filter(x => !r.has(x)).sort(), ['APR-ACK-01 LA', 'DEN-EM-01 NV', 'DEN-NEG-01 LA', 'DEN-ORD-01 TX', 'ROR-FRD-01 FL']); assert.deepEqual([...r].filter(x => !a.has(x)), ['ROR-FRD-01 AZ']);
  const az = RULES.states.find(s => s.state === 'AZ'); assert.equal(az.edition, '01 27'); assert.equal(az.edition_from, 'latest in packet'); assert.ok(RULES.questions.some(q => /AZ has editions/.test(q.question)));
  assert.equal(R.states.find(s => s.state === 'AZ').edition, '06 24'); assert.equal(RULES.counts.open, 6); assert.equal(R.counts.open, 0); });
t('the agent\'s readings are checked: the clause must be the one the instruction names, and amended words copied exactly', () => {
  const x = withPlan({ blocks: [{ block: 'LA 06 24 #2', action: 'delete', clause: 'I CONDITIONS D' }, { block: 'TX 07 22 #2', action: 'replace', clause: 'I EXCLUSIONS A.2' }, { block: 'NV 03 25 #1', action: 'amend', clause: 'I EXCLUSIONS A.2', old_words: 'earthquake or sinkhole', new_words: 'earthquake' },
    { block: 'FL 03 25 #4', action: 'info' }, { block: 'FL 03 25 #6', action: 'delete', clause: 'I CONDITIONS A' }, { block: 'XX 01 01 #1', action: 'info' }, { block: 'LA 06 24 #4', action: 'replace', clause: 'I EXCLUSIONS A.8' }] });
  assert.equal(x.rejected.length, 7); assert.ok(x.rejected.every(r => r.why)); assert.equal(x.counts.open, 6);
  const ok = withPlan({}); assert.deepEqual(ok.rejected, []); });
t('an amendment whose old words are not in the clause stays open', () => {
  const p = D.prepare({ base: S.BASE, endorsements: 'X 1 NV 01 26\nT\n\nIn Earth Movement under the Section I exclusions, the words "hail or sleet" are replaced by "hail".', templates: S.TEMPLATES, notes: 'Go-live states: NV.' }).ctx;
  const r = D.build(p, { blocks: [{ block: 'NV 01 26 #1', action: 'amend', clause: 'I EXCLUSIONS A.2', old_words: 'hail or sleet', new_words: 'hail' }] }, 'agent'); assert.equal(r.blocks[0].status, 'open'); assert.match(r.blocks[0].why, /not in I EXCLUSIONS A.2/); assert.equal(r.gate.blockers[0].type, 'endorsements'); });
t('scope, edition and base-form-only need a note line that says so', () => {
  const x = withPlan({ scope: [{ states: ['FL', 'LA', 'TX', 'AZ', 'NV', 'CO'], line: 2 }, { states: ['GA'], line: 8 }, { states: ['NM'], line: 2 }], editions: [{ state: 'AZ', edition: '06 24', line: 5 }, { state: 'AZ', edition: '01 27', line: 2 }, { state: 'NV', edition: '01 26', line: 5 }], base_only: [{ state: 'CO', line: 4 }, { state: 'TX', line: 4 }, { state: 'NV', line: 3 }] });
  assert.equal(x.rejected.length, 6); assert.equal(x.states.find(s => s.state === 'AZ').edition, '06 24'); assert.ok(!x.states.find(s => s.state === 'GA'));
  assert.deepEqual(RULES.gate.blockers.map(b => b.type), ['endorsements', 'states', 'templates']); assert.deepEqual(R.gate.blockers.map(b => b.type), ['templates']); });
t('rules reading of the notes: scope from the go-live line, never from a line that says not part of it', () => {
  const p = D.readRules(CTX); assert.deepEqual(p.scope, [{ states: ['FL', 'LA', 'TX', 'AZ', 'NV', 'CO'], line: 2 }]); assert.deepEqual(p.base_only, []); assert.deepEqual(RULES.unused_lines.map(l => l.line), [1, 4, 5, 6, 7, 8]); });
t('the stored sample reading passes every check and leaves only context lines unused', () => { assert.equal(R.source, 'sample'); assert.deepEqual(R.rejected, []); assert.deepEqual(R.unused_lines.map(l => l.line), [1, 6]); assert.equal(R.gate.call, 'HOLD'); });
t('go-live call: READY on a clean packet whose templates quote the wording in force', () => {
  const tpl = 'template_id,letter_type,states,cites,quoted_text\nA,Denial,NV;CO,"Section I - Exclusions A.6","War includes undeclared war, civil war, insurrection, rebellion or revolution."\nB,Denial,NV,"Section I - Exclusions A.2","earthquake, landslide, mudflow or subsidence"\n';
  const end = 'JRM HO 101 NV 03 25\nSPECIAL PROVISIONS - NEVADA\n\nSECTION I - EXCLUSIONS, Paragraph A.2. Earth Movement is amended: the words "mudflow, subsidence or sinkhole" are replaced by "mudflow or subsidence".';
  const c = D.prepare({ base: S.BASE, endorsements: end, templates: tpl, notes: 'Go-live states: NV, CO.\nCO: base form only.' }).ctx; const r = D.base(c);
  assert.equal(r.source, 'rules'); assert.deepEqual(r.rejected, []); assert.equal(r.gate.call, 'READY FOR GO-LIVE'); assert.equal(r.checked.fails, 0); assert.equal(r.states.find(s => s.state === 'CO').base_only, true); });
t('a template citing a paragraph the base form does not have is flagged', () => {
  const c = D.prepare({ base: S.BASE, endorsements: '', templates: 'template_id,states,cites,quoted_text\nZ,CO,"Section I - Exclusions A.12","anything"\n', notes: 'Go-live states: CO.' }).ctx;
  assert.equal(D.base(c).pairs[0].status, 'bad_cite'); });
t('CSV downloads carry every clause of every state and every failing pair', () => {
  const lines = D.libraryCSV(R).trim().split('\n'); assert.equal(lines.length, 1 + Object.values(R.libraries).reduce((a, l) => a + l.length, 0)); assert.match(lines[0], /^state,clause_id/);
  assert.equal(D.templateCSV(R).trim().split('\n').length, 1 + R.pairs.filter(p => p.status !== 'ok').length); });
t('bad input is refused with a reason', () => { assert.ok(D.prepare({ base: 'just a line' }).error); assert.ok(!D.prepare({}).error); assert.ok(D.prepare({ base: S.BASE, templates: 'a,b\n1,2\n' }).ctx.problems.length); });
console.log(n + ' intake tests passed');
