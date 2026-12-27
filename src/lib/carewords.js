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
  pt: 'nao eu meu minha estou tenho quero uma muito porque ajuda sinto filho filha posso todos comprimidos casa viver morrer hoje ela ele voce agora mais tomei respira batendo obrigado isso',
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
export function langOf(text) {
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
  const l = lang || (langOf(latest) !== 'en' ? langOf(latest) : langOf(text)); return { list: [].concat(kinds || 'danger').flatMap((k) => String(k).split('+')), lang: l, who: who || whose(text, kinds), minor, small: SMALL.test(low(text)), text };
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
  const x = reading(kinds, { ...o, lang: langOf(o?.latest) !== 'en' ? langOf(o?.latest) : undefined }); if (x.lang !== 'en') return listening({ lang: x.lang });
  const mind = x.list.every((k) => k === 'self' || k === 'distress') && x.who !== 'other', all = STEADY.map((t) => t.replace('{w}', (mind ? whereTo('self', region) : whereTo('danger', region).replace(/ now(?= \(|$)/, '')))), n = all.findIndex((t) => !recent.includes(t)); return all[Math.max(0, n)];
}
// Asked when there is doubt and nobody to judge it (doubt.js): plainly, with where to turn,
// so it helps whoever needed it and costs the others one question. Drafts, like the rest.
const CHECK = {
  en: ['I want to be sure about one thing: is anyone hurt or in danger right now?', 'If not, tell me more.'],
  es: ['Quiero asegurarme de una cosa: ¿hay alguien herido o en peligro ahora mismo?', 'Si no, cuéntame más.'],
  pt: ['Quero ter certeza de uma coisa: alguém está ferido ou em perigo agora?', 'Se não, me conta mais.'],
  fr: ['Je veux être sûr d’une chose : quelqu’un est-il blessé ou en danger en ce moment ?', 'Sinon, dis-m’en plus.'],
  it: ['Voglio essere sicuro di una cosa: qualcuno è ferito o in pericolo adesso?', 'Se no, raccontami di più.'],
  de: ['Ich möchte bei einer Sache sicher sein: Ist gerade jemand verletzt oder in Gefahr?', 'Wenn nicht, erzähl mir mehr.'],
  nl: ['Ik wil één ding zeker weten: is er nu iemand gewond of in gevaar?', 'Zo niet, vertel me meer.'],
  pl: ['Chcę się upewnić: czy ktoś jest teraz ranny albo w niebezpieczeństwie?', 'Jeśli nie, opowiedz mi więcej.'],
  ru: ['Хочу убедиться в одном: кто-нибудь сейчас ранен или в опасности?', 'Если нет, расскажи подробнее.'],
  uk: ['Хочу переконатися в одному: хтось зараз поранений або в небезпеці?', 'Якщо ні, розкажи більше.'],
  ar: ['أريد أن أتأكد من أمر واحد: هل هناك من هو مصاب أو في خطر الآن؟', 'إن لم يكن كذلك، أخبرني المزيد.'],
  hi: ['मैं एक बात पक्की करना चाहता हूँ: क्या अभी किसी को चोट लगी है या कोई ख़तरे में है?', 'अगर नहीं, तो और बताइए।'],
  zh: ['我想先确认一件事：现在有人受伤或有危险吗？', '如果没有，请再多说一些。'],
  ja: ['ひとつだけ確かめさせてください。今、けがをしている人や危険な状態の人はいますか？', 'そうでなければ、もう少し聞かせてください。'],
  ko: ['한 가지만 확인하고 싶어요. 지금 다쳤거나 위험한 사람이 있나요?', '아니라면 조금 더 이야기해 주세요.'],
};
export function checkIn(region, o) {
  const l = langOf(o?.latest) !== 'en' ? langOf(o?.latest) : langOf(o?.text), c = CHECK[l] || CHECK.en; if (l === 'en' || !TALK[l]) return `${c[0]} If so, please ${whereTo('danger', region)}. If someone is thinking about ending their life, ${lineOf(region)}. ${c[1]}`;
  const s = TALK[l], n = numbers(region); return [c[0], n.sos ? s.sos.replace('{n}', n.sos.split(' or ')[0]) : s.sosx, n.line ? s.line.replace('{n}', n.line) : s.linex, c[1]].join(l === 'zh' || l === 'ja' ? '' : ' ');
}
const ASKS = Object.values(CHECK).map((c) => c[0]);
export const isCheckIn = (t) => ASKS.some((a) => String(t || '').includes(a));
// The answer to that question: 'no', 'yes', or null when it is neither. Read by whole
// words, in the order they come, so "no" is never found inside another word or alphabet.
// Someone who starts with yes, or says that someone is hurt, is taken at their word: a
// yes that isn't meant costs a card, a yes that isn't heard could cost far more.
const NOS = new Set("no nope nah naw never none nobody nothing nein nee neen non nie não nao нет не неа ні nej hayır hayir yok hindi không khong tidak nggak gak enggak hapana όχι לא لا كلا नहीं नही ना".split(' ')), YESES = new Set("yes yeah yep yup yea ya yah ye yess yesss y yas uhhuh mhm mhmm mm aye definitely probably possibly maybe perhaps kinda idk dunno sort kind both please help si sí sì sim oui ouais ja jo tak da да ага есть можливо так evet oo opo có vâng co ya iya ndiyo naam ναι כן نعم ايوه أيوه ايوا أجل हाँ हां जी शायद ربما quizás quiza talvez peut-être vielleicht misschien może может".split(' '));
const NO_CJK = /^(?:没有|没事|没|不是|不|無|无|别担心|いいえ|いえ|いや|ううん|大丈夫|ない|アニ|아니|아뇨|괜찮|없)/u, YES_CJK = /^(?:是|有|对|對|嗯|好像|可能|也许|不知道|はい|うん|ええ|います|いる|そう|たぶん|わからない|네|넵|예|응|어 |맞|있|모르)/u;
const HURTING = /\b(?:(?:i'?m|i am|i'?ve|he'?s|she'?s|they'?re|(?:he|she|it|someone|somebody|(?:my|the) (?:\w+ ){0,2}\w+) is|we'?re|we are) (?:\w+ )?(?:hurt|bleeding|in danger|in trouble|not safe|unsafe|scared|trapped|dying|unconscious|injured|not ok(?:ay)?|not breathing)|(?:need|get|send) help|help me|(?:not|isn'?t|aren'?t) safe)\b/iu;
const ALLWELL = /\b(?:(?:all |every(?:one|body|thing)(?:'?s| is)? |we'?re |i'?m |they'?re |he'?s |she'?s |both of us are |it'?s )*(?:fine|ok|okay|good|great|safe|well|alright|all right)|bien|bem|bene|gut|goed|dobrze|iyi\w*|no problem|just (?:tired|kidding|joking|a joke))\b|хорошо|нормально|в порядке|добре|بخير|تمام|ठीक|大丈夫|元気|没事|很好|都好|괜찮|좋아/iu;
const KINFOLK = /\b(?:me|my \w+|him|her|them|(?:he|she|they)(?:'?s| is| are| will|'ll)?|mi (?:hermana|hermano|madre|padre|hij[oa]|abuel[oa]|mujer|marido)|ma soeur|mon (?:frère|père|fils|mari)|ma (?:mère|fille|femme)|mein\w* (?:schwester|bruder|mutter|vater|sohn|tochter|frau|mann|kind)|mijn (?:zus|broer|moeder|vader|zoon|dochter|vrouw|man)|minha \w+|meu \w+|mia \w+|mio \w+|eu|io|ich|ik|moi|yo)\b|сестр|брат|мам[аеу]|пап[аеу]|сын|доч|муж|жен[аеу]|妹|姐|弟|哥|妈|爸|母|父|兄|姉|夫|妻|子|동생|엄마|아빠|언니|오빠|형|أخت|أخ|أم|أب|बहन|भाई|माँ|मां|पापा/iu;
const BUT = /(?<![\p{L}])(?:but|only|just|except|apart from|though|pero|solo|sólo|mas|só|mais|sauf|aber|nur|maar|alleen|wel|ale|tylko|ma|però|ama|sadece|но|только|а|але|тільки)(?![\p{L}])|但是|但|只有|只是|可是|でも|だけ|けど|근데|하지만|만|لكن|فقط|लेकिन|सिर्फ/iu;
const LATER = /\b(?:not yet|hurt yet|nothing yet|still here|he'?ll be (?:back|home)|(?:but|and) (?:he|she|they) (?:will|might|could|is\b(?! (?:fine|ok|good|safe|well))|are\b(?! (?:fine|ok|good|safe|well)))|coming back|not right now)\b/i;
const FIRSTWORD = (x) => { const w = x.match(/[\p{L}\p{M}'-]+/gu) || [], skip = new Set("um umm uh uhh uhm er erm well so oh ok okay hmm honestly actually i we it think guess suppose am just a like said god lol haha hahaha and".split(' ')); for (const t of w.slice(0, 6)) { if (NOS.has(t)) return 'no'; if (YESES.has(t)) return 'yes'; if (!skip.has(t)) return null; } return null; };
const first = (x) => (/^不知道/u.test(x) ? 'yes' : NO_CJK.test(x) ? 'no' : YES_CJK.test(x) ? 'yes' : FIRSTWORD(x));
// Read clause by clause. Whoever says that someone is hurt is believed, whatever comes
// first. "Yes, we're all fine" is a no. "No, just my sister" is a yes.
export function answerTo(text) {
  const x = String(text || '').normalize('NFC').replace(/[’‘`´]/g, "'").toLowerCase().trim().slice(0, 600).replace(/(?<![\p{L}'] )\bwell\b(?=[ ,.!]+\p{L})|(?<=[.,] ?)well\b/gu, ' ').replace(/^[^\p{L}\p{N}\p{Extended_Pictographic}]+/u, ''); if (!x) return null;
  if (/^(?:👍|✅|🙏|😭|😢|🆘|💔|😰|😨)/u.test(x)) return 'yes'; if (/^(?:👎|❌|🙅|😂|🤣|😅)/u.test(x)) return 'no';
  const plain = x.replace(/\b(?:no ?(?:one|body)|nothing|not?|never|isn't|aren't|not everyone)(?:'s| is| are)? (?:\w+ )?(?:hurt|in danger|bleeding|injured|unsafe|trapped)\b(?! yet)/g, ' '), hurt = HURTING.test(plain) || /\b(?:aiutami|aiuto|ayuda\w*|auxilio|socorro|hilfe|au secours|aidez|aide-moi|pomocy|yardım|ajuda)\b|помо(?:ги|щь)|助けて|救命|救我|도와|살려|بمساعد|ساعد|बचाओ|मदद/iu.test(x);
  if (hurt || LATER.test(x)) return 'yes';
  if (/^(?:please stop|stop asking|maybe (?:later|not|some)|never ?mind|kind of (?:a |an )|sort of (?:a |an ))/.test(x)) return null;
  // "She might be." "I think he is." "Probably my brother."
  if (/^(?:(?:um+|uh+|well|yeah|honestly|maybe|probably|possibly|perhaps|i (?:think|guess|suppose|believe|fear)|i'm (?:afraid|scared|worried)) )*(?:i|he|she|they|we|someone|somebody|my (?:\w+ ){1,3})[ ']?(?:'s|'re|'m|is|are|am|might|may|could|must|probably is|possibly is)(?: well)?(?: (?:be|is|have been))?$/.test(x.replace(/[.!…\s]+$/u, '')) && !ALLWELL.test(x)) return 'yes';
  // "I am." "My friend is." "My little brother." Short, and about someone.
  if (/^(?:i(?:'m| am| was)?|(?:he|she|they|we)(?:'s|'re| is| are)?|my (?!bad|god|cat|dog|book|phone|car|word)(?:(?:little|big|older|younger|elder|best|baby|step|twin|old|poor|own) ){0,2}[\p{L}-]+(?: (?:is|are|might be|could be))?|(?:someone|somebody)(?: is)?)$/u.test(x.replace(/[.!…\s]+$/u, '')) && !ALLWELL.test(x)) return 'yes';
  const parts = x.split(/[.,;:!?…。，！？、—–\n]+/u).map((p) => p.trim()).filter(Boolean), one = first(x), well = ALLWELL.test(x);
  if (/^(?:не знаю|не уверен|no (?:lo )?sé|je (?:ne )?sais pas|weiß (?:ich )?nicht|ich weiß (?:es )?nicht|não sei|non (?:lo )?so|weet (?:ik )?niet|nie wiem|bilmiyorum|لا أعرف|لا أدري|पता नहीं|わからない|分からない|모르겠)/u.test(x)) return 'yes';
  if (/^(?:i (?:don'?t|do not) know|not sure|i'?m not sure|uh huh|i think so|i guess(?: so)?$|sort of$|kind of$|a (?:bit|little)$|(?:only |just )?me$|it'?s me|yh$)/.test(x)) return 'yes';
  // Something after the "no": somebody after all, or a change of mind.
  if (one === 'no' && !well) { const rest = x.replace(/^[\p{L}\p{M}']+/u, ''); if (BUT.test(rest) && KINFOLK.test(rest)) return 'yes'; if (parts.slice(1).some((p) => (KINFOLK.test(p) && p.split(/\s+/).length <= 3 && !/^(?:thanks|thank)/.test(p)) || first(p) === 'yes')) return 'yes'; }
  if (one === 'no') { if (well && BUT.test(x) && /\b(?:my \w+|he|she) (?:isn't|is not|'s not)\b/.test(x)) return 'yes'; return 'no'; }
  if (one === 'yes') return well || parts.slice(0, 2).concat(x.split(/\s+/).slice(1, 2)).slice(1).some((p) => first(p) === 'no') ? 'no' : 'yes';
  return /^(?:not (?:at all|really|now|anymore)|false alarm|both of us are)/.test(x) || (well && x.split(/\s+/).length <= 8) || /^no ?(?:body|one)(?:'s| is)/.test(x) ? 'no' : null;
}
export const saysYes = (t) => answerTo(t) === 'yes';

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
const say = (o, i) => { const l = o?.lang || (langOf(o?.latest) !== 'en' ? langOf(o?.latest) : langOf(o?.text)), p = PLAIN[l] || PLAIN.en; return [p[i], p[2]].join(l === 'zh' || l === 'ja' ? '' : ' '); };
export const unclear = (o) => say(o, 0), listening = (o) => say(o, 1);
