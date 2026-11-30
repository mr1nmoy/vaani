// Vaani visit parser: turns a spoken visit note (English, Hindi or Hinglish) into a draft record.
// Runs fully on the device, so it works offline. It never guesses silently: anything uncertain
// (names it only half-recognises, numbers, ambiguous days) comes back flagged for confirmation.
(function () {
  const { iso } = window.VaaniDate;

  // ---------- helpers ----------
  function lev(a, b) {
    a = Array.from(a); b = Array.from(b);
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return dp[a.length][b.length];
  }
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const isDeva = (s) => /[ऀ-ॿ]/.test(s);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------- vocab ----------
  const FOLLOW = /\b(need to|needs to|have to|has to|will|i'll|going to|must|remind|follow up|follow-up|tomorrow|next week|karna hai|karni hai|karna padega|bolna hai|bolni hai|jana hai|jaana hai|le jana hai|le jaana hai|dilana hai|baat karni|phone karna|milna hai)\b|करना है|करनी है|करना होगा|करनी होगी|जाना है|बात करनी|बात करूँगी|बात करूंगी|फ़ोन करना|फोन करना|दिलाना है|ले जाना|याद दिलाना|मिलना है|अगले हफ्ते|अगले हफ़्ते|करूँगी|करूंगी|जाऊँगी|जाऊंगी|आऊँगी|आऊंगी/i;
  const FUTURE_VERB = /(करना है|करनी है|करना होगा|जाना है|करूँगी|करूंगी|जाऊँगी|जाऊंगी|आऊँगी|आऊंगी|दिलाना है|मिलना है|karna hai|karni hai|jana hai|jaana hai|bolna hai|milna hai|need to|have to|will)/i;
  const ACTION = /\b(explained|advised|told|asked (?:her|him|them)|gave|given|counsel+ed|showed|referred|informed|samjhaya|samjhayi|samjha diya|bataya|batayi|bata diya|bata di|bola|boli|diya|diye|de di|de diya)\b|समझाया|समझाई|समझा दिया|बताया|बताई|बता दिया|सलाह दी|कहा|(?:^|\s)(?:दी|दीं|दिया|दिए|दे दी|दे दिया)(?=\s|$|[।.,])/i;
  const OPENER = /\b(visited|went to|met|saw|ke ghar|ki ghar|ghar gayi|ghar gai|gayi thi|mili)\b|के घर|घर गई|घर गयी|से मिली|मिलने गई/i;
  const CONNECTOR = /^(so|also|and|then|but|after that|फिर|तो|और|लेकिन|toh|to|phir|aur)\s+/i;

  const WHO = [
    ['anm', /\banm\b|एएनएम|ए\.एन\.एम/i],
    ['doctor', /\b(doctor|daktar|mo\b|medical officer)|डॉक्टर|डाक्टर/i],
    ['aww', /\b(anganwadi|aww)\b|आंगनवाड़ी|आँगनवाड़ी/i],
    ['facilitator', /\b(facilitator|supervisor|sahyogini)\b|सहयोगिनी|सुपरवाइज़र|सुपरवाइजर/i],
    ['family', /\b(husband|family|mother-in-law|saas|pati)\b|पति|सास|परिवार/i],
  ];

  const WEEKDAYS = [
    [0, /\b(sunday|ravivar|itwar)\b|रविवार|इतवार/i],
    [1, /\b(monday|somvar)\b|सोमवार/i],
    [2, /\b(tuesday|mangalvar)\b|मंगलवार/i],
    [3, /\b(wednesday|budhvar)\b|बुधवार/i],
    [4, /\b(thursday|guruvar|brihaspativar)\b|गुरुवार|बृहस्पतिवार/i],
    [5, /\b(friday|shukravar)\b|शुक्रवार/i],
    [6, /\b(saturday|shanivar)\b|शनिवार/i],
  ];
  const DATE_WORDS = /\b(on\s+)?(today|tomorrow|day after tomorrow|next week|this week|aaj|kal|parso|agle hafte|(?:on\s+)?(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)|(?:guruvar|somvar|mangalvar|budhvar|shukravar|shanivar|ravivar)(?:\s+ko)?)\b|आज|कल|परसों|अगले हफ्ते|अगले हफ़्ते|(?:रविवार|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार)(?:\s+को)?/gi;

  const LATIN_STOP = new Set('i im i\'m the she he her his they them so also then but and today tomorrow anm asha phc chc vhnd aww ors ifa bp mr aaj kal maine main mai unko usko uska uski unka unki woh wo vo anganwadi didi baby health centre center after this that monday tuesday wednesday thursday friday saturday sunday ok okay yes no ji sir madam doctor hospital please could would'.split(' '));
  const DEVA_PARTICLES = new Set(['के', 'की', 'का', 'से', 'जी', 'को', 'ने', 'दीदी']);
  const LATIN_PARTICLES = new Set(['ke', 'ki', 'ka', 'se', 'ji', 'ko', 'ne', 'didi', "'s"]);

  // ---------- splitting ----------
  // Live dictation (especially Hindi) usually arrives with no punctuation, so besides full stops we also
  // split before words that start a new spoken clause and after Hindi/Hinglish sentence-final verbs.
  const SPLIT_BEFORE = /[,;]?\s+(?=(?:so|also|then|but|after that|and then|and i|i also|i told|i explained|i gave|i advised|i asked|i need|i will|i have to|her bp|her weight|the baby|फिर(?! से)|लेकिन|और मैंने|मैंने|मुझे|उसके बाद|कल|परसों|aur maine|toh maine|maine|mujhe|phir(?! se)|kal|parso|(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday) ko|(?:सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार) को)(?=\s|$))/i;
  const SPLIT_AFTER = /(?<=\s(?:है|हैं|था|थी|थे|समझाया|बताया|दिया|दिए|hai|hain|tha|thi|samjhaya|bataya|diya))\s+(?!(?:कि|ki|to|toh|तो)(?:\s|$))/i;
  function clauses(text) {
    return text
      .replace(/\s+/g, ' ')
      .split(/(?<=[.!?।])\s+/)
      .flatMap((s) => s.split(SPLIT_BEFORE))
      .flatMap((s) => s.split(SPLIT_AFTER))
      .map((s) => s.trim().replace(/^[,;\s]+|[,;.।!?\s]+$/g, ''))
      .filter((s) => s.length > 1)
      .reduce(mergeFragments, [])
      .reduce((acc, c) => { if (acc.length && CONNECTOR_ONLY.test(acc[acc.length - 1])) acc[acc.length - 1] += ' ' + c; else acc.push(c); return acc; }, []);
  }
  // one-word pieces are never a clause on their own: a lone connector joins the next piece, anything else the previous one
  const CONNECTOR_ONLY = /^(so|also|then|but|and|फिर|तो|और|लेकिन|toh|to|phir|aur)$/i;
  function mergeFragments(acc, c) {
    if (!/\s/.test(c) && !CONNECTOR_ONLY.test(c) && acc.length) acc[acc.length - 1] += ' ' + c;
    else acc.push(c);
    return acc;
  }

  // ---------- person ----------
  function findPerson(text, households) {
    const index = [];
    households.forEach((h) => {
      (h.aliases || []).forEach((a) => index.push({ key: a.toLowerCase(), h }));
      if (h.child) index.push({ key: h.child.toLowerCase(), h, child: true });
    });
    index.push(
      { key: 'आरव', h: households.find((h) => h.id === 'h-sunita'), child: true },
      { key: 'aarav', h: households.find((h) => h.id === 'h-sunita'), child: true },
      { key: 'रोहन', h: households.find((h) => h.id === 'h-meena'), child: true }
    );
    const tokens = text.split(/[\s,.!?।"“”()]+/).filter(Boolean);
    const clean = (w) => w.replace(/['’]s$/i, '').replace(/(ji|जी)$/i, '').toLowerCase();

    // 1. exact match on a known name (adults first, then children)
    for (const childPass of [false, true]) {
      for (const w of tokens) {
        const hit = index.find((e) => !!e.child === childPass && e.h && e.key === clean(w));
        if (hit) return { householdId: hit.h.id, heard: w, status: 'ok' };
      }
    }

    // 2. near match → ask to confirm instead of guessing
    let best = null;
    tokens.forEach((w, i) => {
      const lw = clean(w);
      const next = (tokens[i + 1] || '').toLowerCase();
      const prev = (tokens[i - 1] || '').toLowerCase();
      let candidate = false;
      if (isDeva(w)) candidate = Array.from(lw).length >= 3 && DEVA_PARTICLES.has(next);
      else candidate = (/^[A-Z]/.test(w) && !LATIN_STOP.has(lw)) || LATIN_PARTICLES.has(next) || /^(visited|met|meet|saw)$/.test(prev);
      if (!candidate || LATIN_STOP.has(lw) || lw.length < 3) return;
      index.forEach((e) => {
        if (!e.h || isDeva(e.key) !== isDeva(lw)) return;
        const d = lev(lw, e.key);
        const max = Array.from(e.key).length <= 4 ? 1 : 2;
        if (d > 0 && d <= max && (!best || d < best.d)) best = { d, w, h: e.h };
      });
    });
    if (best) return { householdId: null, suggestionId: best.h.id, heard: best.w, status: 'confirm' };

    // 3. an unknown name after an opener → flag as new
    const m = text.match(/\b(?:visited|met|saw)\s+([A-Z][a-z]+)/) || text.match(/([A-Z][a-z]+|[ऀ-ॿ]+)\s+(?:ke ghar|के घर|से मिली)/);
    if (m && !LATIN_STOP.has(m[1].toLowerCase())) return { householdId: null, heard: m[1], status: 'new' };

    return { householdId: null, heard: '', status: 'missing' };
  }

  // ---------- dates ----------
  function findDate(clause) {
    const c = clause.toLowerCase();
    if (/day after tomorrow|परसों|\bparso\b/.test(c)) return { due: addDays(2), status: 'ok' };
    if (/\btomorrow\b/.test(c)) return { due: addDays(1), status: 'ok' };
    if (/(^|\s)कल(\s|$)|\bkal\b/.test(c)) {
      return FUTURE_VERB.test(c) ? { due: addDays(1), status: 'ok' } : { due: addDays(1), status: 'confirm', note: { key: 'rev.kalAmbiguous' } };
    }
    if (/\btoday\b|\baaj\b|(^|\s)आज(\s|$)/.test(c)) return { due: addDays(0), status: 'ok' };
    for (const [day, re] of WEEKDAYS) {
      if (re.test(c)) {
        const now = new Date();
        let diff = (day - now.getDay() + 7) % 7; if (diff === 0) diff = 7;
        return { due: addDays(diff), status: 'ok' };
      }
    }
    const wk = c.match(/next week|agle hafte|अगले हफ्ते|अगले हफ़्ते/);
    if (wk) return { due: addDays(7), status: 'confirm', note: { key: 'rev.approxDate', params: { said: wk[0] } } };
    const nth = c.match(/\bon (?:the )?(\d{1,2})(?:st|nd|rd|th)\b|(\d{1,2})\s*(?:tarikh|तारीख)/);
    if (nth) {
      const n = +(nth[1] || nth[2]);
      const d = new Date(); if (n < d.getDate()) d.setMonth(d.getMonth() + 1); d.setDate(n);
      return { due: iso(d), status: 'ok' };
    }
    return { due: null, status: 'confirm', note: { key: 'rev.noDate' } };
  }

  // ---------- templates ----------
  function observationsFrom(clause) {
    const c = clause.toLowerCase();
    const out = [];
    const missed = /(missed|miss ho|miss kar|miss hua|छूट|मिस)/.test(c);
    if (missed && /(checkup|check-up|check up|anc|जांच|जाँच|चेकअप)/.test(c)) out.push({ key: 'obs.missedCheckup' });
    if (missed && /(vaccin|teeka|tika|टीका|टीके|mr)/.test(c)) out.push({ key: 'obs.missedVaccine' });
    if (/(fever|bukhar|बुखार)/.test(c)) out.push({ key: 'obs.fever' });
    const w = c.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo|किलो|केजी)/);
    if (w) out.push({ key: 'obs.weight', params: { v: w[1] }, confirm: 'number' });
    const bp = c.match(/(\d{2,3})\s*(?:\/|by|बाय|over)\s*(\d{2,3})/);
    if (bp) out.push({ key: 'obs.bp', params: { v: `${bp[1]}/${bp[2]}` }, confirm: 'number' });
    if (/(swelling|sujan|सूजन)/.test(c)) out.push({ key: 'obs.swelling' });
    if (/(weak|tired|kamzor|कमज़ोर|कमजोर|थकान)/.test(c)) out.push({ key: 'obs.weak' });
    if (/(feeding well|doodh pee|दूध पी)/.test(c)) out.push({ key: 'obs.feedingWell' });
    else if (/(is fine|doing well|healthy|theek hai|ठीक है|ठीक हैं|अच्छी है)/.test(c) && !out.length) out.push({ key: 'obs.wellbeing' });
    return out;
  }

  function actionsFrom(clause) {
    const c = clause.toLowerCase();
    const out = [];
    if (/(health cent|\bphc\b|\bchc\b|hospital|स्वास्थ्य केंद्र|अस्पताल|सेंटर|aspatal|sub.?cent)/.test(c)) out.push({ key: 'act.healthCentre' });
    if (/(\bifa\b|\biron\b|आयरन)/.test(c)) out.push({ key: 'act.ifa' });
    if (/\bors\b/.test(c)) out.push({ key: 'act.ors' });
    if (/(breastfeed|स्तनपान|doodh pilane)/.test(c)) out.push({ key: 'act.breastfeeding' });
    if (/\bvhnd\b/.test(c) && !out.length) out.push({ key: 'act.vhnd' });
    if (/(referral|रेफ़रल|रेफरल|parchi|पर्ची)/.test(c) && !out.length) out.push({ key: 'act.referral' });
    return out;
  }

  function tidy(clause) {
    let s = clause.replace(CONNECTOR, '').replace(CONNECTOR, '');
    s = s.replace(/^(i|she|he)\s+(also\s+)?/i, (m) => m);
    return cap(s.trim());
  }

  function followupFrom(clause, household) {
    const c = clause.toLowerCase();
    let who = '';
    for (const [k, re] of WHO) if (re.test(c)) { who = k; break; }
    const date = findDate(clause);
    let title;
    const childName = household && household.child ? household.child : null;
    if (who === 'anm' && /(appointment|checkup|check-up|जांच|जाँच|अपॉइंटमेंट)/.test(c)) title = { key: 'fu.anmAppt' };
    else if (who === 'anm' && /(vaccin|teeka|टीका|टीके)/.test(c)) title = { key: 'fu.anmVaccine' };
    else if (who === 'anm' && /(speak|talk|call|baat|bolna|बात|फोन|फ़ोन)/.test(c)) title = { key: 'fu.anm' };
    else if (who === 'doctor' && /(speak|talk|call|baat|बात|फोन)/.test(c)) title = { key: 'fu.doctor' };
    else if (/(vaccin|teeka|टीका|टीके)/.test(c) && /(take|bring|le jana|le jaana|ले जाना|lagwana|लगवाना)/.test(c))
      title = { key: 'fu.vaccine', params: { child: childName || 'the child' } };
    else if (/(visit again|come back|go again|dobara|फिर से जाऊँगी|दोबारा)/.test(c))
      title = { key: 'fu.revisit', params: { name: household ? household.name.split(' ')[0] : '' } };
    else {
      let s = clause.replace(CONNECTOR, '').replace(CONNECTOR, '')
        .replace(/^(i\s+)?(also\s+)?(will|need to|have to|must|am going to|should)\s+(also\s+)?/i, '')
        .replace(/^मुझे\s+/, '')
        .replace(DATE_WORDS, '')
        .replace(/\s{2,}/g, ' ').trim();
      title = { text: cap(s) };
    }
    if (!who && /(i will|i need|मुझे|मैं)/i.test(c)) who = 'self';
    return { title, who, due: date.due, dateStatus: date.status, dateNote: date.note || null };
  }

  function visitType(text, household) {
    const c = text.toLowerCase();
    if (/(newborn|नवजात|\bbaby\b|bachcha|बच्चा|बच्चे|शिशु|स्तनपान|breastfeed)/.test(c)) return { key: 'type.newborn' };
    if (/(vaccin|teeka|tika|टीका|टीके|immuni|\bmr\b|vhnd)/.test(c)) return { key: 'type.immunisation' };
    if (/(missed|miss ho|छूट|मिस|follow)/.test(c)) return { key: 'type.followup' };
    if (/(checkup|\banc\b|pregnan|garbh|गर्भ|जांच|जाँच)/.test(c)) return { key: 'type.anc' };
    if (/(\bbp\b|screening|\bncd\b|sugar|शुगर)/.test(c)) return { key: 'type.ncd' };
    if (/(family planning|contracept|nasbandi|copper.?t|antara|mala-n|परिवार नियोजन)/.test(c)) return { key: 'type.fp' };
    const byTag = { anc: 'type.anc', newborn: 'type.newborn', immunisation: 'type.immunisation', ncd: 'type.ncd', fp: 'type.fp' };
    if (household && byTag[household.tag]) return { key: byTag[household.tag] };
    return { key: 'type.routine' };
  }

  // ---------- main ----------
  function parseVisit(text, households, opts = {}) {
    const person = findPerson(text, households);
    if (person.status === 'missing' && opts.presetId) Object.assign(person, { householdId: opts.presetId, status: 'ok' });
    const hh = households.find((h) => h.id === (person.householdId || person.suggestionId));

    const observations = [], actions = [], followups = [];
    clauses(text).forEach((cl) => {
      const obs = observationsFrom(cl);
      if (FOLLOW.test(cl) && !/\b(explained|advised|told|samjhaya|bataya)\b|समझाया|बताया/i.test(cl)) {
        followups.push(followupFrom(cl, hh));
        obs.forEach((o) => observations.push(o));
        return;
      }
      if (ACTION.test(cl)) {
        const acts = actionsFrom(cl);
        actions.push(...(acts.length ? acts : [{ text: tidy(cl) }]));
        return;
      }
      if (obs.length) { observations.push(...obs); return; }
      if (OPENER.test(cl)) return; // "I visited Rani today" → already captured as person
      observations.push({ text: tidy(cl) });
    });

    const dedupe = (arr) => arr.filter((x, i) => arr.findIndex((y) => (y.key ? y.key === x.key && JSON.stringify(y.params) === JSON.stringify(x.params) : y.text === x.text)) === i);

    return {
      person,
      type: visitType(text, hh),
      observations: dedupe(observations),
      actions: dedupe(actions),
      followups: followups.map((f) => ({ ...f, addTask: true })),
      transcript: text,
    };
  }

  window.VaaniParser = { parseVisit, lev, clauses };
})();
