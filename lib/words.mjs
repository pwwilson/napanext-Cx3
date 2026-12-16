// Keeps vulgar names and posts off the big screen. A short, deliberate list: party jokes pass, slurs and
// explicit words do not. Hosts can still hide anything after the 10-second window.
const STRONG = [
  'fuck', 'fuk', 'fck', 'shit', 'cunt', 'cock', 'dick', 'pussy', 'twat', 'wank', 'bitch', 'bastard', 'slut', 'whore',
  'nigg', 'nigga', 'fag', 'faggot', 'retard', 'spic', 'chink', 'kike', 'tranny', 'dyke', 'coon', 'wetback',
  'porn', 'rape', 'rapist', 'nazi', 'hitler', 'cum', 'jizz', 'dildo', 'penis', 'vagina', 'boob', 'tits', 'titties',
  'dickhead', 'dickface', 'cockhead', 'anal', 'blowjob', 'handjob', 'motherf', 'asshole', 'arsehole', 'dumbass', 'jackass', 'bullshit', 'horseshit',
]
// Whole words only, so "class", "Scunthorpe" or "cockatoo" are fine.
const WORDS = new Set(['ass', 'arse', 'cum', 'tit', 'tits', 'piss', 'hoe', 'hoes', 'nazi', 'fag', 'dick', 'cock', 'coon', 'spic', 'kkk'])
// Strong stems found inside longer words, minus a few innocent words that contain them.
const INSIDE = ['fuck', 'fuk', 'shit', 'cunt', 'nigg', 'faggot', 'whore', 'slut', 'bitch', 'porn', 'rapist', 'jizz', 'dildo', 'blowjob', 'handjob', 'motherf', 'asshole', 'bullshit', 'twat', 'wank', 'pussy', 'retard']
const SAFE_INSIDE = ['shitake', 'shiitake', 'pussycat', 'pussywillow', 'scunthorpe', 'swank', 'retardant', 'flameretard']

const LEET = { '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', '9': 'g' }

function words(text) {
  const lower = String(text || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  const leet = lower.replace(/[0134578@$!|+9]/g, c => LEET[c] || c)
  const tokens = leet.split(/[^a-z]+/).filter(Boolean)
  // "f u c k" and "f.u.c.k" become one word; ordinary words stay apart so "fish item" is fine.
  const out = []
  let run = ''
  for (const w of tokens) {
    if (w.length === 1) { run += w; continue }
    if (run) { out.push(run); run = '' }
    out.push(w)
  }
  if (run) out.push(run)
  return out
}

/** True when the text should not reach the screen. */
export function isVulgar(text) {
  for (const w of words(text)) {
    const once = w.replace(/(.)\1+/g, '$1')
    for (const form of [w, once]) {
      if (WORDS.has(form) || STRONG.includes(form)) return true
      let probe = form
      for (const safe of SAFE_INSIDE) probe = probe.replaceAll(safe, '')
      if (INSIDE.some(stem => probe.includes(stem))) return true
    }
  }
  return false
}
