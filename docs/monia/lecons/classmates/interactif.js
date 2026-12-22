/* Commun à exercices.html et simulateur.html : vocabulaire, images, son */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (t, cls, txt) => { const e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (t === "button") e.type = "button"; return e; };
const en = (t, tag = "span", cls = "") => { const e = el(tag, ("en " + cls).trim(), t); e.lang = "en"; e.dir = "ltr"; return e; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const shake = e => { e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake"); };

const IMG_EXT = "svg";
const DESK = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 46v44M86 46v44" stroke="#8a5a2b" stroke-width="8" stroke-linecap="round"/><path d="M18 50h64v16H18z" fill="#c98b4b"/><rect x="5" y="34" width="90" height="14" rx="5" fill="#e3a75f"/></svg>';
const ERASER = '<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-20 50 50)"><rect x="10" y="32" width="80" height="38" rx="9" fill="#ff8fab"/><path d="M44 32h37a9 9 0 0 1 9 9v20a9 9 0 0 1-9 9H44z" fill="#3b82f6"/></g></svg>';
/* mot : [sens, prononciation, dessin de secours] */
const WORDS = {
  classmate: ["زميل / زميلة في القسم", "كْلاسْمِيتْ", "🧑‍🤝‍🧑"],
  friend: ["صديق / صديقة", "فْرِنْدْ", "👫"],
  boy: ["ولد", "بُويْ", "👦"],
  girl: ["بنت", "قِيرْلْ", "👧"],
  teacher: ["معلّم / معلّمة", "تِيتْشَرْ", "👩‍🏫"],
  student: ["تلميذ / تلميذة", "سْتْيُودِنْتْ", "🧑‍🎓"],
  name: ["اسم", "نِيمْ", "📛"],
  desk: ["طاولة القسم", "دِسْكْ", DESK],
  book: ["كتاب", "بُوكْ", "📘"],
  pencil: ["قلم رصاص", "بِنْسِلْ", "✏️"],
  bag: ["محفظة", "باقْ", "🎒"],
  ruler: ["مسطرة", "رُولَرْ", "📏"],
  eraser: ["ممحاة", "إِرِيزَرْ", ERASER],
};
const art = w => (/^[aeiou]/.test(w) ? "an " : "a ") + w;

/* image du cours ; dessin de secours si elle est absente */
function pic(w, size = "") {
  const box = el("span", ("pic " + size).trim()), im = new Image();
  im.alt = ""; im.draggable = false;
  im.onerror = () => { box.innerHTML = WORDS[w][2]; };
  im.src = `images/${w}.${IMG_EXT}`; box.append(im);
  return box;
}

const TTS = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
if (!TTS) document.documentElement.classList.add("no-tts");
let voice = null;
const pickVoice = () => { const v = speechSynthesis.getVoices(); voice = v.find(x => /en[-_]GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; };
if (TTS) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(t, keep) {
  if (!TTS) return;
  if (!keep) speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t); u.lang = voice ? voice.lang : "en-GB"; if (voice) u.voice = voice; u.rate = .8;
  speechSynthesis.speak(u);
}
const sayBtn = t => { const b = el("button", "say", "🔊"); b.setAttribute("aria-label", "أستمع: " + t); b.onclick = e => { e.stopPropagation(); speak(t); }; return b; };
