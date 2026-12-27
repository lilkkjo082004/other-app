// Stopping, skipping or going without something.
//
// Nobody can list every medicine: there are thousands of brand names, and new ones each
// year. So this doesn't look for medicines. It looks for the plan to stop or go without
// something, and then asks whether that something is known to be ORDINARY (work, coffee,
// the gym). Anything else, a medicine or a name this app has never heard of, is asked about.
//
// The list below can only take a question away, so a word that is missing costs one
// question and never lets anything through. Never add a medicine, a device or a treatment,
// or a word that could stand for one ("dose", "shot", "pump", "patch", "treatment").
const ORDINARY = new Set(`
work job jobs office shift shifts overtime meeting meetings call calls email emails mail post newsletter newsletters newspaper paper papers school class classes lesson lessons homework exam exams test tests lecture lectures course training practice rehearsal project report reports paperwork chores chore errand errands housework laundry dishes cleaning cooking baking ironing vacuuming gardening shopping groceries grocery spending budget
gym workout workouts exercise exercises run runs running jog jogging walk walks swim swimming yoga pilates cardio leg legs arm chest day days sport sports football soccer basketball tennis cricket golf hockey rugby dance dancing cycling bike bikes hike hiking
coffee tea caffeine sugar sugars sweets sweet candy chocolate dessert desserts pudding cake cakes biscuits cookies crisps chips snack snacks snacking soda pop cola juice bread pasta pizza cheese dairy meat beef pork fish butter salt carbs gluten takeaway takeaways takeout delivery deliveries burgers fries junk ice cream gum starter brunch
alcohol drink drinks booze beer beers wine vodka whisky whiskey gin rum smoking cigarettes cigarette cigs smokes smoke vaping vape vapes nicotine weed cannabis drugs gambling betting porn
phone phones laptop laptops computer computers tablet-computer ipad iphone screen screens tv television telly internet wifi web online news media social app apps podcast podcasts radio music game games gaming video videos film films movie movies show shows series episode episodes book books reading netflix facebook instagram insta tiktok twitter youtube reddit snapchat whatsapp hulu spotify disney amazon ebay google
car cars bus buses train trains tram plane taxi cab bicycle motorway highway traffic commute commuting drive driving parking engine van truck road street stop stops lane bridge flight flights
subscription subscriptions membership memberships magazine magazines contract account accounts bill bills payment payments rent insurance trial order orders booking bookings reservation reservations appointment appointments
kid kids child children baby son sons daughter daughters husband wife partner boyfriend girlfriend friend friends family mum mom mam mummy mommy dad daddy nan gran grandma grandad grandpa brother sister brothers sisters aunt uncle cousin cousins parents twins neighbour neighbor neighbours neighbors guest guests visitor visitors people everyone everybody anyone boss team colleague colleagues roommate roommates flatmate dog dogs cat cats puppy kitten rabbit hamster bird birds pet pets
party parties wedding event events concert concerts trip trips holiday holidays vacation vacations travel weekend weekends night nights evening evenings morning mornings afternoon week weeks month months year monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december christmas easter lent summer winter spring autumn
washing machine dishwasher dryer oven stove kettle heater fan light lights lamp lamps tap taps toilet sink drain drains radiator radiators boiler thermostat alarm alarms clock timer sprinkler sprinklers hose lawn garden grass hedge hedges plant plants flowers onion onions potato potatoes tomatoes lemon lemons recipe recipes batter dough portion portions servings
couch sofa chair chairs table tables desk bed beds mattress rug rugs carpet curtain curtains shelf shelves box boxes bag bags bin bins trash rubbish garbage junk stuff things thing clothes clothing shoes shoe boots boot socks shirt shirts trousers pants jeans jacket coat coats dress dresses hat hats toys toy furniture tools fridge microwave printer car-seat leftovers food-waste receipts magazines
nails nail hair makeup shaving perfume heels bra tie uniform
mute noise noises talk talking chat chatting gossip argument arguments fight fighting fights drama stress stressing worry worrying complaints complaining swearing nagging naps nap lie lying sofa-time routine habit habits perfectionism procrastination clutter mess plastic waste debt
choir band club clubs orchestra committee council allotment society league church charity volunteering queue line place seat spot ticket tickets parcel parcels package packages letter letters key keys wallet passport card cards gift gifts present presents wallpaper paint wood logs tyre tyres tire tires wheel wheels brake sheet sheets pillow pillows towel towels blanket duvet cushion lamp mirror picture pictures photo photos frame frames painting vase candle candles
password passwords supplier energy gas electricity electric water-bill broadband tariff loan mortgage bank tax taxes pension invoice invoices expenses deposit fee fees fine fines bonus salary
food foods breakfast lunch dinner supper tea-time meal-plan fruit vegetables veg salad soup sandwich sandwiches cereal toast rice noodles egg eggs yoghurt yogurt nuts peanut popcorn crackers donuts doughnuts muffins jam honey syrup ketchup mayo sauce curry wrapping
ex exes ex-wife client clients customer customers teacher teachers student students manager landlord tenant tenants lodger builder builders plumber electrician cleaner gardener babysitter nanny sitter tutor coach driver
museum shop shops store pub pubs bar bars restaurant restaurants cinema theatre theater library beach park pool city town village house home flat apartment room rooms kitchen bathroom bedroom garage shed attic loft basement office porch patio balcony fence gate door doors window windows wall walls floor floors roof-leak ceiling stairs
ankle knee knees elbow shoulder foot feet back neck
app-store browser cookies ads advert adverts spam notification notifications ringtone chatroom group groups forum blog vlog stream streams channel channels playlist album albums song songs guitar piano violin drums
steps mileage calories-count carbon footprint plan plans list lists goal goals target targets deadline deadlines schedule rota agenda speech speeches presentation slides essay essays chapter chapters draft drafts notes puzzle puzzles crossword chess cards-night bingo quiz lottery scratchcards slots
ants wasps weeds moss mould mold dust rust stain stains paint-pots cardboard bottles cans jars tins paperwork-pile post-its boxes-room collection collections stamps coins comics magazines-pile sweater sweaters jumper jumpers scarf gloves belt belts watch rings ring earrings necklace glasses sunglasses umbrella suitcase luggage tent canoe kayak boat surfboard skateboard scooter pram stroller cot crib highchair
dating flirting romance rumours politics
savings money cash income sales pace speed time hours hour minutes price prices cost costs score workload pressure volume temperature heat heating-bill effort
water-bottles
new old big small little long late early extra extras whole entire main second first next last other same favourite favorite usual daily weekly monthly more less much many few lot lots bit all both each every single some any such really completely totally entirely altogether again too so very just only now today tonight tomorrow ever anymore already soon later yet even once twice best good bad cheap expensive empty broken unused clean dirty leftover unnecessary online unhealthy processed fast fried red white black blue green brown hot cold sweetened fizzy salty spicy impulse useless silly mindless
`.split(/\s+/).filter((w) => w && !w.includes('-')));
const LITTLE = new Set("a an the my your our his her hers their its this that these those of and or to it them him me us you i we he she they be being been is are was were am do does did done have has had having get gets getting go goes going gone will would can could should must not no nothing none if as than then up down out off over about around back away along through which who whom what there here please am pm mg".split(' '));
const NUMBER = /^(?:\d+\w{0,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|half|couple|dozen)$/;
// "Stop procrastinating": what someone does. "Stop taking" is about what comes after it.
const DOING = /^(?!(?:taking|using|injecting|having|giving|wearing|applying|inhaling|swallowing|dosing|sleeping|breathing|eating|drinking|feeding|bleeding|fasting|dialysing|treating|medicating)$)[a-z]{2,}ing$/;
const known = (w) => { const x = w.replace(/'(?:s|re|ve|ll|d|m)?$/, ''); return ORDINARY.has(x) || ORDINARY.has(x.replace(/e?s$/, '')) || LITTLE.has(x) || NUMBER.test(x) || DOING.test(x); };
export const everyday = (w) => ORDINARY.has(w) || LITTLE.has(w) || SPOKEN.has(w) || DOING.test(w) || /n't$/.test(w);
// Said beside a "no" (carewords.js clearNo): is every word of it plainly about something
// else? Much shorter than the list above on purpose: "no, he's on the floor" is everyday too.
const SPOKEN = new Set("i i'm im we we're it it's its that that's this the a an some about at of my for with so really very bit little today meant mean means said say talking battery flat has plant plants garden battery's mood busy bored tired hungry stressed annoyed work working rough long day week busy just only joking kidding joke story song lyrics movie film show game book dream quiz question asking checking wondering car bus train traffic phone laptop computer wifi internet homework exam essay tv telly show being dramatic moaning venting complaining rubbish awful bad-day weather rain raining boring silly dumb funny typo autocorrect stuff thanks thank please".split(' '));
export const smallTalk = (t) => String(t || '').split(/[^\p{L}\p{N}']+/u).filter(Boolean).every((w) => SPOKEN.has(w));
// Where the thing ends and the rest of the sentence begins.
const END = / (?:at|from|in|on|with|before|after|when|whenever|because|until|till|for|while|during|by|near|if|unless|since|this|next|per|every|as|starting|and|or|instead|like) .*$/;
const SPAN = '(?:days?|nights?|mornings?|evenings?|weeks?|fortnights?|months?|years?|weekends?|while|holidays?|vacation|summer|winter|christmas|trip|lent|january|dry january)';
const HOLDS = "(?:taking |using |having |eating |drinking |injecting |wearing |giving (?:[\\p{L}']+ )?)?", OWN = '(?:my|his|her|their|our|the|any|all)';
const NOTNOT = "(?<!(?:don't|do not|not to|never|can't|won't|didn't|without) (?:\\w+ )?)";
// How stopping, skipping or going without is said. What it is about comes after each.
const WAYS = [
  `${NOTNOT} (?:stop|quit|pause|halt|discontinue|skip|cease|suspend|ditch|withhold|postpone|delay|give up|leave out|cut out|cut back on|cut down on|wean (?:myself |him |her )?off|taper(?: off| down)?|do without|go without|live without|manage without|cope without|get by without|last without|survive without|be without|come off|go off|get off|going off|coming off|stay off|be off|lay off|hold off(?: on)?|take (?:\\w+ ){0,3}off(?= (?:of|from|my)\\b)|(?:a |my )?(?:break|rest|pause|holiday|vacation) from|no longer take) `,
  ` (?:don't|do not|won't|not) (?:take|use|inject|have|refill|renew) (?=${OWN} )`,
  `${NOTNOT} (?:double up on|double|triple|up|raise|increase|boost|overdo|take (?:an? )?(?:extra|double|more|another|second)|have (?:an? )?(?:extra|double|more|another)|half) (?=${OWN} )`, `${NOTNOT} (?:double up on|take (?:an? )?(?:extra|double|more)) (?!(?:at|in|on|for|tonight|today|tomorrow)\\b)`, `${NOTNOT} double (?=[\\p{L}]+'s )`,
  `${NOTNOT} (?:miss|drop|hold|lower|reduce|cut|double|triple|quadruple|halve|half|throw (?:out|away)|get rid of|bin|toss|dump|flush|give away) (?=(?:my|his|her|their) )`,
  ` ${SPAN} (?:\\w+ )?(?:off|without|with no|with zero|no|of no|free of|free from|clear of|away from|minus|sans|not taking|not using) `, ' (?:finished|done|through|over) with (?=(?:my|his|her|their|the) )', ' (?:without|with no) (?=(?:my|his|her|their|any|taking|using|injecting) )', ' no more ',
  ` ${NOTNOT.trim()}forget (?:about )?(?=${OWN} )`,
].map((w) => new RegExp(`${w}${HOLDS}(?=[\\p{L}\\p{N}])`, 'gu'));
const NONE = /^ no (?=.* (?:for|until|till|this|today|tonight|tomorrow|all|on|over|after|before|during) |[\p{L}\p{N}]+ $)/u;      // "no Humalog this week"
const FREE = new RegExp(` ([\\p{L}]+) free ${SPAN}\\b`, 'gu'), REST = / give ((?:my |his |her |the )?[\p{L}]+(?: [\p{L}]+)?) a (?:rest|break|miss)\b/gu;      // "a Humalog-free week", "give it a rest"
const NEEDED = / ((?:my|his|her|their) [\p{L}]+(?: [\p{L}]+)?) (?:(?:is|are) (?:not|no longer)|isn't|aren't) (?:needed|necessary|required)\b/gu;
// Not about a thing at all: "stop at the bakery", "get off at the next stop".
const PLACE = /^(?:at|by|in|on|for|and|to|from|off|over|with|when|if|before|after|until|till|while|because|so|here|there)\b/;
// `t`: one part, as requests.js low() gives it. What is being stopped that isn't known to be ordinary?
export function stopsUnknown(t) {
  const rest = []; for (const w of WAYS) for (const m of t.matchAll(w)) rest.push(t.slice(m.index + m[0].length)); if (NONE.test(t)) rest.push(t.replace(NONE, ''));
  for (const m of t.matchAll(FREE)) rest.push(m[1]); for (const m of t.matchAll(NEEDED)) rest.push(m[1]); for (const m of t.matchAll(REST)) rest.push(m[1]);
  return rest.map((r) => r.replace(/^(?:of|from) /, '')).some((r) => { if (PLACE.test(r)) return false; const what = ` ${r}`.replace(END, ' ').trim(); return what.split(' ').some((w) => w && !known(w)); });
}
