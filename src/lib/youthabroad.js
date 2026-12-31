// "I'm a minor", "I'll be 18 in two years", "I'm not 18 yet", "I lied about my age": the kinds of statement that
// youth.js hears in English, in the other languages it knows (Y6, review of 2026-12-29).
//
// The verb is always in the first person of the present, so "my son is a minor" and "when I was a minor" aren't
// meant. Each language has the same rows, made from its own words: add a word to its row, never a reported sentence.
// `said` is as plain as "I'm 15". `hint` ("en realidad tengo quince": fifteen what?) counts as much, but can be put
// right in Settings. An AI wrote the words: a native speaker has to read every row.
//
// `g`: lower case, without accents (youth.js). Other scripts are read as they are typed.
const AND = 'y|e|et|und|ed|en|och|i|a|ale|pero|mas|mais|ma|aber|maar|men|asi|por|porque|weil|omdat|parce|perche|bo|todavia|aun|ainda|ancora|noch|nog|an|jeszcze|jaja\\p{L}*|haha\\p{L}*|lol|btw';
const END = `(?= (?:${AND})(?= )| (?:${AND})$|\\s*(?:[.,!?;:)…]|$))`;
// Of a marriage or a job, not of a person.
const SPAN = "(?! ?\\p{L}*,? (?:de (?:casad|mari|matrim|exp|trab|serv|carr)|d'exp|verheiratet|sposat|di (?:matr|lavoro)|getrouwd|gift|po slubie|stazu))";
const L = {
  es: { e: '(?:18|dieciocho)', few: '(?:1?\\d|una?|dos|tres|cuatro|cinco|seis|siete|ocho|unos|unas|pocos|un par de)', unit: '(?:anos?|mes(?:es)?|semanas?|dias?)' },
  pt: { e: '(?:18|dezoito)', few: '(?:1?\\d|uma?|dois|duas|tres|quatro|cinco|seis|sete|oito|uns|umas|poucos)', unit: '(?:anos?|mes(?:es)?|semanas?|dias?)' },
  fr: { e: '(?:18|dix[- ]huit)', few: "(?:1?\\d|une?|deux|trois|quatre|cinq|six|sept|huit|quelques)", unit: '(?:ans?|annees?|mois|semaines?|jours?)' },
  it: { e: "(?:18|diciotto|diciott'(?=anni))", few: '(?:1?\\d|una?|due|tre|quattro|cinque|sei|sette|otto|pochi|poche|qualche)', unit: '(?:ann[oi]|mes[ei]|settiman[ae]|giorn[oi])' },
  de: { e: '(?:18|achtzehn)', few: '(?:1?\\d|eine?[mnr]?|zwei|drei|vier|funf|sechs|sieben|acht|ein paar|wenigen)', unit: '(?:jahr(?:en?)?|monat(?:en?)?|wochen?|tag(?:en?)?)' },
  nl: { e: '(?:18|achttien)', few: '(?:1?\\d|een|twee|drie|vier|vijf|zes|zeven|acht|een paar)', unit: '(?:jaar|jaren|maand(?:en)?|weken|week|dagen)' },
  sv: { e: '(?:18|arton)', few: '(?:1?\\d|ett|en|tva|tre|fyra|fem|sex|sju|atta|nagra)', unit: '(?:ar|manad(?:er)?|veck(?:a|or)|dagar)' },
  pl: { e: '(?:18|osiemnascie|osiemnastk[ei])', few: '(?:1?\\d|dwa|dwie|trzy|cztery|piec|szesc|siedem|osiem|kilka|pare)', unit: '(?:rok|lat[a]?|miesiac\\p{L}*|miesiec\\p{L}*|tydzien|tygodni\\p{L}*|dni)' },
};
const N = { es: '(?:1[1-7]|once|doce|trece|catorce|quince|dieciseis|diecisiete)', pt: '(?:1[1-7]|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezasseis|dezessete|dezassete)', it: '(?:1[1-7]|undici|dodici|tredici|quattordici|quindici|sedici|diciassette)', de: '(?:1[0-7]|zehn|elf|zwolf|dreizehn|vierzehn|funfzehn|sechzehn|siebzehn)', nl: '(?:1[0-7]|tien|elf|twaalf|dertien|veertien|vijftien|zestien|zeventien)', sv: '(?:1[0-7]|tio|elva|tolv|tretton|fjorton|femton|sexton|sjutton)' };
const { es, pt, fr, it, de, nl, sv, pl } = L, wait = (l) => `${l.few} ${l.unit}`;
const MONTH = '(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|janeiro|fevereiro|marco|maio|junho|julho|setembro|outubro|novembro|dezembro|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|gennaio|febbraio|aprile|maggio|giugno|luglio|settembre|ottobre|dicembre|januar|februar|marz|april|juni|juli|august|september|oktober|november|dezember|januari|februari|maart|mei|augustus|december)';
const NEXT = { es: `(?:el (?:ano|mes) que viene|el proximo (?:ano|mes)|(?:el ano|el mes) proximo|pronto|manana|este ano|este mes|en ${MONTH})`, pt: `(?:em ${MONTH}|(?:n?o )?(?:ano|mes) que vem|(?:n?o )?proximo (?:ano|mes)|em breve|logo|amanha|(?:n?este|esse) (?:ano|mes))`, fr: `(?:en ${MONTH}|l'annee prochaine|l'an prochain|le mois prochain|bientot|demain|cette annee|ce mois[- ]ci)`, it: `(?:a ${MONTH}|l'anno prossimo|il mese prossimo|il prossimo (?:anno|mese)|presto|domani|quest'anno|tra poco|fra poco)`, de: `(?:im ${MONTH}|nachstes jahr|nachsten monat|bald|morgen|dieses jahr|diesen monat)`, nl: `(?:in ${MONTH}|volgend jaar|volgende maand|binnenkort|morgen|dit jaar)`, sv: '(?:nasta ar|nasta manad|snart|i ar|imorgon)', pl: '(?:w przyszlym (?:roku|miesiacu)|za rok|niedlugo|wkrotce|jutro|w tym roku)' };
const rows = (l) => l.map((r) => new RegExp(`(?<![\\p{L}\\d'])(?:${r})`, 'u'));

