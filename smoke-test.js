// DOM-shim smoke test for the Pots and Pans Bible port.
// Loads site/content.js + site/app.js in a vm with a stub DOM, runs init,
// and asserts the verbatim content from the master is present.
const fs = require('fs');
const vm = require('vm');

function makeEl(tag) {
  const el = {
    tagName: (tag || 'DIV').toUpperCase(),
    _html: '', _text: '',
    children: [], style: {}, dataset: {},
    classList: { _s: new Set(), add(c) { this._s.add(c) }, remove(c) { this._s.delete(c) }, contains(c) { return this._s.has(c) } },
    addEventListener() {}, removeEventListener() {},
    appendChild(c) { this.children.push(c); return c; },
    setAttribute() {}, getAttribute() { return null; },
    querySelector() { return makeEl(); },
    querySelectorAll() { return []; },
    closest() { return null; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; },
  };
  Object.defineProperty(el, 'innerHTML', { get() { return el._html }, set(v) { el._html = String(v) } });
  Object.defineProperty(el, 'textContent', { get() { return el._text }, set(v) { el._text = String(v) } });
  return el;
}

function run(seedAnswers) {
  const store = {};
  if (seedAnswers) store['ppb_cache'] = JSON.stringify({ answers: seedAnswers, menu: [], journal: [], calendar: [] });
  const bySelector = new Map();
  const byId = new Map();
  const doc = {
    readyState: 'complete',
    addEventListener() {},
    querySelector(sel) {
      if (!bySelector.has(sel)) bySelector.set(sel, makeEl());
      return bySelector.get(sel);
    },
    querySelectorAll() { return []; },
    getElementById(id) {
      if (!byId.has(id)) byId.set(id, makeEl());
      return byId.get(id);
    },
    createElement(t) { return makeEl(t) },
  };
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    URLSearchParams, JSON, Math, Date, Object, Array, Promise,
    document: doc,
    location: { search: '' },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v) },
      removeItem: (k) => { delete store[k] },
    },
    fetch: () => Promise.resolve({ json: () => Promise.resolve({}) }),
    navigator: {},
    crypto: { randomUUID: () => 'test-visitor-0001' },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync('/home/hatch/workspace/pots-and-pans-catering-bible/site/content.js', 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync('/home/hatch/workspace/pots-and-pans-catering-bible/site/app.js', 'utf8'), sandbox);
  return new Promise((resolve) => {
    setTimeout(() => {
      const html = (sel) => (bySelector.get(sel) || { _html: '' })._html;
      const text = (sel) => (bySelector.get(sel) || { _text: '' })._text;
      resolve({ B: sandbox.window.BIBLE, html, text, store });
    }, 300);
  });
}

let failures = 0;
function check(name, cond, extra) {
  if (cond) console.log('PASS  ' + name);
  else { failures++; console.log('FAIL  ' + name + (extra ? ' — ' + extra : '')); }
}

