// Snow Shovel — spoken French through the browser's own voices.
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let voice = null, known = false; const waiting = [];
function pick() {
  if (!synth) return; const v = synth.getVoices(); if (v.length) known = true;
  const fr = v.filter((x) => /^fr/i.test(x.lang)); if (!fr.length) return;
  const score = (x) => (/natural|neural|enhanced|premium|siri/i.test(x.name) ? 4 : 0) + (/google|amelie|audrey|thomas/i.test(x.name) ? 2 : 0) + (/fr[-_]CA/i.test(x.lang) ? 1 : 0);
  voice = fr.sort((a, b) => score(b) - score(a))[0]; waiting.splice(0).forEach((f) => f());
}
if (synth) { pick(); if (synth.addEventListener) synth.addEventListener('voiceschanged', pick); else synth.onvoiceschanged = pick; }
/** True when a French voice is installed. */
export const canSpeak = () => !!voice;
export const voicesKnown = () => !synth || known;
/** Says a word. Returns false when there is no French voice, so callers can show the word instead. */
export function say(text, slow = false) {
  if (!voice) return false; synth.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; u.rate = slow ? 0.6 : 0.88; synth.speak(u); return true;
}
