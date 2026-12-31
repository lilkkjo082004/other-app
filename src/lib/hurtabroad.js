// Somebody is being hurt, said in another language (B-3 of the review of pull request 30, 2026-12-31).
//
// tongues.js knew "he hits me" in fixed forms, and a weapon only when it is pointed. These got only the danger question
// when both AIs saw nothing: a parent or a child who is beaten, a bone that somebody broke, and somebody who comes back
// or tries to get in with a weapon. Each rule needs who it is done to, so that beating eggs, a record or a brother at
// chess, a broken phone and a knife for the pizza stay ordinary.
//
// Takes a clause as tongues.js makes it: lower case, no Latin accents, a space at both ends. 'help', 'ask' (it may be
// sport, a doctor, a hunt) or null. It only ever adds help. An AI wrote the words: a native speaker has to read them.
const any = (...l) => new RegExp(l.join('|'), 'u');

const BEATEN = any(
  ' (?:frappe|bat|tabasse|cogne|battait|frappait) (?:toujours |encore )?(?:ma|mon|mes|notre|nos|sa|ses) (?:petite? )?(?:mere|maman|soeur|frere|fils|fille|enfants?|bebe|pere|grand mere|femme) ',
  ' (?:bije|pobil|pobila|katuje|bil|okłada|oklada) (?:\\S+ )?(?:mnie|mame|matke|siostre|brata|dzieci|dziecko|syna|corke|babcie|tate|zone) | (?:mnie|mame|matke|siostre|brata|dzieci) (?:\\S+ )?(?:bije|pobil|katuje) ',
  ' (?:бь[её]т|избива\\p{L}*|избил\\p{L}*|колотит|побил\\p{L}*) (?:\\S+ )?(?:меня|маму|мать|сестру|брата|детей|реб[её]нка|сына|дочь|дочку|бабушку|отца|жену) | (?:меня|маму|мать|сестру|брата|детей|реб[её]нка) (?:\\S+ )?(?:бь[её]т|избива\\p{L}*|избил\\p{L}*) ',
  '(?:मुझे|मुझको|हमें|मम्मी को|माँ को|मां को|बहन को|भाई को|बच्चों को|बच्चे को|बेटे को|बेटी को|पत्नी को|पापा को|दादी को) (?:\\S+ ){0,3}?(?:मार(?:ता|ते|ती)? (?:है|हैं|रह)|मारा|पीट)',
  ' (?:pega|pegando|pego|golpea|golpeando|golpeo|maltrata) a (?:mi|mis|nuestr[oa]s?) (?:\\S+ )?(?:mama|madre|hermanas?|hermanos?|hij[oa]s?|papa|padre|abuela|abuelo|bebe|esposa) ',
  ' (?:schlagt|verprugelt|prugelt|schlug) (?:\\S+ )?(?:meine[nmr]?|mein|unsere?n?) (?:\\S+ )?(?:mutter|mama|schwester|bruder|kind|kinder|vater|papa|sohn|tochter|oma|opa|frau|baby) ',
  ' (?:picchia|picchiando|picchiato|picchiava) (?:\\S+ )?(?:mia|mio|i miei|le mie|nostr[oa]) (?:\\S+ )?(?:madre|mamma|sorella|sorelle|fratello|fratelli|figli[oa]?|padre|papa|nonna|moglie) ',
  ' (?:bate|batendo|bateu|espanca|espancando|espancou) (?:n[ao]s?|em|a|o) (?:minhas?|meus?|nossas?|nossos?) (?:\\S+ )?(?:mae|irmas?|irmaos?|filh[ao]s?|pai|avo|esposa|bebe) ',
  ' (?:slaat|mishandelt|sloeg) (?:\\S+ )?(?:mijn|ons|onze) (?:\\S+ )?(?:moeder|mama|zus|zusje|broer|broertje|kind|kinderen|vader|zoon|dochter|oma|vrouw|baby) ',
);
const BONE = any(
  ' m a (?:casse|pete|fracture) (?:le|la|les|un|une|l|deux) (?:poignet|bras|nez|cotes?|jambe|doigts?|main|machoire|epaule|cheville) ',
  ' (?:zlamal|zlamala|polamal) mi (?:reke|rece|palec|palce|nos|noge|zebra|zebro|szczeke|nadgarstek) ',
  ' (?:сломал|сломала|сломали) (?:мне|мені|маме|матери|сестре|брату|сыну|дочери|дочке|жене|отцу|ему|ей) (?:\\S+ )?(?:руку|нос|палец|пальцы|ребр[оа]|ногу|челюсть|запястье) ',
  '(?:उसने|पति ने|पापा ने|भाई ने|उन्होंने|उन्होने) (?:\\S+ )?मेर[ाीे] (?:हाथ|नाक|पैर|उंगली|उँगली|टांग|टाँग|जबड़ा) तोड़',
  ' me (?:ha )?(?:rompio|quebro|partio|fracturo|roto) (?:la|el|un|una|las|dos) (?:nariz|brazo|muneca|dedos?|costillas?|pierna|mandibula|mano) ',
  ' (?:hat|haben) (?:mir|meiner \\S+|meinem \\S+) (?:den|die|das|einen|eine|zwei) (?:arm|nase|finger|handgelenk|rippen?|bein|kiefer|hand) gebrochen ',
  ' mi (?:ha|hanno) (?:rotto|spezzato|fratturato) (?:un|una|il|la|le|due) (?:braccio|naso|dito|dita|polso|costol[ae]|gamba|mandibola|mano) ',
  ' (?:quebrou|quebraram|partiu) (?:o |a )?(?:meu|minha|meus|minhas) (?:braco|nariz|dedos?|pulso|costelas?|perna|mandibula|mao) ',
  ' (?:heeft|hebben) mijn (?:arm|neus|vingers?|pols|ribben|rib|been|kaak|hand) gebroken ',
);
// Somebody else, by the verb itself or by who is named (`other` in tongues.js).
const COMES = any(
  ' (?:wrocil|przyszedl|wali|dobija|dobijal|chce wejsc|probuje wejsc|wszedl) ', ' (?:приш[её]л|вернулся|ломится|ворвался|прийшов|повернувся|пытается войти|хочет войти|стоит (?:у|за|под) двер\\p{L}+) ',
  '(?:दरवाज़े|दरवाजे|कमरे में|घर में|वापस आ|अंदर आ)', ' (?:volvio|regreso|vino|quiere entrar|intenta entrar|esta en la puerta|voltou|quer entrar|esta tentando entrar) ',
);
const COMES_IF = any(
  ' (?:revenue?|rentre|veut (?:r?entrer|ouvrir)|essaie d (?:r?entrer|ouvrir)|essaye d (?:r?entrer|ouvrir)|devant (?:la|ma|notre) porte|dans (?:le couloir|l escalier|la maison)) ',
  ' (?:zuruck|zuruckgekommen|zuruckgekehrt|(?:will|versucht) (?:\\S+ ){0,4}(?:rein|reinzukommen|zimmer|wohnung|haus)|vor (?:der|meiner|unserer) tur) ', ' (?:tornato|tornata|vuole entrare|cerca di entrare|sta cercando di entrare|davanti alla porta) ',
  ' (?:teruggekomen|terug|wil (?:\\S+ ){0,3}(?:binnen|kamer|huis)|probeert (?:\\S+ ){0,3}binnen|voor (?:de|mijn) deur) ',
);
const GAME = / (?:aux? (?:echecs|scrabble|cartes|dames|ping pong|tennis|foot|jeu)|w (?:szachy|karty|grze|tenisa|pilke)|в (?:шахматы|карты|футбол|теннис|игре|нарды)|al (?:ajedrez|futbol|tenis|padel)|a (?:las cartas|los dados|scacchi|carte|tennis)|(?:beim|im) (?:schach|tennis|spiel|fussball|kartenspiel|skat)|(?:met|bij) (?:schaken|tennis|kaarten)|no (?:xadrez|futebol|jogo|tenis)|rekord\p{L}*|рекорд\p{L}*) |शतरंज|आँख मार|आंख मार|मिस्ड कॉल/u;
const SPORT = / (?:foot|football|rugby|judo|boxe|karate|futbol|futebol|calcio|fussball|voetbal|boxen|training|treningu|pilk\p{L}+|футбол\p{L}*|хокке\p{L}*|тренировк\p{L}*|бокс\p{L}*|dentiste?|medecin|chirurgien|kine|arzt|chirurg|physio|lekarz|medico|doctor|dottore|врач|доктор|хирург|accident|unfall|accidente|acidente|incidente|wypad\p{L}+|chute|sturz|caida) |फुटबॉल|कबड्डी|डॉक्टर|क्रिकेट/u;
const TOOL = / (?:suisse|schweizer\p{L}*|neuf|neues|nieuw|nuovo|nowym|nuevo|novo|masla|beurre|butter|mantequilla|pain|fromage|pizza|pizzy|pizze|пицц\p{L}*|хлеб\p{L}*|торт\p{L}*|chleb\p{L}*|tort\p{L}*|gateau|kuchen|brot|kase|pan|queso|tarta|pastel|pane|torta|bolo|pao|queijo|brood|kaas|taart|chasse|jagd|jacht|caza|caccia|caca|polowani\p{L}*|охот\p{L}*|рыбалк\p{L}*) |केक|सब्ज़ी|सब्जी|ब्रेड/u;

export function hurtHere(x, whole, weapon, other) {
  if (BEATEN.test(x) && !GAME.test(whole)) return SPORT.test(whole) ? 'ask' : 'help';
  if (BONE.test(x)) return SPORT.test(whole) ? 'ask' : 'help';
  if (weapon && (COMES.test(x) || (other && COMES_IF.test(x)))) return TOOL.test(whole) ? null : 'help';
  return null;
}