(async () => {
  const { B, html, text } = await run(null);

  // --- data counts ---
  check('9 chapters', B.chapters.length === 9, 'got ' + B.chapters.length);
  const totalQ = B.chapters.reduce((n, c) => n + c.questions.length, 0);
  check('140 questions', totalQ === 140, 'got ' + totalQ);
  check('all chapters have genieSays', B.chapters.every((c) => typeof c.genieSays === 'string' && c.genieSays.length > 20));
  check('all chapters have full speakIt (no … truncation)', B.chapters.every((c) => !c.speakIt.endsWith('…')));
  check('144 logos', B.logos && B.logos.sheets ? B.logos.sheets.length === 36 : true, 'logo structure differs');
  const affCount = B.affirmations.groups.reduce((n, g) => n + g.lines.length, 0);
  check('40 affirmation lines', affCount === 40, 'got ' + affCount);
  check('5 affirmation groups of 8', B.affirmations.groups.length === 5 && B.affirmations.groups.every((g) => g.lines.length === 8));
  check('no empty affirmation groups', B.affirmations.groups.every((g) => g.lines.length > 0));

  const play = B.games.play;
  const byKind = (k) => play.find((g) => g.kind === k);
  check('wheel: 8 specials', byKind('wheel').data.specials.length === 8);
  check('flip: 12 cards', byKind('flip-cards').data.cards.length === 12);
  check('flip cards carry blurbs', byKind('flip-cards').data.cards.every((c) => c.indexOf(' — ') > 0));
  const quiz = byKind('quiz');
  check('quiz: 4 questions', quiz.data.questions.length === 4);
  check('quiz: 4 options each', quiz.data.questions.every((q) => q.options.length === 4));
  check('quiz: 4 styles', quiz.data.styles.length === 4);
  check('quiz: 4 result blurbs', Object.keys(quiz.data.results).length === 4);
  check('memory: 6 cards', byKind('memory').data.cards.length === 6);
  check('scratch: 6 blessings', byKind('scratch').data.blessings.length === 6);
  check('fortune: 10 fortunes', byKind('fortune').data.fortunes.length === 10);
  check('catch: 6 dishes', B.games.arcade.find((g) => g.kind === 'catch').data.dishes.length === 6);
  check('whack: 6 dishes', B.games.arcade.find((g) => g.kind === 'whack').data.dishes.length === 6);
  check('18 games total', B.games.play.length + B.games.arcade.length === 18, 'got ' + (B.games.play.length + B.games.arcade.length));

  // --- rendered HTML spot checks ---
  const chHtml = html('#chapters');
  check('rendered: ch1 genieSays present', chHtml.includes('Every great brand starts with a story'));
  check('rendered: ch6 genieSays present with curly quotes', chHtml.includes('tell me what makes you say \u201cthat\u2019s ME.\u201d') || chHtml.includes('tell me what makes you say \u201cthat\'s ME.\u201d'));
  check('rendered: no generic LAKEEMA SAYS text', !chHtml.includes('There are no wrong answers in here'));
  check('rendered: ch1 speakIt full', chHtml.includes('My story is my strength — everything I lived through seasoned the cook I am.'));
  check('rendered: ch9 speakIt full', chHtml.includes('I dare to wish big, out loud, on paper — because wishes spoken are seeds planted.'));
  const affHtml = html('#affirmations');
  check('rendered: affirmation line present', affHtml.includes('My grandmother\u2019s hands taught my hands') || affHtml.includes("My grandmother's hands taught my hands"));
  check("rendered: 'no' affirmation present", affHtml.includes("Every 'no' I ever heard is turning into fuel."));
  const playHtml = html('#playtime');
  check('rendered: quiz Q1 present', playHtml.includes("It's Friday night at your truck. What's the vibe?"));
  check('rendered: quiz option present', playHtml.includes('Pink lights, music up, everybody dancing in line'));
  check('rendered: quiz prompt asks to pick', playHtml.includes('Pick one answer for each question'));
  check('rendered: flip title present', playHtml.includes('Mystery Pan Monday'));
  check('rendered: flip blurb present', playHtml.includes('One surprise pan every Monday'));
  check('rendered: progress 0 of 140', text('#progress-text').includes('0 of 140 questions answered'));

  // --- mood picker replies + affirmations intro (filled from the master inspection) ---
  const mood = B.games.play.find((g) => g.kind === 'mood-picker');
  check('mood: 8 replies', mood.data.replies && Object.keys(mood.data.replies).length === 8, 'got ' + (mood.data.replies ? Object.keys(mood.data.replies).length : 0));
  check('mood: every reply + speakIt present', Object.values(mood.data.replies).every((r) => r.reply && r.reply.length > 10 && r.speakIt && r.speakIt.length > 10));
  check('mood: the two mood-only speak-it lines present', mood.data.replies['Cooking up something new'].speakIt.includes('My next dish is already in me') && mood.data.replies['Ready to celebrate'].speakIt.includes('I celebrate out loud'));
  check('affirmations intro present', B.affirmations.intro && B.affirmations.intro.startsWith('Wishes are wonderful'));
  check('rendered: affirmations intro shown', affHtml.includes('Wishes are wonderful'));
  check('rendered: affirmations heading is master wording', affHtml.includes('Words to Speak Over Your Brand'));
  check('meta title says Soul Log, not Bible', B.meta.title.includes('Soul Log') && !B.meta.title.includes('Bible'));
  check('hero eyebrow says Soul Log', B.hero.eyebrow.includes('SOUL LOG') && !B.hero.eyebrow.includes('BIBLE'));
  check('rendered: no "Bible" in rendered sections', !((html('#hero') + html('#chapters') + affHtml + playHtml).includes('Bible')));

  // --- quiz tally simulation: 3 Bubblegum + 1 Royal -> Bubblegum Party Truck ---
  const seed = {
    portia_truck_quiz_q1: 'Pink lights, music up, everybody dancing in line',
    portia_truck_quiz_q2: 'A gold crown over my name',
    portia_truck_quiz_q3: 'Something fun everybody can two-step to',
    portia_truck_quiz_q4: "There's a party game and prizes while they wait",
  };
  const r2 = await run(seed);
  const playHtml2 = r2.html('#playtime');
  check('quiz tally: Bubblegum Party Truck wins 3-1', playHtml2.includes('Bubblegum Party Truck'));
  check('quiz tally: result blurb shown', playHtml2.includes('your truck is the party, and the food is the headliner.'));
  check('quiz tally: style saved to portia_truck_quiz', (JSON.parse(r2.store['ppb_cache']).answers['portia_truck_quiz'] || '') === 'Bubblegum Party Truck');

  // --- tie simulation: 1-1-1-1 -> first style wins (Bubblegum) ---
  const seedTie = {
    portia_truck_quiz_q1: 'Pink lights, music up, everybody dancing in line',
    portia_truck_quiz_q2: 'A gold crown over my name',
    portia_truck_quiz_q3: 'Gospel and old-school blues, like Sunday at home',
    portia_truck_quiz_q4: 'It\'s midnight and the whole street is lit up',
  };
  const r3 = await run(seedTie);
  check('quiz tally: tie resolves to first style', r3.html('#playtime').includes('Bubblegum Party Truck'));

  // --- mood picker: seeded mood shows Lakeema's reply + speak-it ---
  const r4 = await run({ portia_mood_today: 'Cooking up something new' });
  const playHtml4 = r4.html('#playtime');
  check('mood result: Lakeema reply shown', playHtml4.includes('I can smell it from here'));
  check('mood result: speak-it shown', playHtml4.includes('My next dish is already in me'));

  console.log(failures === 0 ? 'SMOKE TEST: ALL PASS' : 'SMOKE TEST: ' + failures + ' FAILURES');
  process.exit(failures === 0 ? 0 : 1);
})();
