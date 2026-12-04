/* Shared helpers for the shell and every game. Games register themselves with Lamma.register(). */
(function(){
const K = window.Lamma = { games: [] };

K.register = g => K.games.push(g);
K.game = id => K.games.find(g => g.id === id);

K.$ = id => document.getElementById(id);
K.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
K.color = seat => `var(--c${seat % 8})`;

K.store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
K.fetch = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch(e){ return null; } };
K.drop = k => { try { localStorage.removeItem(k); } catch(e){} };

/* ---------- answer matching: every game compares typed answers with K.norm / K.same ----------
   K.fold(s)   lower case; Arabic tashkeel/tatweel gone; أ إ آ → ا, ؤ → و, ئ ى → ي, ة → ه;
               ٠-٩ → 0-9; Latin accents gone (é → e).  ء stays.
   K.nums(s)   number words → digits, so "اتنين", "اثنان", "٢", "2" and "two" are all "2".
               Runs add up: "تمانية وتلاتين" → 38, "two hundred six" → 206.
   K.norm(s)   what answers are compared on: fold + nums, then a leading "a/an/the" and the
               "ال" at the start of each word dropped, then everything but letters/digits removed.
   K.same(a,b) K.norm(a) === K.norm(b) and not empty. */
const AR_FOLD = s => s.replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ؤ/g, 'و').replace(/[ئى]/g, 'ي').replace(/ة/g, 'ه');
K.fold = s => AR_FOLD(String(s ?? '').toLowerCase())
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .normalize('NFD').replace(/[̀-ͯ]/g, '');
const NUM_WORDS = {};
[[0, 'zero صفر'], [1, 'one واحد واحدة'], [2, 'two اتنين اثنين اثنان إثنين اتنان تنين'], [3, 'three تلاتة ثلاثة تلات ثلاث'],
 [4, 'four أربعة اربعة أربع اربع'], [5, 'five خمسة خمس'], [6, 'six ستة'], [7, 'seven سبعة'], [8, 'eight تمانية ثمانية ثمان ثماني تماني'],
 [9, 'nine تسعة تسع'], [10, 'ten عشرة عشر'], [11, 'eleven حداشر احداشر'], [12, 'twelve اتناشر اثناشر'], [13, 'thirteen تلتاشر'],
 [14, 'fourteen اربعتاشر'], [15, 'fifteen خمستاشر'], [16, 'sixteen ستاشر'], [17, 'seventeen سبعتاشر'], [18, 'eighteen تمنتاشر'],
 [19, 'nineteen تسعتاشر'], [20, 'twenty عشرين عشرون'], [30, 'thirty تلاتين ثلاثين ثلاثون'], [40, 'forty أربعين أربعون'],
 [50, 'fifty خمسين خمسون'], [60, 'sixty ستين ستون'], [70, 'seventy سبعين سبعون'], [80, 'eighty تمانين ثمانين ثمانون'],
 [90, 'ninety تسعين تسعون'], [100, 'hundred مية مائة مئة'], [200, 'ميتين مئتين مائتين مئتان'], [1000, 'thousand ألف'], [2000, 'ألفين']]
  .forEach(([v, words]) => words.split(' ').forEach(w => { NUM_WORDS[K.fold(w)] = v; }));
function numWord(t){
  if (/^\d+$/.test(t)) return +t;
  for (const c of [t, t.replace(/^و(?=.)/, ''), t.replace(/^ال(?=..)/, ''), t.replace(/^وال(?=..)/, '')]) if (NUM_WORDS[c] != null) return NUM_WORDS[c];
  return null;
}
K.nums = text => {
  const toks = K.fold(text).replace(/[-,،]/g, ' ').split(/\s+/).filter(Boolean);
  const out = []; let total = 0, cur = 0, inNum = false;
  const flush = () => { if (inNum) out.push(String(total + cur)); total = cur = 0; inNum = false; };
  for (const t of toks) {
    if ((t === 'and' || t === 'و') && inNum) continue;
    const v = numWord(t);
    if (v == null) { flush(); out.push(t); continue; }
    inNum = true;
    if (v === 100 && cur) cur *= 100;
    else if (v === 1000 && (total || cur)) { total = (total + cur) * 1000; cur = 0; }
    else cur += v;
  }
  flush();
  return out.join(' ');
};
K.norm = s => K.nums(s).replace(/^(a|an|the)\s+/, '').replace(/(^|\s)ال(?=\S\S)/g, '$1').replace(/[^ء-يa-z0-9]/g, '');
K.same = (a, b) => { const x = K.norm(a); return !!x && x === K.norm(b); };

K.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

let ac = null;
K.tick = (freq = 520, dur = .08) => {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = freq; o.type = 'triangle';
    g.gain.setValueAtTime(.15, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch(e){}
};
K.buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch(e){} };

K.celebrate = () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = K.$('confetti'); c.hidden = false; const x = c.getContext('2d'); const d = devicePixelRatio || 1;
  const W = c.width = innerWidth * d, H = c.height = innerHeight * d;
  c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
  const cols = ['#d2412e','#2448c9','#167a55','#c2410c','#7c3aed','#be185d'];
  const P = [...Array(110)].map(() => ({x:Math.random()*W, y:-Math.random()*H*.5, vy:(2+Math.random()*4)*d, vx:(Math.random()-.5)*2*d, r:Math.random()*6, s:(6+Math.random()*10)*d, c:cols[Math.random()*cols.length|0]}));
  let t = 0;
  (function f(){
    x.clearRect(0,0,W,H);
    P.forEach(p => { p.y+=p.vy; p.x+=p.vx; p.r+=.08; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle=p.c; x.fillRect(-p.s/2,-p.s/6,p.s,p.s/3); x.restore(); });
    if (++t < 180) requestAnimationFrame(f); else { x.clearRect(0,0,W,H); c.hidden = true; }
  })();
  [523,659,784,1046].forEach((f,i) => setTimeout(() => K.tick(f,.18), i*120));
};

/* chip row of players: [{name, seat, online, turn, extra}] */
K.chips = list => `<div class="strip">${list.map(p =>
  `<span class="chip${p.turn?' turn':''}${p.online===false?' off':''}" style="--pc:${K.color(p.seat)}"><span class="n">${K.esc(p.name)}</span>${p.extra!=null?`<b>${p.extra}</b>`:''}</span>`).join('')}</div>`;

K.scores = (players, score) => `<div class="scores">${players.map((p,i) => `<div style="--pc:${K.color(i)}"><span>${K.esc(p.name)}</span><b>${score[i]||0}</b></div>`).join('')}</div>`;
})();
