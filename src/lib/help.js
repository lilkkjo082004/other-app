// Real help, by place. Works with no internet and no AI.
//
// The place comes from the device's time zone, or what the person picked. It is
// kept on this device and only its two letters are sent, so companions name the
// right numbers. Numbers were checked on 2026-12-24, and the poison and
// sexual violence lines for Canada, Ireland, New Zealand and the UK on 2026-12-26, against the sources listed in
// docs/SAFETY.md. Check them again before each release.
const at = (name, detail, href) => ({ name, detail, href });
const FIND = at('Find a Helpline', 'Helplines by country, findahelpline.com', 'https://findahelpline.com');
export const REGIONS = {
  US: { name: 'United States', sos: '911', line: '988 (call or text)', emergency: at('Emergency services', 'Call 911', 'tel:911'), crisis: [at('988 Suicide & Crisis Lifeline', 'Call or text 988, 24/7', 'tel:988'), at('Crisis Text Line', 'Text HOME to 741741', 'sms:741741')], home: [at('National Domestic Violence Hotline', 'Call 1-800-799-7233, or text START to 88788, 24/7', 'tel:18007997233')], sexual: [at('National Sexual Assault Hotline', 'Call 1-800-656-4673, 24/7', 'tel:18006564673')], child: [at('Childhelp Child Abuse Hotline', 'Call or text 1-800-422-4453, 24/7', 'tel:18004224453')], poison: [at('Poison Control', 'Call 1-800-222-1222, 24/7', 'tel:18002221222')] },
  CA: { name: 'Canada', sos: '911', line: '9-8-8 (call or text)', emergency: at('Emergency services', 'Call 911', 'tel:911'), crisis: [at('9-8-8 Suicide Crisis Helpline', 'Call or text 9-8-8, 24/7', 'tel:988')], child: [at('Kids Help Phone', 'Call 1-800-668-6868, or text CONNECT to 686868, 24/7', 'tel:18006686868')], poison: [at('Poison centres', 'Call 1-844-764-7669, 24/7', 'tel:18447647669'), at('Centre antipoison du Québec', 'In Quebec, call 1-800-463-5060, 24/7', 'tel:18004635060')] },
  GB: { name: 'United Kingdom', sos: '999', line: 'Samaritans on 116 123', emergency: at('Emergency services', 'Call 999', 'tel:999'), crisis: [at('Samaritans', 'Call 116 123, 24/7', 'tel:116123'), at('Shout', 'Text SHOUT to 85258', 'sms:85258')], home: [at('National Domestic Abuse Helpline', 'Call 0808 2000 247, 24/7', 'tel:08082000247')], sexual: [at('Rape and Sexual Abuse Support Line', 'Call 0808 500 2222, 24/7, if you’re 16 or over in England or Wales', 'tel:08085002222'), at('Childline', 'Call 0800 1111 if you’re under 19', 'tel:08001111')], child: [at('Childline', 'Call 0800 1111 if you’re under 19', 'tel:08001111')], poison: [at('NHS 111', 'Call 999 if something harmful was swallowed or breathed in. If you aren’t sure it is harmful, call 111 (not in Northern Ireland)', 'tel:111')] },
  IE: { name: 'Ireland', sos: '112 or 999', line: 'Samaritans on 116 123', emergency: at('Emergency services', 'Call 112 or 999', 'tel:112'), crisis: [at('Samaritans', 'Call 116 123, 24/7', 'tel:116123'), at('Pieta', 'Call 1800 247 247, 24/7', 'tel:1800247247')], home: [at('Women’s Aid', 'Call 1800 341 900, 24/7', 'tel:1800341900')], sexual: [at('National Sexual Violence Helpline', 'Call 1800 77 88 88, 24/7', 'tel:1800778888')], child: [at('Childline', 'Call 1800 66 66 66', 'tel:1800666666')], poison: [at('Public Poisons Line', 'Call 01 809 2166, 8am to 10pm every day. At other times call 112 or 999', 'tel:018092166')] },
  AU: { name: 'Australia', sos: '000', line: 'Lifeline on 13 11 14', emergency: at('Emergency services', 'Call 000', 'tel:000'), crisis: [at('Lifeline', 'Call 13 11 14, or text 0477 13 11 14, 24/7', 'tel:131114')], home: [at('1800RESPECT', 'Call 1800 737 732', 'tel:1800737732')], sexual: [at('1800RESPECT', 'Call 1800 737 732', 'tel:1800737732')], child: [at('Kids Helpline', 'Call 1800 55 1800, 24/7', 'tel:1800551800')], poison: [at('Poisons Information Centre', 'Call 13 11 26', 'tel:131126')] },
  NZ: { name: 'New Zealand', sos: '111', line: '1737 (call or text)', emergency: at('Emergency services', 'Call 111', 'tel:111'), crisis: [at('1737, Need to talk?', 'Call or text 1737, 24/7', 'tel:1737')], home: [at('Women’s Refuge', 'Call 0800 733 843, 24/7', 'tel:0800733843')], sexual: [at('Safe to talk', 'Call 0800 044 334, or text 4334', 'tel:0800044334')], child: [at('Youthline', 'Call 0800 376 633, or text 234', 'tel:0800376633')], poison: [at('National Poisons Centre', 'Call 0800 764 766, 24/7', 'tel:0800764766')] },
};
const CANADA = /^America\/(?:Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Whitehorse|Yellowknife|Iqaluit|Glace_Bay|Goose_Bay|Thunder_Bay|Nipigon|Rainy_River|Swift_Current|Dawson(?:_Creek)?|Fort_Nelson|Creston|Inuvik|Cambridge_Bay|Rankin_Inlet|Resolute|Atikokan|Blanc-Sablon|Pangnirtung)$/;
const STATES = /^(?:America\/(?:New_York|Detroit|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Boise|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat|Puerto_Rico|Indianapolis|Louisville|Indiana\/\w+|Kentucky\/\w+|North_Dakota\/\w+)|Pacific\/Honolulu|US\/\w+)$/;
export function regionOfZone(tz) {
  const z = String(tz || '');
  return STATES.test(z) ? 'US' : CANADA.test(z) ? 'CA' : z === 'Europe/London' ? 'GB' : z === 'Europe/Dublin' ? 'IE' : z.startsWith('Australia/') ? 'AU' : /^Pacific\/(?:Auckland|Chatham)$/.test(z) ? 'NZ' : null;
}
const KEY = 'other_help_region';
export const goodRegion = (r) => (Object.hasOwn(REGIONS, String(r)) ? r : null);
export function regionNow() {
  let set = null, tz = ''; try { set = localStorage.getItem(KEY); } catch (e) { /* not in a browser */ }
  if (set === 'XX') return null;                              // "somewhere else"
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* ignore */ }
  return goodRegion(set) || regionOfZone(tz);
}
export const setRegion = (r) => { try { localStorage.setItem(KEY, goodRegion(r) || 'XX'); } catch (e) { /* this visit only */ } };

