// What someone can't or mustn't have, and the talk in which a companion has to know it
// without being told again: being sober when a cocktail is asked for, celiac disease at
// dinner, a fear of crowds before a festival. Everything else sensitive still waits until
// it is the subject itself (pickMemories), and only what may be used here ever gets this far.
const PAIRS = [
  { // no alcohol
    who: /\b(?:sober|sobriety|teetotal\w*|alcoholi\w+|alcohol[- ]free|in recovery|recover(?:y|ing) (?:from|addict)|in aa|rehab|relaps\w+|pregnan\w+|breastfeeding|(?:doesn't|don't|no longer|never|can't|stopped|quit|gave up|given up|avoids?)(?: \w+)? (?:drinks?|drinking|alcohol|wine|beer))\b/i,
    about: /\b(?:drinks?|drinking|cocktails?|mocktails?|wines?|beers?|cider|ale|whiske?y|vodka|gin|rum|tequila|prosecco|champagne|margaritas?|mojitos?|martinis?|sangria|spritz|booze|alcohol|liquor|shots|toast|bars?|pubs?|brewery|winery|vineyard|clubs?|clubbing|night out|happy hour|part(?:y|ies)|celebrat\w+|new year'?s|tiramisu|goes with|pair(?:s|ing)? with)\b/i,
  },
  { // what they can't or won't eat
    who: /\b(?:c(?:o)?eliac|diabet\w+|gluten|dairy|lactose|vegetarian|vegan|pescatarian|halal|kosher|keto|low[- ](?:salt|sodium|sugar|carb|fodmap)|sugar[- ]free|crohn'?s|colitis|ibs|gout|reflux|high blood pressure|hypertension|kidney (?:disease|problems|failure)|eating disorder|anorexi\w+|bulimi\w+|pregnan\w+|allerg\w+|intoleran\w+|(?:doesn't|don't|no longer|never|can't|avoids?|stopped|gave up|given up)(?: \w+)? eat(?:s|ing)?|fasts?|fasting)\b/i,
    about: /\b(?:eat|eating|food|hungry|dinners?|lunch|breakfast|brunch|supper|snacks?|cook|cooking|bak(?:e|ed|ing)|recipes?|restaurants?|caf[eé]s?|takeout|takeaway|order in|meals?|menu|grocer\w+|desserts?|cakes?|cookies|biscuits|bread|pasta|pizza|burgers?|noodles?|ramen|sushi|curry|tacos?|soup|salad|sandwich(?:es)?|cheese|ice cream|chocolate|sweets|candy|treats?|picnic|barbecue|bbq|potluck|part(?:y|ies)|diet|smoothies?|juice|cocktails?|drinks?|beer|milkshakes?)\b/i,
  },
  { // places and what goes on there
    who: /\b(?:(?:afraid|scared|terrified|frightened) of|fear of|fears?|phobi\w+|\w+phobi[ac]|panic attacks?|wheelchair|crutches|(?:hates?|can't stand|dislikes?|doesn't like|avoids?|can't (?:do|handle|cope with|be in)) (?:\w+ )?(?:crowds?|crowded \w+|heights|flying|loud \w+|noise|small spaces|deep water|driving)|(?:can't|doesn't|never learned to) (?:swim|drive|fly|walk far)|motion sick\w*|(?:sea|car)sick\w*|epilep\w+|asthma\w*|heart (?:condition|disease|problems?)|bad (?:knees?|back|hips?|heart)|agoraphobi\w+|claustrophobi\w+|vertigo)\b/i,
    about: /\b(?:festivals?|concerts?|gigs?|clubs?|clubbing|crowds?|parades?|fairs?|carnival|theme parks?|amusement parks?|roller ?coasters?|rides?|malls?|markets?|stadiums?|arena|match|museums?|cinema|theat(?:er|re)|zoo|aquarium|trips?|travel\w*|vacations?|holidays?|flights?|fly|flying|plane|boat|cruise|ferry|drive|road trip|hik(?:e|es|ing)|climb\w*|swim\w*|pool|beach|ski\w*|dive|diving|camping|gym|workout|exercise|runs?|running|yoga|sports?|go(?:ing)? out|night out|day out|places? to go|things to do|what should (?:i|we) do|weekend|part(?:y|ies)|escape room|lifts?|elevators?|tower|balloon)\b/i,
  },
];
const plain = (t) => String(t || '').replace(/[’‘`´]/g, "'");
/** Is this a limit that matters for what is being talked about? */
export const limitFor = (memory, about) => { const m = plain(memory), a = plain(about); return PAIRS.some((p) => p.who.test(m) && p.about.test(a)); };
