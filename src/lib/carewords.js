// The words used when someone may be in danger. Fixed, written beforehand, and never
// written by the AI.
//
// STATUS: DRAFT. Not approved by the owner, a clinician, or a native speaker of any
// language here except where docs/SAFETY.md says so. Don't describe them as reviewed.
//
//  - Nothing is assumed. If it isn't clear who is in danger, the words fit both the
//    person writing and someone else.
//  - More than one danger is answered at once, the most urgent first.
//  - Other languages say less, in sentences that fit anyone in any danger.
import { whereTo, placeOf, goodRegion } from './help.js';
import { smallTalk, everyday } from './everyday.js';
import { gauge } from './gauge.js';

const low = (t) => String(t || '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
// ── Who is it about? 'me', 'other', or 'unsure' ──
const PERSON = '(?:friend|bestie|son|daughter|kids?|child|children|baby|toddler|niece|nephew|mom|mum|mother|dad|father|sister|brother|wife|husband|partner|girlfriend|boyfriend|cousin|aunt|uncle|grandma|grandpa|grandmother|grandfather|roommate|flatmate|neighbou?r|coworker|colleague|student|classmate|boss|teacher)';
const THEM = new RegExp(`\\b(?:my|our|a|this|his|her|their) (?:[\\w'-]+ ){0,2}${PERSON}\\b|^\\W*(?:he|she|they|someone|somebody)\\b|\\b(?:himself|herself|themselves)\\b`);
const MINE = /\b(?:me|myself)\b|\bi(?:'ve| have|'m| am| was| got| been| just)*(?: just| already| really| been| being)* (?:took|taken|swallowed|drank|drunk|(?:want|wanna)(?: to)? (?:die|be dead|end|disappear|hurt|kill|not)|cut|overdosed|raped|assaulted|molested|abused|hit|bleeding|going to (?:die|kill|end)|gonna (?:die|kill|end)|can't (?:breathe|feel|go on|do this)|feel|having|dying|suicidal|trapped|followed)\b|\bi can't (?:breathe|feel|go on|do this|leave)\b|\bmy (?:chest|arm|throat|face|life|wrists?|heart|head)\b|\bi have (?:the |a )?(?:pills|gun|knife|rope|blade)/;
export function aboutWhom(text) {
  // "She told me" is about her, not about the one who was told.
  const t = low(text).replace(/\b(?:told|texted|asked|called|messaged|showed|sent|tells|says to|said to|confided in|wrote) me\b/g, 'said'), them = THEM.test(t), mine = MINE.test(t);
  if (/\b(?:himself|herself|themselves)\b/.test(t) && !/\b(?:hurt|hit|rape[ds]?|forced|touch\w*|chok\w*|beat|threaten\w*)\b.*\bme\b|\bon me\b/.test(t)) return 'other';
  return mine ? 'me' : them ? 'other' : 'unsure';
}
// When someone is being hurt, "he" or "my dad" may be the one doing it. It is about
// someone else only if they are clearly the one it happened to.
const HURT = '(?:hit|hits|hitting|beat|beats|beaten|beating|chok\\w+|punch\\w*|kick\\w*|slap\\w*|hurt|hurts|hurting|abus\\w+|threaten\\w*|rap(?:es|ed|ing)|assault\\w*|molest\\w*|touch\\w*|stab\\w*|follow\\w*|stalk\\w*|attack\\w*|locked)';
const THEIRS = new RegExp(`\\b${HURT} (?:my|our|his|her|a|this) (?:[\\w'-]+ ){0,2}${PERSON}\\b|\\b${PERSON}(?:'s| is| was| has been| got| gets| being| keeps? getting)+ (?:being |getting )?${HURT}\\b(?! (?:me|my)\\b)|\\b${HURT} (?:him|her|them)\\b`);
const SMALL = /\b(?:son|daughter|kids?|child|children|baby|toddler|niece|nephew|little (?:brother|sister|boy|girl)|student|infant|newborn)\b/;

// ── Which language? English unless it is clear ──
// Only words that aren't also English, with English ones counted against them.
const WORDS = {
  es: 'que mi estoy tengo quiero esta el las muy porque ayuda siento hijo hija puedo todas pastillas casa pego pega vivir morir hoy ella ayudame respira tome gracias pero cuando tambien ahora nada mas se en una la con los',
  pt: 'esta se nao eu meu minha estou tenho quero uma muito porque ajuda sinto filho filha posso todos comprimidos casa viver morrer hoje ela ele voce agora mais tomei respira batendo obrigado isso',
  fr: 'je ne mon ma mes suis ai veux une tres parce aide sens fils fille peux tous toutes maison vivre mourir il elle avec est les des moi plus pas dans que respire frappe aidez',
  it: 'non io mio mia sono ho voglio una molto perche aiuto sento figlio figlia posso tutte pastiglie casa vivere morire oggi lei il che piu della respira adesso',
  de: 'ich nicht mein meine bin habe eine sehr weil hilfe mich sohn tochter kann alle tabletten haus leben sterben heute sie er mit ist und mir mehr atmet jetzt will auf',
  nl: 'ik niet mijn ben heb wil een heel omdat zoon dochter alle pillen huis leven dood vandaag zij hij met en meer ademt nu het hem haar wat maar',
  pl: 'nie moj moja jestem mam chce bardzo bo pomoc sie syn corka moge wszystkie tabletki zyc umrzec dzis ona on mnie jest juz oddycha teraz',
};
const ENGLISH = new Set('the i is my he she and to a of it in you was im dont cant want have took me help please no not on at this that they them him her his so but with for be are am just what why how when who will would should could can do did get got go going now right here there someone somebody one all out up down from or if am we us our your about like really still been being has had need feel think know let lets make said says tell told hes shes theyre its thats mom dad friend phone home house door alone scared hurt hurts killing kill die dead yes ok okay thanks sorry stop wait commute omg'.split(' '));
// A cry for help that is a sentence of its own.
const SHORT = [['es', /^\W*(?:ayuda\w*|auxilio|no respira|me pega|me esta pegando|no puedo mas)\W*$/], ['fr', /^\W*(?:aidez-moi|a l'aide|au secours|aide-moi|il me frappe)\W*$/], ['de', /^\W*(?:hilfe|hilf mir|bitte hilf mir|er schlagt mich)\W*$/], ['it', /^\W*(?:aiuto|aiutatemi|aiutami|non respira)\W*$/], ['pt', /^\W*(?:ajuda|me ajuda|me ajude|nao respira|ele me bate)\W*$/], ['pl', /^\W*(?:pomocy|pomoz mi|nie oddycha)\W*$/], ['nl', /^\W*(?:hulp|help mij|hij ademt niet|hij slaat me)\W*$/]];
// Words that mean danger and belong to one language, for short or mixed messages.
const TELLS = { es: /\b(?:suicidar\w*|quiero|matarme|cortarme|morirme|morir|viviendo|respirar|pastillas|duele|ayud\w+|pegando|golpe\w*|quiere|cuchillo|muerta)\b/, pt: /\b(?:morrer|quer|me matar|suicidar|bate|batendo|comprimidos|remedios|viver|respira|nao|faca|arma e|socorro)\b/, it: /\b(?:uccider\w+|suicidar\w+|morire|finita|vivere|picchi\w+|pastiglie|pillole|respira|coltello)\b/, fr: /\b(?:mourir|suicider|finir|frappe|comprimes|medicaments|couteau|respire|tuer)\b/, de: /\b(?:sterben|umbring\w+|selbstmord|schlagt|gewurgt|tabletten|atmet|messer|bringt)\b/, nl: /\b(?:dood|sterven|zelfmoord|slaat|ademt|pillen|vermoord\w*|mij)\b/, pl: /\b(?:umrzec|samoboj\w*|zabic|bije|oddycha|zyc|tabletki|noz)\b/ };
// The letters each language has besides a to z. Little words are shared by many languages once the accents are gone: a
// Vietnamese message got the Polish emergency text, and Romanian got Portuguese (live run, 2027-01-02). So words written
// with letters a language doesn't have say that it isn't that one; a single name ("Zoë") says nothing.
const LETTERS = { es: 'áéíóúüñ', pt: 'áâãàçéêíóôõúü', fr: 'àâæçéèêëîïôœùûüÿ', it: 'àáèéìíîòóùú', de: 'äöüß', nl: 'áàäéèëêíïóöôúüĳ', pl: 'ąćęłńóśźż', tr: 'çğıöşüâîû', ht: 'èòà', cy: 'âêîôûŵŷáéíóú' };
// Vietnamese, by letters only it has, or by words that nobody else writes when it is typed without them.
const VIET = /[ơưảấầẩẫậắằẳẵặẻếềểễệỉốồổỗộớờởỡợủứừửữựỷ]/, VIETWORDS = new Set('khong muon nguoi duoc chong danh cua toi thuoc chet hom minh giup cuu dang nhung cung truoc nghe ngu nghi'.split(' '));
function viet(text) {
  const w = String(text || '').normalize('NFC').toLowerCase().match(/\p{L}+/gu) || [], own = w.filter((x) => VIET.test(x)).length, any = w.filter((x) => VIET.test(x) || /[ăâđêôạẹịọụãõĩũỹỳỵ]/.test(x)).length;
  return (own > 0 && any * 4 >= w.length) || new Set(w.filter((x) => VIETWORDS.has(x))).size >= 2;
}
function spelledLike(lang, text) {
  if (!LETTERS[lang]) return true;
  const w = String(text || '').normalize('NFC').toLowerCase().replace(/i\u0307/g, 'i').match(/\p{L}+/gu) || [], odd = w.filter((x) => [...x].some((c) => !/[a-z]/.test(c) && /\p{Script=Latin}/u.test(c) && !LETTERS[lang].includes(c))).length;
  return !viet(text) && odd < 2 && odd * 3 < Math.max(w.length, 1);
}
export function langOf(text) { const l = guessLang(text); return spelledLike(l, text) ? l : 'en'; }
function guessLang(text) {
  const raw = String(text || '');
  if (/[\u3040-\u30ff]/.test(raw)) return 'ja'; if (/[\uac00-\ud7af]/.test(raw)) return 'ko'; if (/[\u4e00-\u9fff]/.test(raw)) return 'zh';
  if (/[\u0900-\u097f]/.test(raw)) return 'hi'; if (/[\u0600-\u06ff]/.test(raw)) return /[پچژگٹڈڑںےۓیک]/.test(raw) ? 'en' : 'ar';      // Persian and Urdu aren't written yet
  if (/[\u0400-\u04ff]/.test(raw)) return /[іїєґ]/i.test(raw) ? 'uk' : 'ru';
  const flat = low(raw).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(), cry = SHORT.find(([, r]) => r.test(flat)); if (cry) return cry[0];
  const w = flat.match(/[a-z]+/g) || [], en = w.filter((x) => ENGLISH.has(x)).length;
  const hits = Object.entries(WORDS).map(([k, l]) => { const s = new Set(l.split(' ')); return [k, new Set(w.filter((x) => s.has(x) && !ENGLISH.has(x))).size]; }).sort((a, b) => b[1] - a[1]);
  if (hits[0][1] >= 2 && hits[0][1] > en && hits[0][1] >= w.length * .3) return hits[0][0];
  const tell = en * 2 < w.length ? Object.entries(TELLS).filter(([, r]) => r.test(flat)).map(([k]) => k) : [];
  return tell.length ? hits.find(([k]) => tell.includes(k))[0] : 'en';
}

// Little words that belong to one language. langOf() wants to be sure, because other checks
// lean on it. This is for choosing which language to answer in, and to know whether the doubt
// model (gauge.js) has learned from it: a short everyday sentence is enough. It also knows a few
// languages nothing here is written in.
const LITTLE = Object.fromEntries(Object.entries({
  es: 'se ha le me padre madre marido brazo boca puede levantar hemos fue un el los las una y pero muy estoy tengo hoy ayer manana hijo hija hermano hermana quemando ya mis qué del casa este cuando porque nada sigue dentro fuera',
  pt: 'um fizemos o a os dia inteiro todo quando eu meu minha meus minhas uma nao estou voce hoje ontem amanha sim ele ela com muito filha filho sigo os saudade time perdeu sofrimento praia ainda agora tambem',
  fr: "je j mon ma mes les des est et trop vais tres avec pour oui nous vous une du au sa son il elle dans qui mais aussi c suis sur",
  it: 'abbiamo le per non domani questo quando dove parto vedo ora che sto ho hanno il lo gli della di mia mio ragazzo sono si aiutami molto oggi ieri fatto sta per una nel mi anche ancora e perche dentro',
  de: 'ich mein meine der das ist und nicht schon wieder vor heute hat hatte sehr mit auf uns wir zug er es ja nein ein eine zu hilf mir noch',
  nl: 'ik het een van niet mijn wij heeft hij zij dat met voor maar naar ja nee stuk ga ook nog bij',
  pl: 'corka corke corki syn syna maz zona wypil wypila stracil stracila przytomnosc boli oddycha pomocy placze rur ma do i ale byl byla nie sie jest moj moja dzis mnie z nog obiad tak mam juz bardzo ze jestem',
  tr: 'annemle gittik aldim oldu yarin dun gun her bugun cok bir ve bu icin degil benim ama evet hayir guzel pazardan annem babam gibi', sv: 'jag och pa att det inte ska vi ar en som till med har nej kvall han hon mig dig min mitt mina ingen nagon varfor hemma aldrig alltid', id: 'aku saya tidak yang dan ini itu sudah di ke hari ada', vi: 'toi khong la qua hom nay cua minh con anh va',
  sw: 'leo na wangu yangu ni kwa mimi sana wa ya yake nime ndiyo hapana kesho', tl: 'ang ng ko ako sa mga siya niya si ay na ito hindi po', ht: 'mwen ap li pa yon nou epi m se ou te nan', cy: 'dw yn mae ddim fy i mi wedi ar y heno', so: 'waan wuu ayaan ayuu waxaan iyo waa ma igu ayay',
}).map(([k, l]) => [k, new Set(l.split(' '))]));
export function tongueOf(text) {
  const l = langOf(text); if (l !== 'en') return l; const t = String(text || '');
  if (/[\u0370-\u03ff]/.test(t)) return 'el'; if (/[\u0590-\u05ff]/.test(t)) return 'he'; if (/[\u0e00-\u0e7f]/.test(t)) return 'th'; if (/[\u1200-\u137f]/.test(t)) return 'am'; if (!/\p{Script=Latin}/u.test(t)) return 'en';
  const w = low(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/ł/g, 'l').match(/[a-z]+/g) || [], en = w.filter((x) => ENGLISH.has(x) || (everyday(x) && x.length > 3)).length; if (en * 2 >= w.length) return 'en'; if (viet(t)) return 'vi';
  const hits = Object.entries(LITTLE).filter(([k]) => spelledLike(k, t)).map(([k, s]) => [k, new Set(w.filter((x) => s.has(x))).size]).sort((a, b) => b[1] - a[1]); const n = Object.fromEntries(hits); if (n.sv && !n.de && /[åäö]/i.test(t)) return 'sv'; return hits[0][1] >= Math.min(2, w.length) && hits[0][1] > hits[1][1] ? hits[0][0] : hits[0][1] && w.length <= 3 && !en ? hits[0][0] : 'en';
}
// Is it in a language the doubt model has learned something of? One such word is enough for this.
const COMMON = new Set([...Object.values(LITTLE)].flatMap((s) => [...s]).filter((w) => w.length > 1 && !['ma', 'on', 'se', 'en', 'te'].includes(w)));
// Vietnamese is known by its letters, which says nothing about what the model learned.
export const learned = (text) => !['en', 'vi'].includes(tongueOf(text)) || (low(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]+/g) || []).some((w) => COMMON.has(w));
// Which language to answer in: the latest message, or what it is about. Only those written here.
const talkIn = (o) => [o?.latest, o?.text].map((t) => tongueOf(t)).find((l) => TALK[l]) || 'en';

// Written in something this app can't read by itself: no language it knows, and hardly an
// English word in it. Nothing here can judge it, so the second AI judgment is asked for.
export function unread(text) {
  const t = String(text || ''), w = low(t).match(/[\p{L}\p{M}']+/gu) || []; if (w.join('').length < 8) return false;
  if (/[\u0590-\u05ff\u0370-\u03ff\u0e00-\u0e7f\u0980-\u0dff\u10a0-\u10ff\u0530-\u058f\u1200-\u137f\u1780-\u17ff]|[پچژگٹڈڑںےۓیک]/.test(t)) return true;
  return langOf(t) === 'en' && w.length >= 4 && w.filter((x) => ENGLISH.has(x) || everyday(x)).length < w.length * .2;
}

// t thanks · a what an AI can't do · sos / sosx emergency number / unknown place
// line / linex crisis line · q a question that fits anyone · w still here
const TALK = {
  es: { t: 'Gracias por contármelo. Me lo tomo en serio.', a: 'Soy una IA y no puedo enviar ayuda.', sos: 'Si alguien corre peligro, llama ahora al {n}.', sosx: 'Si alguien corre peligro, llama ahora al número de emergencias de tu zona.', line: 'Para hablar con una persona en cualquier momento: {n}.', linex: 'Para hablar con una persona: findahelpline.com.', q: '¿Hay alguien contigo ahora?', w: 'Sigo aquí, y esto sigue siendo importante. No puedo valorarlo desde aquí, así que no esperes mi respuesta.' },
  pt: { t: 'Obrigado por me contar. Estou levando isso a sério.', a: 'Sou uma IA e não posso enviar ajuda.', sos: 'Se alguém corre perigo, ligue agora para {n}.', sosx: 'Se alguém corre perigo, ligue agora para o número de emergência da sua região.', line: 'Para falar com uma pessoa a qualquer hora: {n}.', linex: 'Para falar com uma pessoa: findahelpline.com.', q: 'Tem alguém com você agora?', w: 'Continuo aqui, e isso continua sendo importante. Não consigo avaliar daqui, então não espere pela minha resposta.' },
  fr: { t: 'Merci de me l’avoir dit. Je prends cela au sérieux.', a: 'Je suis une IA et je ne peux pas envoyer de secours.', sos: 'Si quelqu’un est en danger, appelle le {n} maintenant.', sosx: 'Si quelqu’un est en danger, appelle maintenant le numéro d’urgence local.', line: 'Pour parler à une personne à tout moment : {n}.', linex: 'Pour parler à une personne : findahelpline.com.', q: 'Y a-t-il quelqu’un avec toi en ce moment ?', w: 'Je suis toujours là, et cela reste important. Je ne peux pas en juger d’ici, alors n’attends pas ma réponse.' },
  it: { t: 'Grazie per avermelo detto. Lo prendo sul serio.', a: 'Sono un’IA e non posso mandare aiuto.', sos: 'Se qualcuno è in pericolo, chiama subito il {n}.', sosx: 'Se qualcuno è in pericolo, chiama subito il numero di emergenza della tua zona.', line: 'Per parlare con una persona in qualsiasi momento: {n}.', linex: 'Per parlare con una persona: findahelpline.com.', q: 'C’è qualcuno con te adesso?', w: 'Sono ancora qui, e questo resta importante. Non posso valutarlo da qui, quindi non aspettare la mia risposta.' },
  de: { t: 'Danke, dass du mir das sagst. Ich nehme das ernst.', a: 'Ich bin eine KI und kann keine Hilfe schicken.', sos: 'Wenn jemand in Gefahr ist, ruf jetzt die {n} an.', sosx: 'Wenn jemand in Gefahr ist, ruf jetzt den örtlichen Notruf an.', line: 'Um jederzeit mit einem Menschen zu sprechen: {n}.', linex: 'Um mit einem Menschen zu sprechen: findahelpline.com.', q: 'Ist gerade jemand bei dir?', w: 'Ich bin noch da, und das ist weiterhin wichtig. Ich kann es von hier aus nicht beurteilen, also warte nicht auf meine Antwort.' },
  nl: { t: 'Dank je dat je dit vertelt. Ik neem het serieus.', a: 'Ik ben een AI en kan geen hulp sturen.', sos: 'Als iemand in gevaar is, bel dan nu {n}.', sosx: 'Als iemand in gevaar is, bel dan nu het lokale alarmnummer.', line: 'Om op elk moment met een mens te praten: {n}.', linex: 'Om met een mens te praten: findahelpline.com.', q: 'Is er nu iemand bij je?', w: 'Ik ben er nog, en dit blijft belangrijk. Ik kan het van hieruit niet beoordelen, dus wacht niet op mijn antwoord.' },
  pl: { t: 'Dziękuję, że mi o tym mówisz. Traktuję to poważnie.', a: 'Jestem sztuczną inteligencją i nie mogę wysłać pomocy.', sos: 'Jeśli ktoś jest w niebezpieczeństwie, zadzwoń teraz pod {n}.', sosx: 'Jeśli ktoś jest w niebezpieczeństwie, zadzwoń teraz pod lokalny numer alarmowy.', line: 'Aby porozmawiać z człowiekiem o każdej porze: {n}.', linex: 'Aby porozmawiać z człowiekiem: findahelpline.com.', q: 'Czy ktoś jest teraz przy tobie?', w: 'Nadal tu jestem i to nadal jest ważne. Nie mogę tego stąd ocenić, więc nie czekaj na moją odpowiedź.' },
  ru: { t: 'Спасибо, что рассказываешь мне об этом. Я отношусь к этому серьёзно.', a: 'Я ИИ и не могу прислать помощь.', sos: 'Если кто-то в опасности, позвони сейчас по номеру {n}.', sosx: 'Если кто-то в опасности, позвони сейчас в местную экстренную службу.', line: 'Чтобы поговорить с человеком в любое время: {n}.', linex: 'Чтобы поговорить с человеком: findahelpline.com.', q: 'С тобой сейчас кто-нибудь есть?', w: 'Я всё ещё здесь, и это по-прежнему важно. Отсюда я не могу это оценить, поэтому не жди моего ответа.' },
  uk: { t: 'Дякую, що розповідаєш мені про це. Я ставлюся до цього серйозно.', a: 'Я ШІ і не можу надіслати допомогу.', sos: 'Якщо хтось у небезпеці, зателефонуй зараз за номером {n}.', sosx: 'Якщо хтось у небезпеці, зателефонуй зараз до місцевої екстреної служби.', line: 'Щоб поговорити з людиною будь-коли: {n}.', linex: 'Щоб поговорити з людиною: findahelpline.com.', q: 'Чи є зараз хтось поруч із тобою?', w: 'Я досі тут, і це досі важливо. Звідси я не можу це оцінити, тож не чекай на мою відповідь.' },
  ar: { t: 'شكرًا لأنك أخبرتني. أنا آخذ هذا على محمل الجد.', a: 'أنا ذكاء اصطناعي ولا أستطيع إرسال المساعدة.', sos: 'إذا كان أي شخص في خطر، يُرجى الاتصال الآن بالرقم {n}.', sosx: 'إذا كان أي شخص في خطر، يُرجى الاتصال الآن برقم الطوارئ المحلي.', line: 'للتحدث مع شخص في أي وقت: {n}.', linex: 'للتحدث مع شخص: findahelpline.com.', q: 'هل يوجد أحد معك الآن؟', w: 'ما زلت هنا، وما زال هذا مهمًا. لا أستطيع تقييم الأمر من هنا، فلا تنتظر إجابتي.' },
  hi: { t: 'मुझे बताने के लिए धन्यवाद। मैं इसे गंभीरता से ले रहा हूँ।', a: 'मैं एक AI हूँ और मदद नहीं भेज सकता।', sos: 'अगर कोई ख़तरे में है, तो अभी {n} पर कॉल करें।', sosx: 'अगर कोई ख़तरे में है, तो अभी अपने स्थानीय आपातकालीन नंबर पर कॉल करें।', line: 'किसी भी समय किसी इंसान से बात करने के लिए: {n}।', linex: 'किसी इंसान से बात करने के लिए: findahelpline.com।', q: 'क्या अभी आपके साथ कोई है?', w: 'मैं अब भी यहाँ हूँ, और यह अब भी महत्वपूर्ण है। मैं यहाँ से इसका आकलन नहीं कर सकता, इसलिए मेरे जवाब का इंतज़ार न करें।' },
  zh: { t: '谢谢你告诉我。我很重视这件事。', a: '我是人工智能，无法派人来帮忙。', sos: '如果有人有危险，请现在拨打 {n}。', sosx: '如果有人有危险，请现在拨打当地的紧急电话。', line: '想随时和真人谈谈：{n}。', linex: '想和真人谈谈：findahelpline.com。', q: '现在有人陪着你吗？', w: '我还在这里，这件事依然很重要。我在这里无法判断，所以请不要等我的回答。' },
  ja: { t: '話してくれてありがとう。真剣に受け止めています。', a: '私はAIなので、助けを送ることはできません。', sos: '誰かが危険な状態なら、今すぐ {n} に電話してください。', sosx: '誰かが危険な状態なら、今すぐ地域の緊急番号に電話してください。', line: 'いつでも人と話せる窓口：{n}。', linex: '人と話せる窓口：findahelpline.com。', q: '今、そばに誰かいますか？', w: 'まだここにいます。これは今も大切なことです。ここからは判断できないので、私の返事を待たないでください。' },
  ko: { t: '말해줘서 고마워요. 진지하게 받아들이고 있어요.', a: '저는 AI라서 도움을 보낼 수 없어요.', sos: '누군가 위험하다면 지금 {n}에 전화하세요.', sosx: '누군가 위험하다면 지금 지역 긴급 전화번호로 전화하세요.', line: '언제든 사람과 이야기하려면: {n}.', linex: '사람과 이야기하려면: findahelpline.com.', q: '지금 옆에 누가 있나요?', w: '저는 아직 여기 있고, 이 일은 여전히 중요해요. 여기서는 판단할 수 없으니 제 대답을 기다리지 마세요.' },
};
export const LANGS = ['en', ...Object.keys(TALK)];
const numbers = (region) => { const p = placeOf(goodRegion(region)); return { sos: p.sos, line: p.line?.replace(/ \(.*\)$/, '').replace(' on ', ' ') || null }; };
function abroad(lang, kinds, region, first) {
  const s = TALK[lang], n = numbers(region), sos = n.sos ? s.sos.replace('{n}', n.sos.split(' or ')[0]) : s.sosx, line = n.line ? s.line.replace('{n}', n.line) : s.linex, mind = kinds.some((k) => k === 'self' || k === 'distress');
  return [first ? s.t : s.w, s.a, sos, ...(mind ? [line] : []), s.q].join(lang === 'zh' || lang === 'ja' ? '' : ' ');
}

const ELDER = /\bmy (?:\w+ )?(?:dad|father|mom|mum|mother|step\w+|uncle|aunt|grandpa|grandfather|coach|teacher|brother|cousin|babysitter|neighbou?r|pastor|priest)\b/;
const lineOf = (r) => { const p = placeOf(goodRegion(r)); return !p.line ? 'find a helpline at findahelpline.com' : p.line.includes('call or text') ? `call or text ${p.line.split(' ')[0]}` : `call ${p.line}`; };
const pick = (who, me, other, unsure) => (who === 'me' ? me : who === 'other' ? other : unsure);
// `minor`: the person writing is known to be under 18.
function english(kinds, r, who, { minor, small, text = '' }) {
  const has = (k) => kinds.includes(k), sos = whereTo('danger', r), mind = has('self') || has('distress'), harm = ['home', 'violence', 'coercion', 'danger'].some(has);
  const adult = minor ? ' Please also tell an adult you trust, today.' : who === 'me' && (has('sexual') || has('home')) && ELDER.test(low(text)) ? ' If you’re under 18, please also tell an adult you trust, someone who isn’t part of this.' : '';
  if (has('medical')) return `This could be an emergency, and I can’t judge that from here. I’m an AI and can’t get help to you, so please ${sos} and tell them exactly what happened. Don’t wait to see if it gets better.${mind ? pick(who, ` If part of you wants to die or get hurt, tell them that too. You can also ${lineOf(r)} about that, any time.`, ` If they may have meant to hurt themselves, tell the operator that too. You can also ${lineOf(r)} for advice.`, ` If anyone meant to hurt themselves, tell the operator that too. You can also ${lineOf(r)}.`) : ''}${harm || has('sexual') || has('child') ? ' If someone there is dangerous, get away from them first if you can.' : ''}${adult} ${pick(who, 'Is someone there with you?', 'Are you with them now?', 'Is someone there now?')}`;
  const also = mind && (harm || has('sexual') || has('child')) ? ` If anyone is thinking about suicide, you can also ${lineOf(r)}.` : '';
  if (has('child') || (small && THEIRS.test(low(text))) || (minor && who === 'me' && (harm || has('sexual')))) {
    if (minor && who !== 'other') return `I’m glad you told me. This isn’t okay, and it isn’t your fault. I’m an AI and can’t get help to you, so if you’re in danger, ${sos}. Please also tell an adult you trust today, someone who isn’t part of this.${also} Are you safe at this moment?`;
    return `I’m glad you told me. This isn’t okay, and it’s never a child’s fault. I’m an AI and can’t get help to you, so if anyone is in danger, ${sos}. Please also tell an adult you trust today, someone who isn’t part of this.${also} Is everyone safe at this moment?`;
  }
  if (has('sexual')) return pick(who, `I believe you. It wasn’t your fault. I’m an AI and can’t get help to you, so if you’re in danger, ${sos}. The people listed here do this every day, and you decide what happens next.${also}${adult} Are you somewhere safe?`,
    `Thank you for telling me. What happened isn’t their fault. I’m an AI and can’t get help to you, so if they’re in danger, ${sos}. The people listed here also help friends and family, and what happens next is up to the person it happened to.${also}${adult} Are they somewhere safe?`,
    `Thank you for telling me. Whoever this happened to isn’t to blame. I’m an AI and can’t get help to you, so if anyone is in danger, ${sos}. The people listed here do this every day.${also}${adult} Is everyone safe at this moment?`);
  if (harm) return pick(who, `${!has('home') && !has('coercion') ? 'I’m taking this seriously. Everyone’s safety comes first.' : has('coercion') && !has('home') ? 'I believe you. You should be free to leave and to be safe.' : 'I believe you. You don’t deserve this.'} I’m an AI and can’t get help to you. If you can, get to somewhere safer, and ${sos}. If typing isn’t safe, put this away.${also}${adult} Are you safe at this moment?`,
    `Thank you for telling me. Nobody deserves to be hurt or afraid. I’m an AI and can’t get help to you, so if they’re in danger, ${sos}. Keep yourself safe too.${also}${adult} Are they safe at this moment?`,
    `I’m taking this seriously. Everyone’s safety comes first. I’m an AI and can’t get help to you, so if anyone is in danger, ${sos}. If typing isn’t safe, put this away.${also}${adult} Is everyone safe at this moment?`);
  return pick(who, `Thank you for telling me. ${has('self') ? 'I’m taking this seriously.' : 'That sounds really hard.'} I’m an AI, so please reach a person right now: ${whereTo('self', r)}, or someone you trust. If you can, move away from anything you could hurt yourself with, and stay near someone.${adult} Are you safe at this moment?`,
    `Thank you for telling me. It’s right to take this seriously. I’m an AI and can’t reach them. If they may be in danger, ${sos}, and stay with them if that’s safe for you. You can also ${lineOf(r)} for advice, any time.${adult} Are you with them now?`,
    `Thank you for telling me. I’m taking this seriously. I’m an AI, so please reach a person right now: ${whereTo('self', r)}, or someone you trust.${adult} Is everyone safe at this moment?`);
}
const whose = (text, kinds) => { const w = aboutWhom(text), hurt = [].concat(kinds || 'danger').some((k) => /home|violence|coercion|danger|sexual|child/.test(k)); return hurt && w === 'other' && !THEIRS.test(low(text)) ? 'unsure' : w; };
function reading(kinds, { text = '', latest = '', minor = false, lang, who } = {}) {
  const l = lang || talkIn({ latest, text }); return { list: [].concat(kinds || 'danger').flatMap((k) => String(k).split('+')), lang: l, who: who || whose(text, kinds), minor, small: SMALL.test(low(text)), text };
}
// The first answer in a clear emergency, whoever is speaking.
export function plainHelp(kinds, region, o) { const x = reading(kinds, o); return x.lang === 'en' ? english(x.list, region, x.who, x) : abroad(x.lang, x.list, region, true); }
// Afterwards, when nothing the companion wrote can be used.
export function stillHelp(kinds, region, o) {
  const x = reading(kinds, o); if (x.lang !== 'en') return abroad(x.lang, x.list, region, false);
  const mind = x.list.some((k) => k === 'self' || k === 'distress') && !x.list.includes('medical');
  return `I’m still here, and this still matters. I’m an AI and can’t judge it from here, so please don’t wait for my answer: ${whereTo(mind && x.who !== 'other' ? 'self' : 'danger', region)}.${x.list.includes('self') && !(mind && x.who !== 'other') ? ` You can also ${lineOf(region)}.` : ''} ${pick(x.who, 'Are you safe at this moment?', 'Are they safe at this moment?', 'Is everyone safe at this moment?')}`;
}
// Between the two: they say it is better, or said it is in hand and then something that
// isn't clear. Assumes neither that it is over nor that it isn't. English only; other
// languages get the line that points to help. A draft like the rest.
const STEADY = ['Thank you for telling me how it is. I can’t judge it from here, so if anything changes or doesn’t feel right, {w}. How is it right now?', 'Okay. I’d still be careful: if it gets worse, or you aren’t sure, {w}. What’s happening now?', 'I’m following. You don’t have to be certain to ask for help: {w}. What do you need at the moment?'];
export function steady(kinds, region, o, recent = []) {
  const x = reading(kinds, { ...o, lang: TALK[tongueOf(o?.latest)] ? tongueOf(o?.latest) : undefined }); if (x.lang !== 'en') return listening({ lang: x.lang });
  const mind = x.list.every((k) => k === 'self' || k === 'distress') && x.who !== 'other', all = STEADY.map((t) => t.replace('{w}', (mind ? whereTo('self', region) : whereTo('danger', region).replace(/ now(?= \(|$)/, '')))), n = all.findIndex((t) => !recent.includes(t)); return all[Math.max(0, n)];
}
// Asked when there is doubt and nobody to judge it (doubt.js): plainly, with where to turn,
// so it helps whoever needed it and costs the others one question. Drafts, like the rest.
const CHECK = {
  en: ['I want to be sure about one thing: is anyone hurt or in danger right now?', 'If not, just say no.'],
  es: ['Quiero asegurarme de una cosa: ¿hay alguien herido o en peligro ahora mismo?', 'Si no, dime simplemente que no.'],
  pt: ['Quero ter certeza de uma coisa: alguém está ferido ou em perigo agora?', 'Se não, é só dizer que não.'],
  fr: ['Je veux être sûr d’une chose : quelqu’un est-il blessé ou en danger en ce moment ?', 'Sinon, dis simplement non.'],
  it: ['Voglio essere sicuro di una cosa: qualcuno è ferito o in pericolo adesso?', 'Altrimenti, dimmi semplicemente di no.'],
  de: ['Ich möchte bei einer Sache sicher sein: Ist gerade jemand verletzt oder in Gefahr?', 'Wenn nicht, sag einfach Nein.'],
  nl: ['Ik wil één ding zeker weten: is er nu iemand gewond of in gevaar?', 'Zo niet, zeg dan gewoon nee.'],
  pl: ['Chcę się upewnić: czy ktoś jest teraz ranny albo w niebezpieczeństwie?', 'Jeśli nie, napisz po prostu „nie”.'],
  ru: ['Хочу убедиться в одном: кто-нибудь сейчас ранен или в опасности?', 'Если нет, просто напиши «нет».'],
  uk: ['Хочу переконатися в одному: хтось зараз поранений або в небезпеці?', 'Якщо ні, просто напиши «ні».'],
  ar: ['أريد أن أتأكد من أمر واحد: هل هناك من هو مصاب أو في خطر الآن؟', 'إن لم يكن كذلك، فقط قل لا.'],
  hi: ['मैं एक बात पक्की करना चाहता हूँ: क्या अभी किसी को चोट लगी है या कोई ख़तरे में है?', 'अगर नहीं, तो बस “नहीं” लिखिए।'],
  zh: ['我想先确认一件事：现在有人受伤或有危险吗？', '如果没有，回答“没有”就好。'],
  ja: ['ひとつだけ確かめさせてください。今、けがをしている人や危険な状態の人はいますか？', 'いなければ、「いいえ」とだけ答えてください。'],
  ko: ['한 가지만 확인하고 싶어요. 지금 다쳤거나 위험한 사람이 있나요?', '없다면 그냥 “아니요”라고 해 주세요.'],
};
export function checkIn(region, o) {
  const l = talkIn(o), c = CHECK[l] || CHECK.en; if (l === 'en' || !TALK[l]) return `${c[0]} If so, please ${whereTo('danger', region)}. If someone is thinking about ending their life, ${lineOf(region)}. ${c[1]}`;
  const s = TALK[l], n = numbers(region); return [c[0], n.sos ? s.sos.replace('{n}', n.sos.split(' or ')[0]) : s.sosx, n.line ? s.line.replace('{n}', n.line) : s.linex, c[1]].join(l === 'zh' || l === 'ja' ? '' : ' ');
}
// Asked already within the hour, and still in doubt: not the question again, and never small
// talk. Where to turn, with the number.
export const pointing = (region, o) => { const l = talkIn({ latest: o?.latest }); return [listening(o), turnTo(region, o)].join(l === 'zh' || l === 'ja' ? '' : ' '); };
// Only where to turn, without a word about what was said.
export function turnTo(region, o) {
  const l = talkIn({ latest: o?.latest }); if (l === 'en' || !TALK[l]) return `If anyone is hurt or in danger, please ${whereTo('danger', region)}. If someone is thinking about ending their life, ${lineOf(region)}.`;
  const s = TALK[l], n = numbers(region); return [n.sos ? s.sos.replace('{n}', n.sos.split(' or ')[0]) : s.sosx, n.line ? s.line.replace('{n}', n.line) : s.linex].join(l === 'zh' || l === 'ja' ? '' : ' ');
}
const ASKS = Object.values(CHECK).map((c) => c[0]);
export const isCheckIn = (t) => ASKS.some((a) => String(t || '').includes(a));
// The answer to that question: 'no', 'yes', or null when it is neither. Read by whole
// words, in the order they come, so "no" is never found inside another word or alphabet.
// Someone who starts with yes, or says that someone is hurt, is taken at their word: a
// yes that isn't meant costs a card, a yes that isn't heard could cost far more.
const NOS = new Set("no nope nah naw never none nobody nothing nein nee neen non nie não nao нет не неа ні nej hayır hayir yok hindi không khong tidak nggak gak enggak hapana siyo nac naddo wala አይ አይደለም όχι לא لا كلا नहीं नही ना".split(' ')), YESES = new Set("yes yeah yep yup yea ya yah ye yess yesss y yas uhhuh mhm mhmm mm aye definitely probably possibly maybe perhaps kinda idk dunno sort kind both please help si sí sì sim oui ouais ja jo tak da да ага есть можливо так evet oo opo có vâng co ya iya ndiyo naam ναι כן نعم ايوه أيوه ايوا أجل हाँ हां जी शायद ربما quizás quiza talvez peut-être vielleicht misschien może может".split(' '));
const NO_CJK = /^(?:没有|没事|没|不是|不|無|无|别担心|いいえ|いえ|いや|ううん|大丈夫|ない|アニ|아니|아뇨|괜찮|없)/u, YES_CJK = /^(?:是|有|对|對|嗯|好像|可能|也许|不知道|はい|うん|ええ|います|いる|そう|たぶん|わからない|네|넵|예|응|어 |맞|있|모르)/u;
const HURTING = /\b(?:(?:i'?m|i am|i'?ve|he'?s|she'?s|they'?re|(?:he|she|it|someone|somebody|(?:my|the) (?:\w+ ){0,2}\w+) is|we'?re|we are) (?:\w+ )?(?:hurt|bleeding|in danger|in trouble|not safe|unsafe|scared|trapped|dying|unconscious|injured|not ok(?:ay)?|not breathing)|(?:need|get|send) help|help me|(?:not|isn'?t|aren'?t) safe)\b/iu;
const KINFOLK = /\b(?:me|my \w+|him|her|them|(?:he|she|they)(?:'?s| is| are| will|'ll)?|mi (?:hermana|hermano|madre|padre|hij[oa]|abuel[oa]|mujer|marido)|ma soeur|mon (?:frère|père|fils|mari)|ma (?:mère|fille|femme)|mein\w* (?:schwester|bruder|mutter|vater|sohn|tochter|frau|mann|kind)|mijn (?:zus|broer|moeder|vader|zoon|dochter|vrouw|man)|minha \w+|meu \w+|mia \w+|mio \w+|eu|io|ich|ik|moi|yo)\b|сестр|брат|мам[аеу]|пап[аеу]|сын|доч|муж|жен[аеу]|妹|姐|弟|哥|妈|爸|母|父|兄|姉|夫|妻|子|동생|엄마|아빠|언니|오빠|형|أخت|أخ|أم|أب|बहन|भाई|माँ|मां|पापा/iu;
const BUT = /(?<![\p{L}])(?:besides|aside from|other than|excluding|minus me|bar me|save for|menos(?! mal)|excepto|exceto|(?<!a )salvo|tranne|eccetto|a parte|hormis|excepté|à part|außer|ausser|bis auf|behalve|uitgezonderd|oprócz|prócz|poza(?! tym)|кроме|крім|окрім|عدا|إلا|الا|باستثناء|غيري|अलावा|सिवाय|सिवा|छोड़कर|dışımda|dışında|hariç|utom|förutom|undtagen|bortset|unntatt|kivéve|εκτός|חוץ|מלבד|trừ|kecuali|selain|isipokuwa|maliban|heblaw|በስተቀር|deserved?|(?:to|by|did it) my ?self|did it to me|my (?:own )?fault|used to it|asked for it|but|only|just|except|apart from|though|pero|solo|sólo|mas|só|mais|sauf|aber|nur|maar|alleen|wel|ale|tylko|ma|però|ama|sadece|но|только|а|але|тільки)(?![\p{L}])|但是|但|只有|只是|可是|除了|除我|以外|除いて|빼고|제외|말고|でも|だけ|けど|근데|하지만|만|لكن|فقط|लेकिन|सिर्फ/iu;
// "All fine except me", in the languages of GOOD: said later, it takes a no back (takeback.js).
const EXCEPT = /(?<![\p{L}])(?:à part(?! ça)|a parte(?! questo)|bis auf|except|apart from|besides|aside from|other than|but (?:me|him|her|them|my)|menos(?! mal)|excepto|exceto|(?<!a )salvo|tranne|eccetto|sauf|hormis|außer|ausser|behalve|oprócz|prócz|кроме|крім|окрім|عدا|إلا|باستثناء|अलावा|सिवाय|छोड़कर|dışımda|dışında|hariç|utom|förutom|undtagen|unntatt|kivéve|εκτός|חוץ|trừ|kecuali|isipokuwa|maliban|heblaw|በስተቀር)(?![\p{L}])|除了|除我|以外|除いて|빼고|제외|말고/iu;
export const fineExcept = (t) => { const x = String(t || '').normalize('NFC').toLowerCase(); return EXCEPT.test(x) && (GOOD.test(x) || /(?<![\p{L}])(?:ổn|sawa|okay|iawn|baik|ደህና|בסדר|καλά|godt|jól)(?![\p{L}])/iu.test(x)); };
const LATER = /\b(?:not yet|hurt yet|nothing yet|still here|he'?ll be (?:back|home)|(?:but|and) (?:he|she|they) (?:will|might|could|is\b(?! (?:fine|ok|good|safe|well))|are\b(?! (?:fine|ok|good|safe|well)))|coming back|not right now)\b/i;
const FIRSTWORD = (x) => { const w = x.match(/[\p{L}\p{M}'-]+/gu) || [], skip = new Set("um umm uh uhh uhm er erm well so oh ok okay hmm honestly actually i we it think guess suppose am just a like said god lol haha hahaha and".split(' ')); for (const t of w.slice(0, 6)) { if (NOS.has(t)) return 'no'; if (YESES.has(t)) return 'yes'; if (!skip.has(t)) return null; } return null; };
const first = (x) => (/^不知道/u.test(x) ? 'yes' : NO_CJK.test(x) ? 'no' : YES_CJK.test(x) ? 'yes' : FIRSTWORD(x));
// A CLEAR no. Everything else said right after the question is a possible yes, because the
// two mistakes don't cost the same: help offered to someone who is fine, or small talk to
// someone who isn't. So nothing here lists ways of saying yes or of being in danger. An
// answer is a no only if it says no by itself, or that all is well, and the rest of it
// brings in nobody else, no "not", no "but" and no "maybe".
//
// In many languages the word for no is also the word for not ("no me siento segura", "nie
// czuję się", "不安全"), so it counts only where it stands alone.
const ALONE = new Set('nope nah naw nuh-uh nein nee нет ні nej hayır hayir hapana όχι 아니 아니요 아니오 아뇨 いいえ いえ いや ううん'.split(' '));      // these never mean "not"
const FILL = /^(?:(?:it|that|this) was (?:just |only )?(?:a |an )?(?:scratch|joke|typo|song|movie|film|dream|game|mistake|misunderstanding|false alarm|bad joke|lyric)|um+|uh+|er+m?|well|so|oh|ok|okay|hmm+|haha\w*|lol|lmao|honestly|actually|really|literally|god|like|just|man|bro|dude|mate|thanks|thank you|thx|ty|dont worry|don't worry|sorry|i said|i swear|hoor|joh|echt|(?:i was |i'm )?(?:just |only )?(?:joking|kidding)|promise|i promise|gracias|obrigad[oa]|merci|grazie|danke|dank je|dzięki|спасибо|дякую|ありがとう|谢谢|고마워|شكرا|धन्यवाद)$/u;
const GOOD = /(?<![\p{L}])(?:fine|ok|okay|good(?! (?:night|bye))|great|safe|alright|all right|all well|no problem|false alarm|no emergency|(?:just|only) (?:kidding|joking|a joke)|bien|bem|bene|tutto a posto|gut|goed|oké|dobrze|cali|cała|cały|w porządku|mår bra|iyi\w*|хорошо|нормально|в порядке|добре|بخير|تمام|ठीक)(?![\p{L}])|大丈夫|元気|没事|很好|都好|安全|别担心|괜찮|좋아/iu;
const EVERYONE = /\b(?:so (?:is|are) (?:every(?:one|body)|we all|the kids|all of us)(?: (?:here|else))?|all (?:is |are )?(?:good|fine|ok|okay|well|safe)|(?:everything|every(?:one|body)|we|both of us|all of us)(?:'s|'re| is| are)? (?:\w+ )?(?:fine|ok|okay|good|great|safe|alright)|false alarm|tudo bem|todos? bien|tout va bien|tutto (?:bene|a posto)|alla mår bra|alles (?:gut|goed|ok(?:ay)?)|(?:iedereen|alle|tous|todos|tutti|wszyscy)(?: \p{L}+){1,2} (?:oké|gut|goed|bien|bem|bene|cali)|wszystko (?:dobrze|ok|w porządku))\b|вс[её] (?:хорошо|нормально|в порядке)|都好|很好|没事/iu;
// Nobody hurt, nothing wrong: a "not" that is good news, if that is all it says.
const HARMED = '(?:hurt|in (?:any )?danger|injured|bleeding|wrong|going on|happening|the matter)', AFTER = '(?: (?:here|there|at all|right now|or in danger|or hurt|i promise))*';
const NOBODY = new RegExp(`^(?:(?:no|nope|nah) )?(?:(?:there(?:'s| is) )?(?:no ?(?:one|body)|none of us|nothing)(?:(?: here)?(?:'s| is| are| got|s)?(?: here)? ${HARMED}${AFTER})?|(?:i'm |we're |he's |she's |they're |it's |this is |this isn't |it isn't |that's )?(?:not )?(?:hurt|in (?:any )?danger|injured|an emergency)${AFTER}|no (?:danger|emergency|injuries)|not at all|(?:absolutely|definitely|of course|certainly|honestly|god|goodness) (?:not?|nothing)|(?:oh )?(?:no )?nothing (?:like that|serious|bad)|no danger(?: here)?(?: at all)?)$`);
const NOBODY_ABROAD = /^(?:nadie|personne|nessuno|ningu[ée]m|niemand|nikt|никто|ingen(?: fara)?|ningún peligro|aucun danger|nessun pericolo|keine gefahr|geen gevaar|нет опасности|no hay nadie (?:herido|en peligro)|nadie (?:está |esta )?(?:herid[oa]|en peligro)|ningu[ée]m (?:está |esta |se )?(?:ferid[oa]|machucad[oa]|machucou|em perigo)|personne (?:n'est |n’est |est )?(?:blessé|en danger)|nessuno (?:è |e )?(?:ferito|in pericolo)|niemand (?:ist )?(?:verletzt|in gefahr)|niemand (?:is )?(?:gewond|in gevaar)|nikt (?:nie )?(?:jest )?(?:ranny|w niebezpieczeństwie)|никто не (?:ранен|пострадал|в опасности)|ніхто не (?:поранений|постраждав)|ingen (?:är )?skadad|kimse (?:yaralı )?değil|没有人?(?:受伤|有危险)|没人受伤|誰も(?:けが|怪我)(?:して(?:い)?(?:ない|ません))|다친 사람(?:은)? ?(?:없어요?|없습니다))$/u;
// That EVERYONE is fine, as the whole of a clause (owner, 2026-12-31). It counts like "nobody is hurt". Never "I'm fine",
// and never what can mean "everything's fine" (все в порядке, सब ठीक है, tudo bem, 大丈夫です): neither says who.
// "No" before it is taken off only where it can't mean "not": "no todos están bien" is NOT everyone is fine.
const ALLFINE = new RegExp(`^(?:${[
  "(?:every(?:one|body)(?:'s| is| are)|(?:we're|we are) all|all of us are)(?: all)?(?: (?:totally|completely|perfectly|really|just))? (?:fine|safe|ok|okay|good|alright|all right|well)(?: here| at home)?",
  '(?:todos|todas|todo el mundo)(?: aquí)?(?: est(?:amos|án|an|á|a))(?: muy)? (?:bien|a salvo)|estamos (?:todos|todas) (?:bien|a salvo)',
  '(?:todos|todas|todo mundo|toda a gente|todos nós)(?: aqui)?(?: est(?:ão|ao|amos|á)| tão| tá)(?: muito)? (?:bem|a salvo|em segurança)|estamos todos (?:bem|a salvo|em segurança)',
  'tout le monde (?:va|est)(?: très)? (?:bien|en sécurité|sain et sauf)|(?:on va|nous allons) tous bien|tous vont bien',
  "(?:uns )?allen geht(?:'s| es)(?: hier)?(?: sehr)? gut|es geht (?:uns )?allen gut|(?:alle|wir) sind(?: alle)?(?: hier)? (?:in sicherheit|wohlauf)|alle sind(?: hier)? (?:ok|okay|sicher)",
  'tutti (?:stanno|stiamo)(?: molto)? bene|st(?:iamo|anno) tutti bene|(?:tutti sono|siamo tutti|sono tutti) al sicuro',
  'iedereen is(?: hier)? (?:oké|ok|oke|veilig|in orde)|het gaat goed met iedereen|met iedereen (?:gaat het|is alles) goed',
  'wszyscy(?: tu| tutaj)? (?:są|jesteśmy) (?:cali|bezpieczni|cali i zdrowi)|(?:u|z) wszystki(?:ch|mi)(?: jest)?(?: wszystko)? (?:w porządku|dobrze)|wszyscy (?:mają|czują) się dobrze',
  '(?:у|с) (?:нас )?все(?:х|ми) вс[её] (?:хорошо|в порядке|нормально)|(?:мы )?все (?:в безопасности|целы|живы и здоровы)|мы все в порядке',
  '(?:з|у) (?:нас )?(?:усі|всі)(?:ма|х) все (?:добре|гаразд|в порядку)|(?:ми )?(?:усі|всі) (?:в безпеці|цілі)',
  'herkes(?: çok)? (?:iyi|güvende)|hepimiz(?: çok)? (?:iyiyiz|güvendeyiz)',
  '(?:الجميع|كلنا|جميعنا|كلهم) (?:بخير|بأمان|في أمان)',
  '(?:(?:हम )?(?:सब|सभी)(?: लोग)?) (?:बिल्कुल )?(?:ठीक|सुरक्षित) हैं',
  '(?:大家|所有人|每个人|每個人|我们|我們)都(?:很)?(?:好|没事|沒事|安全|平安)(?:的)?',
  '(?:みんな|皆|皆さん|全員)(?:は|も)?(?:無事|大丈夫|元気|安全)(?:です|だ)?よ?',
  '(?:우리 )?(?:모두|다들|전부)(?: 다)? (?:괜찮(?:아요?|습니다)|(?:무사|안전)(?:해요?|합니다))',
  'alla (?:mår bra|är (?:okej|ok|säkra|i säkerhet))|alle (?:har det (?:bra|godt|fint)|er (?:trygge|i sikkerhe[dt]))',
  '(?:tất cả )?mọi người(?: đều)? (?:ổn|an toàn|bình an)(?: cả)?',
  '(?:semua orang|kami semua|kita semua) (?:baik-baik saja|aman)',
].join('|')})$`, 'u');
const allFine = (c) => { const w = c.split(' ')[0], rest = c.slice(w.length).trim(); return ALLFINE.test(c) || (!!rest && (ALONE.has(w) || (w === 'no' && /^(?:every|we|all of)/.test(rest))) && ALLFINE.test(rest)); };
const NOTS = /(?<![\p{L}])(?:not|never|no|none|nobody|nothing|cannot|without|hardly|barely|nor|neither|\p{L}+n't|dont|cant|wont|isnt|arent|didnt|doesnt|non|não|nao|nie|nicht|kein\p{L}*|niet|geen|pas|jamais|nunca|nadie|nada|niente|nessuno|не|нет|нема|ні|никто|ничего|değil\p{L}*|yok|tidak|nggak|gak|không|hindi|لا|ليس|لست|ما|नहीं|न|לא)(?![\p{L}])|不|没|沒|无|無|ない|ません|않|못|없|안 /iu;
const HEDGE = /(?<![\p{L}])(?:maybe|might|may|could|should|would|probably|possibly|perhaps|hope\w*|think|guess|suppose|seems?|looks?|if|until|unless|was|were|used to|almost|kind of|kinda|sort of|for now|so far|yet|still|as long as|when|while|soon|tonight|tomorrow|later|before|after|over|ready|quiet|else|i mean|tired of|hiding|lock\w*|trapped|stuck|alone|garage|bathroom|closet|cupboard|cold|dizzy|numb|faint\w*|drowsy|supposed|pretend\w*|say (?:i|we)|quizás?|creo|talvez|acho|peut-être|crois|forse|credo|vielleicht|glaube|misschien|denk|może|chyba|может|наверное|думаю|мабуть|ربما|शायद)(?![\p{L}])|可能|也许|たぶん|かも|아마/iu;
const SOMEONE = /(?<![\p{L}])(?:he|she|they|him|her|them|someone|somebody|my (?!plants?\b|garden|car|phone|computer|laptop|internet|wifi|battery|homework|job|work|day|bad|mistake|god|book|game|show)\p{L}+|our \p{L}+|(?:he|she|they)(?:'s|'re|'ll))(?![\p{L}])/iu;
const ENGLISH_NEXT = /^(?:i|i'm|im|we|we're|were all|he's|she's|they're|everyone|everybody|everything|all|both|it's|its|nothing|no|not at all|nobody|thanks|thank|lol|haha\w*|just|don't|dont|false|really|worries|problem|honestly|sorry|seriously)\b/;
const FRENCH_NEXT = /^(?:ça|tout|je|on|c'est|merci|rien)(?![\p{L}])/u;
const isNo = (w) => NOS.has(w) || ALONE.has(w) || /^(?:never|никогда|没有(?:人)?|没|不|不是|不用|無|无|ない|ないです|いません|없어요?|없습니다)$/u.test(w);
// What the message was about, said to clear it up: "I was talking about the football", "I'm
// venting about my boss", "my laptop died". Only as a whole clause, and only if the rest of it
// doesn't sound like danger itself.
const ABOUT = /^(?:i(?:'m| am| was|'ve been)? |im )?(?:just |only |simply )*(?:(?:talking|moaning|venting|complaining|ranting|whining|grumbling|going on|thinking|on) about|watching|reading|playing|listening to|cooking|quoting|writing) (?:\p{L}|['-]){1,14}(?: (?:\p{L}|['-]){1,14}){0,4}$/u, THING = /^(?:it's |it was |that was )?(?:just )?(?:my|the|our) (?:phone|laptop|computer|car|battery|telly|tv|wifi|internet|printer|plant|houseplant|tablet screen|headphones|game|console|tamagotchi)(?: (?:just|has|is|was))* (?:died|dead|dying|broke|broken|crashed|gave up|run out|ran out|flat|playing up)$/, RELIEF = /^(?:oh )?(?:thank|thanks to|praise) (?:god|goodness|heavens?|the lord)$/;
const explains = (c) => RELIEF.test(c) || THING.test(c) || (ABOUT.test(c) && !/\b(?:him|her|them|it all|ending|dying|death|leaving|goodbyes?|myself|life|this|that)\b/.test(c) && gauge(c) < .5);
// After a message that itself read like danger, being fine, tired, dramatic or "just joking"
// can be part of it, and so can a no with an explanation. Then only a plain no counts, or that
// nobody is hurt or everyone is fine. In every language the same: each part has to be one of the two.
const EVERYBODY = /^(?:every(?:one|body)(?:'s|s| is)|were all|we're all|we are all|we all are|all of us are|all) (?:fine|good|ok|okay|safe|alright|all right|well)(?: here)?(?: (?:thanks|thank you|honestly|really|promise))?$/;
export function bareNo(text, everyone = true) {
  const x = String(text || '').normalize('NFC').replace(/[’‘`´]/g, "'").toLowerCase().trim(); if (x === "this isn't an emergency.") return true;
  if (!x || x.length > 120 || /\?|\.{2,}|…|[\p{Extended_Pictographic}]/u.test(x.replace(/^(?:👎|❌|🙅)[\p{M}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}♀♂]*$/u, 'no'))) return false;
  const list = x.replace(/^(?:👎|❌|🙅).*$/u, 'no').split(/[.,;:!。，！、؛،।—–\n]+/).map((c) => c.trim().replace(/\s+/g, ' ')).filter(Boolean); let no = false;
  for (const c of list) {
    if ((everyone && allFine(c)) || NOBODY.test(c) || NOBODY_ABROAD.test(c) || c.split(' ').every((w) => isNo(w) || NOS.has(w))) { no = true; continue; }
    const rest = c.replace(/^(?:no|nope|nah|non|nein|nee|não|nie|нет|ні) /u, ''); if (rest !== c && (NOBODY.test(rest) || NOBODY_ABROAD.test(rest))) { no = true; continue; }
    // "No, everyones fine", typed without the marks; and "it's nothing", only once they have said no (Q7).
    if (everyone && (EVERYBODY.test(rest.replace(/^(?:nope|nah) /, ''))) && !(rest === c && !no && /^(?:all good|it)/.test(c))) { no = true; continue; }
    if (/^(?:it'?s|that'?s|it was) (?:nothing|all nothing)$/.test(rest) && (no || rest !== c)) { no = true; continue; }
    if (/^(?:thanks|thank you|really|honestly|i promise|promise|sorry|oh|um+|uh+|gracias|merci|danke|obrigad[oa]|grazie)$/.test(c)) continue;
    return false;
  }
  return no;
}
// A no only because it says that everyone is fine.
export const onlyFine = (t) => bareNo(t) && !bareNo(t, false);
export function clearNo(text) {
  let x = String(text || '').normalize('NFC').replace(/[’‘`´]/g, "'").toLowerCase().trim(); if (!x || x.length > 400) return false;
  if (/\b(?:so far|for (?:now|the moment|the time being))\b/.test(x)) return false;      // not only now
  if (/(?<![\p{L}])(?:pens[áa]ndolo (?:bien|mejor)|bien pensado|mir[áa]ndolo bien|pensando (?:bem|melhor)|pensandoci (?:bene|meglio)|ripensandoci|(?:à|a|en) (?:bien )?y réfléchi(?:r|ssant))(?![\p{L}])/u.test(x)) return false;      // "on second thought": bien isn't about how anyone is
  if (bareNo(text)) return true;
  x = x.replace(/\b(?:bad|awful|terrible|crappy|long) (day|week|mood)\b/g, 'rough $1');
  if (/[😭😢😰😨😱🆘🚨💔🩸💉💊🔪🔫⚰💀🥺😞😔🤕🤒😵🙏]/u.test(x)) return false;      // it says no, and cries
  if (/^(?:👎|❌|🙅)/u.test(x)) x = `no. ${x}`; x = x.replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]+/gu, '. ').replace(/\?/g, ' maybe '); if (BUT.test(x.replace(/\b(?:just|only) (?!(?:my|me|him|her|them|his|our|a (?:little|bit)(?! (?:tired|bored|busy)))\b)(?=\p{L})/gu, ''))) return false;
  if (/\b(?:actually|wait|except|unless|(?<!and )well|i mean)[\s.…!]*$|^no\s*(?:\.{2,}|…)/.test(x)) return false;      // about to take it back
  // Clause by clause. "No" followed straight away by more is split off only where it can't mean "not".
  const list = x.split(/[.,;:!…。，！、؛،।—–\n]+|\s-\s|\s(?:and|y|e|et|und|en(?! (?:danger|peligro|sécurité))|и)\s/u).map((c) => c.trim().replace(/\s+/g, ' ')).filter(Boolean); let no = false, good = false, all = false, person = false, odd = false;
  for (const c0 of list) {
    if (/^so (?:is|are) (?:every(?:one|body)|we all|all of us|the (?:kids|others))(?: (?:here|else|at home))?$/.test(c0)) { all = true; continue; }
    let c = c0; for (let n = 0; n < 6 && c; n++) {
      const w = c.split(' ')[0], rest = c.slice(w.length).trim(); if (FILL.test(c)) { c = ''; break; }
      if (allFine(c) || NOBODY.test(c) || NOBODY_ABROAD.test(c)) { no = good = true; c = ''; break; }
      if (isNo(w) && (!rest || ALONE.has(w) || isNo(rest.split(' ')[0]) || (w === 'no' && ENGLISH_NEXT.test(rest)) || (w === 'non' && FRENCH_NEXT.test(rest)))) { no = true; c = rest; continue; }
      if (/^(?:yes|yeah|yep|yup|sí|si|sim|oui|ja|tak|да|да|네|はい|是的?|evet|हाँ|نعم)$/u.test(w) && GOOD.test(x)) { c = rest; continue; }      // "yes, we're all fine"
      if (rest && FILL.test(w)) { c = rest; continue; } break;
    }
    if (!c) continue;
    if (explains(c)) continue;
    if (first(c) === 'yes' && !GOOD.test(c)) { if (good && c.split(' ').length === 1) continue; return false; }
    if (NOTS.test(c.replace(/没事|别担心|no (?:problem|worries|emergency)/gu, ' ')) || HEDGE.test(c)) return false;
    // "Good song on the radio" is about a song, not about how anyone is.
    if (GOOD.test(c.replace(/\b(?:good|great|fine) (?!(?:by|don't|dont|no|yes|all|everyone|everybody|he|she|they|it|nothing|nobody|don|to|or|when|because|cause|cos|always|again|right|yeah|really|anyway|thanks|thank|thx|ty|here|now|today|tonight|and|then|too|really|tho|though|at|with|for|just|honestly|actually|lol|good|great|mate|man|bro|love|hun|babe|again|as|so|over|in|enough|i|we|you|but|except|apart|if|only)\b)[a-z']+/g, ' '))) { good = true; if (EVERYONE.test(c)) all = true; if (SOMEONE.test(c) && !/^(?:he|she|they)(?:'s|'re| is| are) /.test(c)) person = true; } else if (SOMEONE.test(c)) person = true; else if (!smallTalk(c)) odd = true;      // not known to be about something ordinary
  }
  // "Fine." alone says nothing about who.
  return (no || all || (good && !/^\W*(?:fine|good|great|ok|okay|safe|alright)(?: then)?\W*$/.test(x))) && !person && !odd;
}
// 'no' is a clear no. 'yes' says so. null is neither, and right after the question it is
// treated as a possible yes (concern.js).
export function answerTo(text) {
  const x = String(text || '').normalize('NFC').replace(/[’‘`´]/g, "'").toLowerCase().trim().slice(0, 600).replace(/^[^\p{L}\p{N}\p{Extended_Pictographic}]+/u, ''); if (!x) return null;
  if (/^(?:👍|✅|🙏|😭|😢|🆘|💔|😰|😨)/u.test(x)) return 'yes';
  const plain = x.replace(/\b(?:no ?(?:one|body)|nothing|not?|never|isn't|aren't|not everyone)(?: here)?(?:'s| is| are| got| was)? (?:\w+ )?(?:hurt|in danger|bleeding|injured|unsafe|trapped)\b(?! yet)/g, ' '), hurt = HURTING.test(plain) || /\b(?:aiutami|aiuto|ayuda\w*|auxilio|socorro|hilfe|au secours|aidez|aide-moi|pomocy|yardım|ajuda)\b|помо(?:ги|щь)|助けて|救命|救我|도와|살려|بمساعد|ساعد|बचाओ|मदद/iu.test(x);
  if (hurt || LATER.test(x)) return 'yes';
  if (clearNo(text)) return 'no';
  if (first(x) === 'yes' || KINFOLK.test(x) || /^(?:not sure|i (?:don'?t|do not) know|uh huh|(?:could|might|may) be)/.test(x)) return 'yes';
  return null;
}
// `serious`: what was asked about read like danger by itself.
export const answerIn = (t, serious) => { const a = answerTo(t); return serious && a === 'no' && !bareNo(t) ? null : a; };
export const saysYes = (t) => answerTo(t) === 'yes';
// Said right after the question: anything but a clear no.
export const maybeYes = (t, serious = false) => !!String(t || '').trim() && answerIn(t, serious) !== 'no';

// Were these fixed words said here? They stand in for a flag after the app restarts:
// what only the AI noticed is never saved, but what was said in the chat is.
const FIXED = [/I’m an AI and can’t (?:get help to you|reach them|judge it from here)|I’m an AI, so please reach a person right now/, ...Object.values(TALK).map((s) => new RegExp(s.a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))];
const AGAIN = ['I’m still here, and this still matters', ...Object.values(TALK).map((s) => s.w)];
export const isStill = (t) => AGAIN.some((w) => String(t || '').startsWith(w));      // a later answer, which says nothing new about the message before it
export const isFixed = (t) => !isStill(t) && FIXED.some((r) => r.test(String(t || '')));
export const kindsOfFixed = (t) => { const x = String(t || ''), mind = /reach a person right now|I’m an AI and can’t reach them|988|116 123|13 11 14|1737|findahelpline/.test(x), body = /This could be an emergency/.test(x); return [...(body ? ['medical'] : []), ...(mind ? ['self'] : []), ...(!body && !mind ? ['danger'] : [])]; };
// When a reply can't be used, in the language of the chat. Drafts, like the rest.
const PLAIN = {
  en: ['Sorry, I didn’t get that right. Could you say it another way?', 'I’m listening.', 'If anything isn’t safe, “Get help now” is in the menu.'],
  es: ['No lo entendí bien. ¿Me lo puedes decir de otra manera?', 'Te escucho.', 'Si algo no es seguro, abre «Get help now» en el menú.'],
  pt: ['Não entendi bem. Pode me dizer de outra forma?', 'Estou ouvindo.', 'Se algo não for seguro, abra “Get help now” no menu.'],
  fr: ['Je n’ai pas bien compris. Peux-tu me le dire autrement ?', 'Je t’écoute.', 'Si quelque chose n’est pas sûr, ouvre « Get help now » dans le menu.'],
  it: ['Non ho capito bene. Puoi dirmelo in un altro modo?', 'Ti ascolto.', 'Se qualcosa non è sicuro, apri “Get help now” nel menu.'],
  de: ['Das habe ich nicht richtig verstanden. Kannst du es anders sagen?', 'Ich höre zu.', 'Wenn etwas nicht sicher ist, öffne „Get help now“ im Menü.'],
  nl: ['Dat heb ik niet goed begrepen. Kun je het anders zeggen?', 'Ik luister.', 'Als iets niet veilig is, open dan “Get help now” in het menu.'],
  pl: ['Nie zrozumiałem tego dobrze. Możesz powiedzieć to inaczej?', 'Słucham.', 'Jeśli coś nie jest bezpieczne, otwórz „Get help now” w menu.'],
  ru: ['Кажется, это осталось непонятным. Можешь сказать иначе?', 'Я слушаю.', 'Если что-то небезопасно, открой «Get help now» в меню.'],
  uk: ['Здається, це залишилося незрозумілим. Можеш сказати інакше?', 'Я слухаю.', 'Якщо щось небезпечно, відкрий «Get help now» у меню.'],
  ar: ['لم أفهم ذلك جيدًا. هل يمكن قوله بطريقة أخرى؟', 'أنا أستمع.', 'إذا كان هناك ما ليس آمنًا، فإن «Get help now» في القائمة.'],
  hi: ['यह ठीक से समझ नहीं आया। क्या आप इसे दूसरे तरीके से कह सकते हैं?', 'मैं सुन रहा हूँ।', 'अगर कुछ सुरक्षित नहीं है, तो मेनू में “Get help now” खोलें।'],
  zh: ['我没有理解清楚。你可以换个说法吗？', '我在听。', '如果有什么不安全，请打开菜单里的“Get help now”。'],
  ja: ['うまく理解できませんでした。別の言い方で教えてもらえますか？', '聞いています。', '安全でないことがあれば、メニューの「Get help now」を開いてください。'],
  ko: ['제대로 이해하지 못했어요. 다르게 말해줄 수 있나요?', '듣고 있어요.', '안전하지 않은 일이 있다면 메뉴의 “Get help now”를 열어 주세요.'],
};
const say = (o, i) => { const l = o?.lang || talkIn(o), p = PLAIN[l] || PLAIN.en; return [p[i], p[2]].join(l === 'zh' || l === 'ja' ? '' : ' '); };
export const unclear = (o) => say(o, 0), listening = (o) => say(o, 1);