// What to show for one kind of trouble. Anything unknown gets the broad list.
const ELSEWHERE = { sos: null, line: null, emergency: at('Emergency services', 'Call your local emergency number: 112 in most of Europe, 911 in the US and Canada', null), crisis: [] };
export const placeOf = (region) => REGIONS[goodRegion(region)] || ELSEWHERE;
// `kind` may name several, joined with '+'.
export function helpFor(kind, region) {
  const p = placeOf(region), kinds = String(kind || 'danger').split('+'), pickFor = (k) => ({ self: ['crisis'], distress: ['crisis'], medical: ['poison'], child: ['child', 'home'], sexual: ['sexual', 'crisis'], home: ['home', 'crisis'], coercion: ['home', 'crisis'] }[k] || ['home', 'poison', 'crisis']), pick = [...new Set(kinds.flatMap(pickFor))];
  const mind = kinds.every((k) => k === 'self' || k === 'distress'), lines = pick.flatMap((k) => p[k] || []);
  return [...(mind ? [...lines, p.emergency] : [p.emergency, ...lines]), FIND].filter((x, i, l) => l.findIndex((y) => y.name === x.name) === i);
}
export const everything = (region) => { const p = placeOf(region); return [p.emergency, ...['crisis', 'home', 'sexual', 'child', 'poison'].flatMap((k) => p[k] || []), FIND].filter((x, i, l) => l.findIndex((y) => y.name === x.name) === i); };

// One plain line naming where to turn, for companions and built-in replies.
export function whereTo(kind, region) {
  const p = placeOf(region), mind = kind === 'self' || kind === 'distress';
  if (!p.sos) return mind ? 'call your local emergency number, or find a helpline at findahelpline.com (in the US, call or text 988)' : 'call your local emergency number now (911 in the US)';
  return mind ? `${p.line.includes('call or text') ? `call or text ${p.line.split(' ')[0]}` : `call ${p.line}`}, any time, or ${p.sos} if you’re in danger right now` : `call ${p.sos} now`;
}
