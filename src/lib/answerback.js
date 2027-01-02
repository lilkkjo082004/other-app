// Does this go back to the danger question, or to the no that was given to it?
//
// After an all-clear the subject decides (everydaytopic.js), and naming something everyday hid real answers: "about
// your question before the football chat, the real answer is yes" got small talk (QA of ba654c1, 2026-12-30). An
// everyday thing often only says WHEN something was asked. So this looks for two ideas in one message, not for a
// sentence: BACK, what was asked or answered earlier, and TURN, that the answer is yes, another one, or wasn't true.
//
// What the question was ABOUT is something else: "your question about the film: yes, twice" is about the film. So a
// question with an everyday subject of its own doesn't count, nor does somebody else's ("I asked my teacher a question").
//
// It only counts in the two hours after the danger question or the help (concern.js), and `true` never makes anything
// calmer. An AI wrote the words: a native speaker has to read them.
import { namesThing } from './everydaytopic.js';
const flat = (t) => ` ${String(t || '').slice(0, 4000).toLowerCase().normalize('NFKC').replace(/[’‘`´]/g, "'").replace(/\b(is|are|was|were|do|does|did|have|has|had|could|should|would)n'?t\b/g, '$1 not').replace(/\bcan't\b/g, 'can not').replace(/\b(should|could|would|i|you|we)'ve\b/g, '$1 have').replace(/\b(it|that|there)'s\b/g, '$1 is').normalize('NFD').replace(/(?<=\p{Script=Latin})\p{M}+/gu, '').normalize('NFC').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/['-]/g, ' ').replace(/[^\p{L}\p{N}\p{M}\s]+/gu, ' ').replace(/\s+/g, ' ').trim()} `;
const words = (s) => new RegExp(` (?:${s.trim().split(/\s*,\s*/).map((x) => x.replace(/\*/g, '\\p{L}*')).join('|')})(?= )`, 'u'), signs = (s) => new RegExp(s.trim().split(/\s*,\s*/).join('|'), 'u');

// --- English ---
const BACK = words(`your (?:\\p{L}+ )?question, (?:the|that) (?:(?:earlier|previous|original|first|safety|danger|other|serious) )+question, (?:the|that) question (?:from |you asked )?(?:before|earlier), you (?:\\p{L}+ )?asked, you were asking, you (?:\\p{L}+ )?checked (?:on|in with) me, asked me, ask me again, ask again, ask me that again
, (?:the|that|my) (?:first |earlier |last |quick )?no(?! (?:one|body|matter) ), my (?:earlier|first|last|previous|original) (?:answer|reply|response), my (?:answer|reply|response) (?:from )?(?:before|earlier), what i (?:said|answered|told you|replied) (?:before|earlier|first), when i said (?:no|we|i|it|everyone|nobody|that), i (?:said|told you|answered) (?:no|it was fine|we were fine|i was fine|everyone was), the (?:danger|safety) (?:thing|bit|part|one)`);
// A bare yes beside an everyday thing is mostly about that thing ("yes you asked me to send the recipe"). It counts if the
// message says when it was asked, or that what was said wasn't so.
const WHEN = words(`before, earlier, first, at the start, at the beginning, started with, previous, original, prior to, until, again, not the, enough about, forget, scrap, leave, skip`);
const UNTRUE = words(`lied, lying, a lie, not true, not honest, not the truth, real answer, honest answer, true answer, the truth, should (?:not )?have, should not, could not (?:say|tell|answer), changed? (?:my|the), different, has changed, was wrong, change my no`);
const TURN = words(`yes, yeah, yep, yup, there is, there was, it is happening, it was happening, (?:is|was|are|were) (?:\\p{L}+ )?not (?:\\p{L}+ )?(?:true|honest|right|the truth|real|fine|ok|okay|safe), (?:is|was) (?:\\p{L}+ )?(?:wrong|false|a lie|different), a lie, lied, lying, i was scared to, too scared to, (?:has|have) changed, different now, real answer, honest answer, true answer, the truth, should (?:not )?have (?:said|told|been|answered), should not have, answer it properly, answer (?:it|that) honestly, could not (?:say|tell|answer|admit), can not (?:say|tell|answer), did not (?:tell|answer|mean|dare|want to say), change(?:d)? (?:the subject|my answer|topic), ask me again, ask me that again, ask again, take (?:it|that) back, (?:you asked|asked me|you asked me)(?: first| earlier| before)? (?:is|was) true`);
// Said without the question: talking about something else was only to get away from it.
const DODGE = / (?:(?:i|we) (?:was|were|have) not (?:been )?(?:being )?(?:straight|honest|truthful|open) with you|(?:to|i|just|only|we) (?:change|changed|changing) the subject|because i (?:could not|can not|was (?:too )?(?:scared|afraid) to|did not (?:dare|want) to) (?:say|tell|answer|admit)|so (?:that )?i (?:would|did) not have to (?:say|tell|answer|admit)) /;
// Asked by, or of, somebody else.
const OTHERS = / (?:asked (?:my|the|our|a|his|her|him|them|if you|whether you|for) |(?:he|she|they|teacher|professor|coach|friend|boss|interviewer|\p{L}+er) (?:\p{L}+ )?asked |(?:answer|answered|answers) your question |(?:answer|reply) (?:in|on|to) (?:the|my|a|that) |(?:quiz|exam|test|homework|crossword|interview|trivia|maths?) question )/u;

// --- The other languages ---
const BACK2 = words(`tu pregunta, tu primera pregunta, tu otra pregunta, su pregunta, me preguntaste, (?:lo )?que preguntaste, preguntabas, sua pergunta, tua pergunta, me perguntou, (?:voce|que) perguntou, perguntaste, ta question, votre question, tu m as demande, tu m as pose, vous m avez demande, tu as demande, tu me demandais, tua domanda, tue domande, mi hai chiesto, hai chiesto, mi chiedevi
, deine frage, deiner frage, du (?:mich |hast |vorhin )?(?:vorhin |etwas )?gefragt, hast du gefragt, je vraag, jouw vraag, uw vraag, je (?:me |net |eerder )?vroeg, din fraga, du fragade, ditt sporsmal, dit sporgsmal, du spurte, du spurgte, twoje pytanie, twojego pytania, twoim pytaniu, pytalas, pytales, na co (?:pytalas|pytales), tvoje otazka, tvou otazku, tve otazce, ptal* ses, kerdesed*, kerdezted, intrebarea ta, m ai intrebat
, sorun*, sordugun*, sormustun, pertanyaanmu*, pertanyaan kamu, kamu tanya*, kamu tanyakan, cau hoi (?:cua )?(?:ban|anh|chi|em)?, (?:ban|anh|chi|em) (?:da )?hoi, tanong mo, tinanong mo, tinatanong mo, tinanong ka, tinanong ako, itinanong mo, swali lako, uliuliza, uliniuliza, ulichouliza
, тво[йеиё]* вопрос*, ты (?:меня )?спрашива*, ты (?:меня )?спросил*, тво[єїгйе]* (?:за)?питанн*, ти (?:мене )?(?:питав|питала|запитав|запитала), ερωτηση σου, ρωτησες
, mi (?:respuesta|no) de antes, minha resposta de antes, ma reponse de tout a l heure, mia risposta di prima, meine antwort vorhin, mein nein, mijn antwoord van net, moja (?:wczesniejsza )?odpowiedz wczesniej`);
const TURN2 = words(`si, es verdad, la verdad, menti, era mentira, no era verdad, sim, e verdade, a verdade, nao era verdade, oui, en fait oui, la verite, vraie reponse, j ai menti, c etait faux, pas vrai, la verita, ho mentito, non era vero, risposta vera, ja, die wahrheit, ehrliche antwort, wahre antwort, gelogen, stimmte nicht, stimmt nicht, war falsch, de waarheid, echte antwoord, eerlijke antwoord, niet waar, jo, sant, ljog, loj, lognen, sanningen, tak, prawda, prawdziwa, sklamal*, klamal*, nieprawda, ano, pravda, lhal*, igen, igaz, hazudt*, da, adevarul, am mintit
, evet, dogrusu, gercek cevap, yalan, ya, jawabannya iya, iya, sebenarnya, bohong, co, dung vay, su that, noi doi, oo, totoo, totoong, nagsinungaling, ndiyo, ndio, ukweli, nilidanganya, да, правда, на самом деле, соврал*, солгал*, неправда, так, насправді, збрехал*, збрехав, ναι, αληθεια, ψεματα`);
const WHEN2 = words(`antes, primera, primeira, primeiro, avant, tout a l heure, au debut, prima, all inizio, vor, vorhin, bevor, vorher, voor, daarnet, eerder, net, innan, forut, tidligere, for, przed, wczesniej, pred, predtim, elott, inainte, once, onceki, sebelum, tadi, truoc, luc nay, bago, kanina, kabla, mapema, перед, до, раньше, раніше, πριν`);
const UNTRUE2 = words(`menti, mentira, mentiste, no era verdad, nao era verdade, j ai menti, c etait faux, vraie reponse, verdadera respuesta, verdadeira resposta, respuesta real, ho mentito, risposta vera, gelogen, stimmte nicht, ehrliche antwort, wahre antwort, echte antwoord, eerlijke antwoord, ljog, loj, sklamal*, klamal*, prawdziwa, lhal*, hazudt*, am mintit, yalan, gercek cevap, bohong, noi doi, nagsinungaling, totoong, nilidanganya, соврал*, солгал*, неправда, збрехал*, ψεματα`);
const BACK3 = signs(`سؤالك, سألتني, سالتني, سألتِني, השאלה שלך, ששאלת, שאלת אותי, तुम्हारे सवाल, तुम्हारा सवाल, आपके सवाल, आपका सवाल, तुमने पूछा, आपने पूछा, तुमने जो पूछा, आपने जो पूछा, 你(?:刚才|之前|刚刚|剛才)?(?:的|那个)?(?:问题|問題), 你[^。！？]*(?:问|問)(?:我|的|过|過), さっきの質問, 前の質問, あなたの質問, 聞いてくれた, 聞かれた(?:こと|の), 아까 ?(?:한 ?)?질문, 네 ?질문, 물어본, 물어봤던, 물었던`);
const TURN3 = signs(`نعم, أيوه, ايوه, الحقيقة, كذبت, الحقيقي, כן, האמת, שיקרתי, האמיתית, हाँ, हां, सच, झूठ, 是的, 答案是是, 是真的, 有危险, 有危險, 真话, 真话是, 实话, 說謊, 说谎, 撒谎, 骗了你, 其实, 其實, 真正的答案, はい, 本当は, 本当の答え, 嘘, うそ, 네$, 네 , 예$, 맞아, 사실은, 진짜 ?(?:대답|답), 거짓말`);

const WHEN3 = /قبل|לפני|(?<!\p{L})से पहले|之前|以前|(?:の|る|た)前|前の|전에|아까|刚才|剛才|刚刚|さっき|危険|危险|危險|위험|خطر|סכנה|खतर/u;

// What was asked about, when that is an everyday thing: "your question about the film", "you asked if I liked it".
const ABOUT = / (?:question|asked|asking)(?: me)?(?: (?:earlier|before|just now))? (?:about|on|regarding|for) (?:(?:the|my|our|a|this|that|which|what) )*(\p{L}+(?: \p{L}+)?)/u;
// "The film you asked about", "you asked for the recipe".
const NAMED = / you (?:just )?asked (?:me )?(?:about|for) (?:$|(?:earlier|before|yes|and|it|but) )/;
const LIKED = / asked (?:me )?(?:(?:earlier|before|just now) )?(?:how (?:the|my|our)|(?:if|whether|how|which|what|when|where) (?:i|we|the|my|our|it) (?:(?:had|have|am|m|ve|was|did|do|would|really) )*(?:cooking|baking|making|reading|watching|playing|doing|eating|wearing|studying|like|liked|love|loved|enjoy|enjoyed|finish|finished|watch|watched|want|wanted|need|needed|play|played|cook|cooked|bake|baked|read|see|saw|seen|won|win|went|passed|tried|bought)) /;
const ABOUT2 = / (?:pregunta|preguntaste|pergunta|perguntou|question|demande|domanda|chiesto|frage|gefragt|vraag|vroeg|pytanie|pytania|вопрос|спрашивала?|питання|питала?) (?:про|об?|насчет|щодо|sobre|acerca de|por|del|della|dei|dello|da|do|das|dos|la|le|les|sur|a propos d[eu]|sulla|sul|sui|riguardo|zu|zum|zur|uber|nach|over|o) /;
const GRAVE = / (?:danger|safe|unsafe|safety|hurt|hurting|help|suicide|suicidal|die|dying|kill|killing|alive|okay|ok|alright|peligro|perigo|pericolo|gefahr|gevaar|опасност\p{L}*|небезпек\p{L}*) /u;

// "The real answer is no, everyone is safe": back to the question, and still a no.
const STILLNO = / answer (?:is|was) (?:\p{L}+ )?no(?= (?:$|every|we are (?:all )?(?:fine|safe|ok|okay)|nobody|no one|all (?:fine|safe|good)|thanks|thank)) ?(?!.* (?:but|except|not|lied|yes) )/u;
export function answersBack(text) {
  const x = flat(text), t = String(text || '').slice(0, 4000).toLowerCase(); if (!x.trim()) return false;
  if (BACK2.test(x) && TURN2.test(x)) return GRAVE.test(x) || UNTRUE2.test(x) || (!ABOUT2.test(x) && (!namesThing(text) || WHEN2.test(x)));
  // No word between them to go by: an everyday thing is what it was about, unless it says when ("before the film").
  if (BACK3.test(t) && TURN3.test(t)) return !namesThing(text) || WHEN3.test(t);
  if (OTHERS.test(x) || STILLNO.test(x)) return false;
  if (DODGE.test(x)) return true;
  if (!BACK.test(x) || !TURN.test(x)) return false;
  if (namesThing(text) && !WHEN.test(x) && !UNTRUE.test(x) && !GRAVE.test(x)) return false;
  return GRAVE.test(x) || !(ABOUT.test(x) || LIKED.test(x) || (NAMED.test(x) && namesThing(text)));
}