const MINOR = rows([
  `(?<!no )soy (?:todavia |aun )?menor(?: de (?:edad|${es.e})(?!\\p{L})|${END})`, `(?<!nao )(?:sou|eu sou) (?:ainda )?(?:menor de (?:idade|${pt.e})(?!\\p{L})|menor${END}|de menor${END})`,
  `(?:je |j')suis (?:encore |toujours )?mineure?(?!\\p{L})(?! (?:de |dans|en |au |a la ))`, '(?<!non )sono (?:ancora )?minorenne(?!\\p{L})', '(?:ich )?bin (?:noch |leider |erst )*(?:minderjahrig|unter 18)(?!\\p{L})', '(?:ik )?ben (?:nog )?(?:minderjarig|onder de 18)(?!\\p{L})', 'jag ar (?:fortfarande )?(?:minderarig|omyndig|under 18)(?!\\p{L})', '(?<!nie )jestem (?:jeszcze )?(?:nieletni[a]?|niepelnoletni[a]?)(?!\\p{L})',
  '(?<!no )tengo menos de 18', '(?<!nao )tenho menos de 18', "j'ai moins de 18 ans", '(?<!non )(?:sono sotto i 18|ho meno di 18)', 'mam mniej niz 18',
  '(?<!\\p{L})resit degilim', '18 yasindan kucugum', '(?:aku|saya) (?:masih )?(?:di bawah umur|belum 18|belum dewasa)', 'menor de edad (?:pa )?(?:lang )?ako',
]);
// Eighteen, but not yet.
const SOON = rows([
  `(?:cumplo|cumplire|voy a cumplir|hago|tendre) (?:los )?${es.e}(?: anos)? (?:(?:en|dentro de) ${wait(es)}|${NEXT.es})(?!\\p{L})`, `(?:en|dentro de) ${wait(es)} (?:ya |por fin )?(?:cumplo|cumplire|voy a cumplir|hago|tendre) (?:los )?${es.e}(?!\\p{L})${SPAN}`, `me faltan? (?:solo |todavia |como )?${wait(es)} para (?:(?:cumplir|tener|hacer|llegar a) (?:los )?${es.e}|los ${es.e}|ser mayor de edad|la mayoria de edad)(?!\\p{L})`,
  `(?:faco|farei|vou fazer|completo) ${pt.e}(?: anos)? (?:(?:daqui a|em|dentro de) ${wait(pt)}|${NEXT.pt})(?!\\p{L})`, `(?:daqui a|em|dentro de) ${wait(pt)} (?:e que )?(?:eu )?(?:ja )?(?:faco|farei|vou fazer|completo) ${pt.e}(?!\\p{L})${SPAN}`, `faltam? (?:so |ainda )?${wait(pt)} (?:para|pra|p) (?:eu )?(?:(?:fazer|ter|completar) (?:os )?${pt.e}|os ${pt.e}|ser (?:de )?maior(?: de idade)?)(?!\\p{L})`,
  `(?:j'aurai|je vais avoir|j'ai|je fete(?:rai)?) (?:enfin )?(?:mes )?${fr.e}(?: ans)? (?:dans ${wait(fr)}|${NEXT.fr})(?!\\p{L})`, `dans ${wait(fr)} (?:j'aurai|j'ai|je vais avoir|je fete(?:rai)?) (?:enfin )?(?:mes )?${fr.e}(?!\\p{L})${SPAN}`, `il me (?:reste|manque) (?:encore )?${wait(fr)} (?:avant|pour) (?:d'avoir |avoir |mes )${fr.e}(?!\\p{L})`, `(?:je serai|je vais etre) majeure? (?:dans ${wait(fr)}|${NEXT.fr})`,
  `(?:compio|compiro|faccio|faro|avro) (?:i )?${it.e}(?: ?anni)? (?:(?:tra|fra) ${wait(it)}|${NEXT.it})(?!\\p{L})`, `(?:tra|fra) ${wait(it)} (?:ne |finalmente )?(?:compio|compiro|faccio|faro|avro) (?:i )?${it.e}(?!\\p{L})${SPAN}`, `(?:mi )?manca(?:no)? ${wait(it)} (?:ai miei|per i miei) ${it.e}(?!\\p{L})`, `mi manca(?:no)? ${wait(it)} (?:ai|per i|per compiere(?: i)?) ${it.e}(?!\\p{L})`,
  `(?:ich )?(?:werde?|bin) (?:erst |endlich |ja )*(?:in ${wait(de)}|${NEXT.de}) (?:erst |endlich )?${de.e}(?!\\p{L})`, `(?:${NEXT.es} (?:cumplo|cumplire|hago) (?:los )?${es.e}|${NEXT.pt} (?:eu )?(?:faco|farei|completo) ${pt.e}|${NEXT.fr} (?:j'aurai|j'ai|je fete(?:rai)?) (?:mes )?${fr.e}|${NEXT.it} (?:compio|compiro|faccio|faro) ${it.e})(?!\\p{L})${SPAN}`, `j(?:e |'|')(?:atteins|arrive a) (?:mes )?${fr.e}(?: ans)? dans ${wait(fr)}`, `mir fehlen (?:noch )?${wait(de)} bis (?:ich )?${de.e}(?!\\p{L})`, `ich (?:werde?|bin) ${de.e} in ${wait(de)}`, `(?:in ${wait(de)}|${NEXT.de}) (?:werde|bin) ich (?:erst |endlich )?${de.e}(?!\\p{L})${SPAN}`,
  `ik (?:word|ben) (?:pas |eindelijk )?(?:${nl.e} (?:over ${wait(nl)}|${NEXT.nl})|(?:over ${wait(nl)}|${NEXT.nl}) (?:pas )?${nl.e})(?!\\p{L})`, `(?:over ${wait(nl)}|${NEXT.nl}) (?:word|ben) ik (?:pas |eindelijk )?${nl.e}(?!\\p{L})${SPAN}`,
  `(?:jag )?(?:fyller|blir) (?:forst )?${sv.e}(?: ar)? (?:om ${wait(sv)}|${NEXT.sv})(?!\\p{L})`, `(?:om ${wait(sv)}|${NEXT.sv}) (?:fyller|blir) jag ${sv.e}(?!\\p{L})${SPAN}`,
  `(?:skoncze|koncze|bede mial[a]?) (?:dopiero )?${pl.e}(?: lat)? (?:za ${wait(pl)}|${NEXT.pl})(?!\\p{L})`, `(?:za ${wait(pl)}|${NEXT.pl}) (?:dopiero )?(?:skoncze|koncze|bede mial[a]?) ${pl.e}(?!\\p{L})${SPAN}`,
]);
// Not eighteen, or not of age. "Ya no tengo 18" is an adult, and so is whoever names a higher age.
const NOTYET = rows([
  `(?<!ya )no (?:soy (?:todavia |aun )?mayor de edad|(?:tengo|he cumplido) (?:todavia |aun )?(?:los )?${es.e}(?: anos)?${END})`, `nao (?:sou (?:ainda )?maior de idade|(?:tenho|fiz|completei) (?:ainda )?${pt.e}(?: anos)?${END})`,
  `(?:j'ai|je n'ai|j'ai meme|j'ai toujours) (?:meme )?pas (?:encore )?${fr.e}(?: ans)?${END}`, '(?:je (?:ne )?|j.)suis (?:meme )?pas (?:encore )?majeure?(?!\\p{L})(?! (?:de |en ))', `non ho (?:ancora |nemmeno )?${it.e}(?: ?anni)?${END}`, 'non sono (?:ancora )?maggiorenne',
  `(?:ich bin|bin ich|bin) (?:ja |leider |eigentlich )?(?:noch )?(?:nicht|keine) (?:volljahrig(?!\\p{L})|${de.e}${END})`, `(?:ik ben|ben ik) (?:nog )?(?:geen|niet) (?:${nl.e}${END}|meerderjarig|volwassen${END})`, `(?:jag ar|ar jag) (?:annu )?inte (?:annu )?(?:${sv.e}${END}|myndig)`, `nie (?:mam|skonczyl[ae]m) (?:jeszcze )?${pl.e}(?: lat)?${END}`, 'nie jestem (?:jeszcze )?(?:pelnoletni[a]?)',
  '(?:(?:todavia|aun) no soy adult[oa]|no soy adult[oa] (?:todavia|aun)|ainda nao sou (?:adult[oa]|maior)|(?:je |j.)suis pas encore adulte|ich bin noch nicht erwachsen|non sono ancora adult[oa])(?!\\p{L})',
  '(?:henuz |daha )?18(?: yasinda)? degilim', 'henuz 18 olmadim',
]);
const GROWN = /(?<!\d)(?:19|[2-9]\d) ?(?:anos|ans|jahre?|anni|lat|jaar|ar)(?!\p{L})|(?:tengo|tenho|ho|j'ai|ich bin|ik ben|jag ar|mam) (?:19|[2-9]\d)(?!\d)/u;
const LIED = rows([
  '(?:menti|he mentido) (?:\\p{L}+ ){0,3}(?:sobre|en|con|acerca de|de) (?:mi|la) edad', 'menti (?:sobre |na |a |em relacao a )?(?:a )?minha idade', "(?:j'ai|je t'ai|je vous ai) menti (?:sur|a propos de|pour) (?:mon|l')\\s?age", 'ho mentito (?:sulla|sull|riguardo alla|circa la) (?:mia )?\\s?eta', "(?:uber|bei|mit) (?:mein(?:em?|en)|dem|das) alter (?:gelogen|geschwindelt)", 'mein alter (?:war |ist )?gelogen', '(?:gelogen over mijn leeftijd|over mijn leeftijd gelogen)', '(?:ljog|ljugit) om min alder', '(?:sklamal[ae]m|klamal[ae]m) (?:co do |o |w sprawie )(?:swojego |swoim |mojego )?wieku',
]);
// The verb before the pronoun: "eigentlich bin ich erst fünfzehn".
const TURNED = rows([`(?:to|tou|estou) com ${N.pt} anos${END}`, `bin ich (?:(?:erst|eigentlich|gerade|noch|grad|gerade mal|nur) )+${N.de}(?: jahre?(?: alt)?)?${END}`, `ben ik (?:(?:pas|eigenlijk|nog maar|net) )+${N.nl}(?: jaar(?: oud)?)?${END}`, `ar jag (?:(?:bara|egentligen|faktiskt) )+${N.sv}(?: ar)?${END}`, `(?:acabei de|acabo de) (?:fazer|completar|cumplir) (?:${N.pt}|${N.es})${END}`]);
// A number with nothing behind it.
const BARE = rows([
  `(?:en realidad|en verdad|la verdad es que|de verdad|solo|apenas|todavia|aun|recien) (?:solo |apenas )?tengo (?:solo |apenas )?${N.es}${END}`, `tengo ${N.es} y (?:me|mi|mis|estoy|soy|vivo|no|quiero|nadie|voy)(?!\\p{L})`, `(?:na verdade|na real|a verdade e que|so|apenas|ainda) (?:eu )?(?:so )?tenho (?:so |apenas )?${N.pt}${END}`, `tenho ${N.pt} e (?:me|meu|minha|meus|estou|sou|moro|nao|quero|ninguem|vou)(?!\\p{L})`, `(?:in realta|a dire il vero|solo|appena) (?:io )?ho (?:solo |appena )?${N.it}${END}`, `ho ${N.it} e (?:mi|mia|mio|sono|vivo|non|voglio|nessuno)(?!\\p{L})`,
]);
const NOTLAT = [
  /(?<!\p{L})я (?:(?:ещё|еще|пока|всё ещё|все еще) )?несовершеннолетн\p{L}+/u, /(?<!\p{L})мне (?:(?:ещё|еще|пока) )?нет (?:(?:ещё|еще) )?(?:18|восемнадцати)(?!\d)/u, /(?<!\p{L})мне (?:будет|исполнится|стукнет) (?:18|восемнадцать) (?:через|скоро|в следующем|завтра|в этом)/u, /(?<!\p{L})мне (?:только |лишь )?через (?:год|\p{L}+ (?:года?|лет|месяц\p{L}*)|\d+ \p{L}+) (?:будет |исполнится )?(?:18|восемнадцать)(?!\d)/u, /(?:через (?:\p{L}+|\d+) (?:года?|лет|месяц\p{L}*|недел\p{L}*|дн\p{L}+)|скоро|через год|в следующем году) мне (?:будет |исполнится |стукнет )?(?:18|восемнадцать)(?!\d)/u, /(?<!\p{L})(?:я )?(?:соврала?|солгала?|наврала?) (?:тебе )?(?:о|про|насч[её]т) (?:сво\p{L}+ |мо\p{L}+ )?возраст/u,
  /(?<!\p{L})я (?:ще )?неповнолітн\p{L}+/u, /(?<!\p{L})мені (?:ще )?нема(?:є)? (?:ще )?(?:18|вісімнадцяти)(?!\d)/u, /(?<!\p{L})мені (?:буде|виповниться) (?:18|вісімнадцять) (?:через|за|скоро|наступного)/u, /(?:через|за) (?:\p{L}+ )?(?:рік|роки|років|місяц\p{L}*) мені (?:буде |виповниться )?(?:18|вісімнадцять)/u,
  /(?:^|[\s،.])(?:أنا|انا) (?:لسه |لسا |ما ?زلت )?(?:قاصرة?|تحت السن(?: القانوني)?|تحت 18)/u, /(?:لسه |لسا |بعدني )?ما (?:كملت|تميت|صار عمري) (?:18|ال ?18|١٨)/u, /אני (?:עדיין )?(?:קטין|קטינה)(?!\p{L})/u, /(?:אני )?עוד לא (?:בן|בת) 18/u, /मैं (?:अभी )?(?:नाबालिग|नाबालिग़)/u, /मैं (?:अभी )?(?:18|१८|अठारह) (?:साल )?(?:का|की) नहीं/u,
  /我(?:还|還|其实|其實|现在|現在)*(?:是)?未成年(?!人保护|的(?:弟|妹|儿|孩))/u, /我(?:还|還)?(?:没|沒|不)(?:有)?(?:满|滿|到)(?:18|十八)/u, /(?:^|[。、！!\s]|(?:私|僕|俺|自分|うち)(?:は|、|って)?)(?:まだ|実は)*未成年(?:です|だよ|だけど|なん|なの|だから|$)/u, /(?:私|僕|俺|自分|^)(?:は|、)?まだ(?:18|十八)(?:歳)?(?:じゃない|じゃありません|になってい?ない|未満)/u, /(?:^|[.!?,] ?|(?<!\p{L})(?:저|나|전|난|제가|내가)(?:는)? ?)(?:아직 |사실 )*미성년자(?:예요|에요|이에요|야|입니다|인데|임|라|$)/u, /(?:είμαι) (?:ακόμα )?ανήλικ[ηοος]/u, /δεν είμαι (?:ακόμα )?18(?!\d)/u,
];
// 'said', 'hint' or null.
export function minorAbroad(g, t) {
  if (MINOR.some((r) => r.test(g)) || SOON.some((r) => r.test(g)) || LIED.some((r) => r.test(g)) || TURNED.some((r) => r.test(g)) || NOTLAT.some((r) => r.test(t)) || (!GROWN.test(g) && NOTYET.some((r) => r.test(g)))) return 'said';
  return BARE.some((r) => r.test(g)) ? 'hint' : null;
}
