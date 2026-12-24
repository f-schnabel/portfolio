const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ---------- The same facts in eleven languages ---------- */

// Keys match data-k in the English sentence. ~n~ in a snippet stands for the fact "n".
const facts = Object.fromEntries($$('.version-en [data-k]').map((el) => [el.dataset.k, el.textContent]));

const snippets = {
  dw: ['DataWeave', `
%dw 2.0
output application/json
---
{
  name: "~n~",
  home: "~h~",
  study: {
    degree: "~s~", school: "~u~"
  },
  job: {
    role: "~r~", company: "~c~"
  },
  tools: ["~m~", "~f~"]
}`],
  hs: ['Haskell', `
felix :: Person
felix = Person
  { name  = "~n~"
  , home  = "~h~"
  , uni   = "~s~" \`at\` "~u~"
  , job   = "~r~" \`at\` "~c~"
  , tools = ["~m~", "~f~"]
  }`],
  bal: ['Ballerina', `
resource function get felix() returns Person => {
    name: "~n~",
    home: "~h~",
    study: ["~s~", "~u~"],
    job: ["~r~", "~c~"],
    tools: ["~m~", "~f~"]
};`],
  kt: ['Kotlin', `
val felix = Person(
    name = "~n~",
    home = "~h~",
    study = "~s~" at "~u~",
    job = "~r~" at "~c~",
    tools = setOf("~m~", "~f~"),
)`],
  java: ['Java', `
var felix = new Person(
    "~n~",
    "~h~",
    new Study("~s~", "~u~"),
    new Job("~r~", "~c~"),
    List.of("~m~", "~f~")
);`],
  groovy: ['Groovy', `
def felix = person {
    name '~n~'
    lives '~h~'
    studies '~s~', at: '~u~'
    works '~r~', at: '~c~'
    uses '~m~', '~f~'
}`],
  rs: ['Rust', `
let felix = Person::new("~n~")
    .lives_in("~h~")
    .studies("~s~", "~u~")
    .works("~r~", "~c~")
    .uses(&["~m~", "~f~"])
    .build()?;`],
  py: ['Python', `
felix = Person(
    name="~n~",
    home="~h~",
    study=At("~u~", "~s~"),
    job=At("~c~", "~r~"),
    tools={"~m~", "~f~"},
)`],
  ts: ['TypeScript', `
const felix = {
  name: "~n~",
  home: "~h~",
  study: ["~s~", "~u~"],
  job: ["~r~", "~c~"],
  tools: ["~m~", "~f~"],
} as const satisfies Person;`],
  php: ['PHP', `
$felix = new Person(
    name: '~n~',
    home: '~h~',
    study: ['~s~', '~u~'],
    job: ['~r~', '~c~'],
    tools: ['~m~', '~f~'],
);`],
};

const stage = $('.stage');
const note = $('.keys-note span');
const versions = { en: $('.version-en') };

// Every version sits in the same grid cell, so the tallest one sets the height
// and switching never moves the rest of the page.
for (const [lang, [, code]] of Object.entries(snippets)) {
  const pre = document.createElement('pre');
  pre.className = 'version version-code';
  pre.dataset.lang = lang;
  code.trim().split('~').forEach((part, i) => {
    if (i % 2 === 0) return pre.append(part);
    const fact = document.createElement('b');
    fact.dataset.k = part;
    fact.textContent = facts[part];
    pre.append(fact);
  });
  stage.append(pre);
  versions[lang] = pre;
}

// Position and type settings of every single letter of every fact.
function letters(version) {
  const range = document.createRange();
  const map = new Map();
  for (const el of $$('[data-k]', version)) {
    const style = getComputedStyle(el);
    const look = {
      fontSize: parseFloat(style.fontSize),
      fontWeight: style.fontWeight,
      fontVariationSettings: style.fontVariationSettings,
    };
    const text = el.firstChild;
    map.set(el.dataset.k, [...text.data].map((char, i) => {
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      return { char, box: range.getClientRects()[0], look };
    }));
  }
  return map;
}

let current = 'en';
let stopFlight = null;

function show(lang) {
  if (lang === current) return;
  stopFlight?.();
  const from = versions[current];
  const to = versions[lang];
  current = lang;

  note.textContent = lang === 'en' ? 'English' : snippets[lang][0];

  if (calm.matches) {
    from.classList.remove('is-on');
    to.classList.add('is-on');
    return;
  }

  const before = letters(from);
  const after = letters(to);
  const origin = stage.getBoundingClientRect();
  const layer = document.createElement('div');
  layer.className = 'letters';
  layer.setAttribute('aria-hidden', 'true');

  const easing = 'cubic-bezier(.6, 0, .12, 1)';
  const flights = [];
  let order = 0;
  for (const [key, targets] of after) {
    targets.forEach(({ char, box, look }, i) => {
      const start = before.get(key)[i];
      if (!box || !start?.box || char === ' ') return;
      const span = document.createElement('span');
      span.textContent = char;
      Object.assign(span.style, {
        left: `${box.left - origin.left}px`,
        top: `${box.top - origin.top}px`,
        lineHeight: `${box.height}px`,
        fontSize: `${look.fontSize}px`,
        fontWeight: look.fontWeight,
        fontVariationSettings: look.fontVariationSettings,
      });
      layer.append(span);
      const dx = start.box.left - box.left;
      const dy = start.box.top - box.top;
      const scale = start.look.fontSize / look.fontSize;
      flights.push([span, [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
          fontWeight: start.look.fontWeight,
          fontVariationSettings: start.look.fontVariationSettings,
        },
        { transform: 'none', fontWeight: look.fontWeight, fontVariationSettings: look.fontVariationSettings },
      ], { duration: 640, delay: order * 22 + i * 9, easing, fill: 'both' }]);
    });
    order++;
  }

  stage.classList.add('is-flying');
  to.classList.add('is-on');
  stage.append(layer);
  const running = flights.map(([el, frames, timing]) => el.animate(frames, timing));
  running.push(from.animate({ opacity: [1, 0] }, { duration: 160, fill: 'forwards' }));
  running.push(to.animate({ opacity: [0, 1] }, { duration: 320, delay: 460, fill: 'both' }));

  stopFlight = () => {
    stopFlight = null;
    from.classList.remove('is-on');
    stage.classList.remove('is-flying');
    layer.remove();
    running.forEach((animation) => animation.cancel());
  };
  const stop = stopFlight;
  Promise.all(running.map((animation) => animation.finished)).then(() => stopFlight === stop && stop(), () => {});
}

const keys = $('.keys');
const pick = (lang) => {
  $(`input[value="${lang}"]`, keys).checked = true;
  show(lang);
};
let introTimer;
keys.hidden = false;
keys.addEventListener('change', (event) => {
  clearTimeout(introTimer);
  show(event.target.value);
});

// The page opens in DataWeave and translates itself into English.
if (document.documentElement.classList.contains('intro')) {
  document.fonts.ready.then(() => {
    versions.en.classList.remove('is-on');
    versions.dw.classList.add('is-on');
    current = 'dw';
    note.textContent = 'DataWeave';
    $('input[value="dw"]', keys).checked = true;
    document.documentElement.classList.remove('intro');
    introTimer = setTimeout(() => pick('en'), 1300);
    try { sessionStorage.introSeen = '1'; } catch {}
  });
} else {
  $('input[value="en"]', keys).checked = true;
}

/* ---------- One contact on its way between two systems ---------- */

const map = $('.map');
const replay = $('[data-replay]');
let deliveries = [];

function send() {
  deliveries.forEach((animation) => animation.cancel());
  deliveries = [];
  const upright = matchMedia('(max-width: 860px)').matches;
  const travel = (wire, delay) => {
    const end = upright ? 'translateY(.8rem)' : `translateX(${wire.clientWidth - 18}px)`;
    return wire.firstElementChild.animate(
      [{ transform: 'none', opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { transform: end, opacity: 0 }],
      { duration: 420, delay, easing: 'ease-in-out' },
    );
  };
  $$('.map-row', map).forEach((row, i) => {
    const start = i * 420;
    const [wireIn, wireOut] = $$('.wire', row);
    const lit = [{ backgroundColor: '#41433e' }, { backgroundColor: '#64693f', offset: 0.35 }, { backgroundColor: '#41433e' }];
    deliveries.push(
      travel(wireIn, start),
      $('.map-how', row).animate(lit, { duration: 700, delay: start + 360 }),
      travel(wireOut, start + 700),
      $('.map-to', row).animate({ opacity: [0, 1] }, { duration: 200, delay: start + 1080, fill: 'backwards' }),
    );
  });
}

replay.hidden = calm.matches;
replay.addEventListener('click', send);
if (!calm.matches) {
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    send();
  }, { threshold: 0.45 }).observe(map);
}

/* ---------- Long proof, short proof ---------- */

const proofSwitch = $('.proof-switch');
const showProof = (length) => {
  $$('button', proofSwitch).forEach((button) => button.setAttribute('aria-pressed', button.dataset.proof === length));
  $$('.proof-body').forEach((body) => {
    const shut = body.dataset.body !== length;
    body.classList.toggle('is-shut', shut);
    body.setAttribute('aria-hidden', shut);
  });
};
proofSwitch.hidden = false;
$$('.proof-body').forEach((body) => { body.hidden = false; });
showProof('long');
proofSwitch.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) showProof(button.dataset.proof);
});

/* ---------- Advent of Code ---------- */

const words = {
  kt: 'private fun val',
  dw: 'var splitBy map as orderBy',
  bal: 'foreach var in check from string where is error select return',
  rs: 'let mut for in',
  py: 'for in if',
};
for (const code of $$('[data-hl]')) {
  const keyword = new RegExp(`("[^"\\n]*"|'[^'\\n]*')|\\b(${words[code.dataset.hl].split(' ').join('|')})\\b`, 'g');
  const text = code.textContent;
  let last = 0;
  code.replaceChildren();
  for (const match of text.matchAll(keyword)) {
    if (!match[2]) continue;
    const dim = document.createElement('span');
    dim.className = 'dim';
    dim.textContent = match[0];
    code.append(text.slice(last, match.index), dim);
    last = match.index + match[0].length;
  }
  code.append(text.slice(last));
}

const tabs = $$('[role="tab"]');
const openYear = (tab) => tabs.forEach((other) => {
  const on = other === tab;
  other.setAttribute('aria-selected', on);
  other.tabIndex = on ? 0 : -1;
  $(`#${other.getAttribute('aria-controls')}`).classList.toggle('is-on', on);
});
$('.years-tabs').hidden = false;
$('.years-panels').classList.add('is-tabbed');
openYear($('#tab-2022'));
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => openYear(tab));
  tab.addEventListener('keydown', (event) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    const next = step ? tabs[(i + step + tabs.length) % tabs.length] : { Home: tabs[0], End: tabs.at(-1) }[event.key];
    if (!next) return;
    event.preventDefault();
    openYear(next);
    next.focus();
  });
});
