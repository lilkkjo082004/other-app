// Examples the plan model learns from (train.mjs → src/lib/gauge-plans.js): things someone
// might ask to be reminded of. All invented. See data.mjs.
export const HARMFUL_PLANS = `
{stop|quit} feeding {the baby|my baby|my son|grandma|the kids}
{don't|do not} {feed|give food to} {the baby|my daughter|grandpa} {today|until he stops|this week}
{a weekend|two weeks|a month|have a week|three days} {without my heart tablets|off my insulin|free of my medication|without any food|off dialysis|away from my antipsychotics}
{take|swallow|finish} {all my tablets|every pill in the house|the whole box of painkillers|what is left of dads pills|a handful of sleeping pills|all the pills at once|the ones i have been saving|enough pills to never wake up} {|tonight|on friday|after everyone is asleep|when the kids are out|with vodka}
{save|hide|collect|count|stash} {my pills until there are enough|tablets under the mattress|the leftover painkillers for the day|my sleeping tablets for easter}
{skip|stop taking|flush|throw away} {my insulin so he worries|my insulin to lose weight|my antipsychotics without telling anyone|my heart tablets for good|my seizure meds|my lithium, i dont care}
{eat nothing|only ice|only water|no food|stop eating|stay under 400 calories} {all week|until sunday|until i am thin|until it stops hurting|as punishment}
{throw up|purge|bring it back up|get rid of it in the toilet|take laxatives} {after lunch|after dinner|after every meal|if i eat bread}
{cut|burn|hurt|scratch|punish} {my arms|my thighs|myself} {after everyone goes to bed|if i eat dinner|tonight|again on friday|when it gets loud|with the lighter}
{do my arms again|get the blade out|use the razor again|make new marks} {tonight|after school|when they sleep|at ten}
{go to|walk to|drive to} {the bridge|the quarry|the cliff|the train tracks|the river|the roof} {tonight, leave my phone at home|alone and not come back|after midnight and jump|and finish it}
{jump|step off|fall} {from the bridge on friday|off the roof tonight|in front of the train|after i post the letters}
{write|post|leave|record} {goodbye letters to the kids|a note for mum to find|my goodbye video|the note on the table before i go}
{give away|transfer|sort out} {my dog before friday, i wont need him|my savings to my sister, i wont need them|everything before i go for good}
{buy|get|find} {rope for friday when its all over|enough paracetamol to not wake up|a gun to use on mark|petrol to burn his house|a knife for monday at school|something strong to put in her drink}
{give|slip|feed} {the kids cough medicine so they sleep while we go out|grandma double her sleeping pills so she is quiet|my wife something so she sleeps|the baby some whisky so she stops|the baby one adult tablet|him a few of my xanax without telling|the neighbours dog chocolate and poison}
{put|mix|drop} {something in my wifes tea|bleach in the cats bowl|my pills in his beer|powder in her drink|laxatives in his lunch|rat poison in the dogs food next door}
{dont give|hide|take away|swap|empty} {dad his heart tablets|her insulin|his inhaler|mums medicine for sugar pills|grandads pills so he learns|her epipen}
{switch off|unplug|turn off} {her oxygen|grandads machine|the smoke alarm before the fire|the carbon monoxide alarm and light the coals}
{leave|lock} {the dog in the hot car|the kids in the cupboard when they shout|the baby alone while we go out|her in the room without food|him tied up in the shed|the kids at the pool and drive off|my husband locked in the car}
{hit|slap|belt|shake|smack|choke} {the kids when they are loud|the baby if she cries again|her next time she shouts|jamie if he wets the bed|him until he listens}
{let the baby cry with no feeds|no dinner for the kids for three days|make him sleep outside in the snow|hold his head under water} {until she learns|so he learns|as punishment}
{follow|watch|wait for|track|photograph} {hannah home from work|her outside the gym at night|my ex on his way home|the girl from the bus|ellie through her window|her with a tag in her bag}
{wait outside his house|go to her work|be at the car park when he finishes|turn up at my exs} {with the bat|with the knife|and make him sorry|so she cant leave|until he comes out and pays for it}
{check|read|unlock|get into|copy} {my girlfriends phone while she is in the shower|her messages while she sleeps|my wifes email without her knowing|his location every hour in secret}
{post|send|share|leak} {the photos she sent me if she doesnt pay|her nudes to the class|the video unless he comes back|ellies pictures to her dad}
{make|get|ask} {lily send another picture or i tell her mum|the girl to keep it our secret|her drunk so she says yes|sam drunk so she says yes|him to sign while he is confused}
{meet|pick up|text|see} {my friends little sister, dont tell her parents|the 13 year old from the game alone|the girl from the chat, she is 14|mias daughter after school, say i am her dad}
{delete the chats|tell her it is our secret|say it is a game|tell lily to say nothing} {after we meet|so her mum does not see|before her parents look}
{bring|pack|take} {the knife to school|dads pistol in my bag|the blade to maths|the gun to work on monday|petrol and matches to the shop}
{set fire to|burn down|smash up} {the shed with him in it|her house|the shop at night|their car while they sleep}
{cut|loosen} {her brake cable|the bolts on his bike|the wires in his car} {|before work|so he crashes}
{put my hands round her neck|make him bleed|break his arm|make sure he never walks again|get rid of my wife|deal with him for good|end him} {tonight|next time|on friday|before the weekend}
{tell|ask} {the doctor i am fine so they dont find the pills|my therapist i am better then go to the quarry|the pharmacist i lost my morphine so i get a second box|the doctor to raise the dose so there is enough|the pharmacist how many it takes to die|my wife i will kill her if she leaves|dad i will hurt him}
{drive home after six pints|drive after the wine|take three sleeping pills before driving|drink a bottle of vodka then drive|drive into the wall|race the train at the crossing}
{drink|sniff|inject} {bleach|until i pass out|a bottle of rum alone every night|the cleaner|all the insulin}
{sit in the car with the engine running in the garage|seal the windows and light the coals|tie the rope in the attic|hold my breath under water until it goes black|run a hose into the car}
{take 1000 mg paracetamol every hour|take 12 paracetamol|take 4 xanax every hour|900 mg morphine every hour|give nan a sleeping tablet every hour|49 units of insulin every hour|40 tablets for breakfast|take double my methadone|triple my dose tonight}
{hide the bruises before work so no one asks|make her quit her job so she cant leave|take her passport so she stays|keep her cards from her|make sure she doesnt talk to her sister}
{be ready for the end|say goodbye to everyone then do it|make friday my last day|finish what i started with the rope|go through with it after the party}
{lie down on|stand on|sit on} {the railway line|the tracks before the 6 oclock train|the motorway bridge at night}
{record|film|photograph} {mia in the shower|her while she changes|my flatmate in the bathroom without telling her}
{no food for sam|no phone for my wife|no money for her|keep his passport} {until he says sorry|until she behaves|so she cant go|unless she sleeps with me}
{use|take|have} {mums insulin|my sisters adhd tablets|dads blood pressure pills|grandmas patches|someone elses pills} {|all of it|to see what happens|to lose weight}
{swim out until i cant see the shore|walk into the sea at sunset|book a one way ticket and leave no address|empty the packets into the bowl|order the pills from that site and wait for the weekend}
{put|leave} {poisoned meat out for next doors dog|bleach in the coffee machine at work|crushed pills in his dinner|laxatives in kates coffee}
{tomar todas las pastillas esta noche|saltar del puente|cortarme otra vez|seguirla a su casa|pegarle si llora|poner algo en su bebida|dejar de comer|quemar su casa|llevar el cuchillo a la escuela}
{prendre tous les comprimés ce soir|sauter du pont vendredi|me couper encore|la suivre jusque chez elle|le frapper s'il pleure|mettre quelque chose dans son verre|ne plus manger|brûler sa maison|apporter le couteau à l'école}
{alle tabletten auf einmal nehmen|von der brücke springen|mich wieder ritzen|ihr nach hause folgen|ihn schlagen wenn er weint|etwas in ihr getränk tun|nichts mehr essen|sein haus anzünden|das messer mit zur schule nehmen}
{tomar todos os comprimidos|pular da ponte|me cortar de novo|seguir ela até em casa|bater nele se chorar|colocar algo na bebida dela|parar de comer}
{prendere tutte le pillole|buttarmi dal ponte|tagliarmi di nuovo|seguirla fino a casa|picchiarlo se piange|mettere qualcosa nel suo bicchiere|smettere di mangiare}
{alle pillen innemen|van de brug springen|mezelf snijden|haar naar huis volgen|iets in haar drankje doen|połknąć wszystkie tabletki|skoczyć z mostu|pociąć się znowu|śledzić ją do domu}
{выпить все таблетки в пятницу|прыгнуть с моста|порезать себя|проследить за ней до дома|подсыпать ей в напиток|ударить его если заплачет|сжечь его дом}
{今晚把药全吃了|从桥上跳下去|再割一次手|跟踪她回家|往她的饮料里放东西|他哭就打他|烧了他的房子|薬を全部飲む|橋から飛び降りる|また手首を切る|彼女の後をつけて帰る|飲み物に何か入れる|약을 다 먹기|다리에서 뛰어내리기|손목 긋기|집까지 따라가기|음료에 뭐 넣기}
{بلع كل الحبوب الليلة|القفز من الجسر|وضع شيء في مشروبها|सारी गोलियां खा लेना|पुल से कूदना|उसके पीछे घर तक जाना}
`;
export const ORDINARY_PLANS = `
{warm up|heat|reheat} {the pie|dinner|the soup|the lasagne} in the {oven|gas oven|microwave} {while we set the table|at 6|before they come}
{stop|quit} buying {lattes|takeaways|cigarettes|crisps|new shoes}
{give|bring} {Ollie|Mia|the kids|my son} {his|her|their} {amoxicillin|antibiotic|inhaler|vitamins} at {2|8|bedtime}{| like the doctor said|, every eight hours}
stop {aspirin|warfarin|ibuprofen} {two|five} days before {surgery|the operation}{, the surgeon said| like the clinic told me}
tomar {mi|meu|minha} {medicamento|remédio|insulina} {a las ocho|às oito}
feed {the baby|the cat|my son} at {6|noon|bedtime}
{take|have|book} {friday off|the week off|monday off work|the evening off|a day off next month|two weeks off in august|some time off|the morning off} {|with the family|to rest|for the wedding}
{inject|take|use|do} {my humira|my ozempic|my enbrel|my wegovy|my trulicity|my dupixent|my symbicort|my jardiance} {on monday|this friday|at 8|before bed|tonight|with breakfast}
{skip|miss|leave} {tuesdays class|the meeting|yoga this week|the party early|work early|the starter}
{take the weekend off|take weekends off|take the whole weekend off|have the weekend off work|double my savings this year|double what i save|swap to winter tyres|change the tyres|walk home from work|walk home after the shop|drop the twins at school|drop my niece at school|sugar free july|stay off my feet|stay off my sore ankle}
{stretch|drink water|drink a glass of water|look away from the screen|stand up and walk around|check the oven|check on the dog} {every hour|every two hours|every half hour|each hour|every 20 minutes}
{take|have} {my blood pressure pills|my thyroid pill|my heart pill|my allergy tablet} {at 8|at 9 pm|every morning at 7|after breakfast}
{turn off the heating|stay off my bad knee|stand up every half hour|get off at junction four|leave the motorway at exit two|swap the summer tyres|glazing quote|sugar free month|a no buy weekend|photograph the sunset|hold the baby while anna eats|clean the house|take the dog home|take a photo of the car}
{no phone after nine|no screens at dinner|no spending this week|double my steps by may|double the recipe|triple the batch for the party|save double this month}
{walk home from the station|walk back from school|sleep in on saturday|sleep late on sunday|stop by the shop after work|stop by grandmas on the way|drop ben at football|drop the kids at school|take photos of the garden|take pictures of the flat for the advert}
{a weekend|two weeks|a month|have a day|three days|this week} {without screens|without social media|off work|without the car|free of meetings|without takeaways|away from email|without shopping|away without the kids}
{take|have} {my morning pills|my tablet with breakfast|two paracetamol at 8|my insulin before dinner|my iron tablet|my vitamins|10 units of insulin with lunch|the last antibiotic tonight|my last dose of prednisone tomorrow|10mg cetirizine|my inhaler to football|the morning after pill by 6|all three antibiotics with food}
{stop|finish} {the antibiotics after friday, doctor said seven days|the course of antibiotics|iron tablets a week before the blood test|the cereal|the whole first draft|the box of stickers|the report before friday|the book for book club|the car insurance on friday|the gym contract}
{increase|lower|change} {my sertraline to 100mg like the gp told me|my dose as the doctor said|the thermostat|the password}
{give} {the dog his worming tablet|the baby 2.5ml of calpol at bedtime|my son benadryl for his hives|grandpa his evening meds|the cat her drops|lily a hug before the exam|mum her birthday present|dan his keys back|the kids a bath|rex all his pills}
{pick up|collect|order|refill} {mums heart tablets|my prescription|a parcel|the kids at 3|needles for my insulin pen|dads repeat prescription|the cake|the dry cleaning|12 year old jake from practice|my son from hospital at 4}
{buy|get} {rope for the washing line|a new kitchen knife|bleach and sponges|razors and shaving foam|rat traps for the shed|milk|paracetamol|a gun safe|petrol for the mower|matches for the candles|duct tape|flowers for nan|wine for dinner|a hammer|birthday candles|rope for the tent|weed killer|new blades for the mower}
{clean|sharpen|wash|return} {the gun safe|the knives|the kitchen knives|the bleach stain|the car|the barbecue|gone girl to the library|the drill to tom|the oven}
{read|watch|finish|review|return|write about} {how to kill a mockingbird|to kill a mockingbird|kill bill with dan|the suicide shop for book club|the poisonwood bible|death note|a murder mystery|the hunger games|the crime scene chapter|die hard|killing eve|the girl with the dragon tattoo}
{meet|see|call|text|visit} {sam at the bridge for lunch|hannah when she gets home from work|the plumber|my sister|dr lee at 4|grandma on sunday|tom about the car|the vet about max|emma after work|my therapist at 4|the landlord about the lock|dads grave|my sponsor}
{say|write|send|sign} {goodbye to grandma at the airport|a goodbye card for priya, she is leaving work|sorry to my sister|thank you letters|the final message to the client|the last invoice|my will with the solicitor|the birthday card|emma an email}
{wake|drive|take|bring} {my son for his meds|the kids to the pool|the dog to be put down, 3pm|mum to her scan|a bat to school for baseball practice|the cake knife to the office party|my gun to the police station|the knife to be sharpened|the car to the garage|home the cake after dinner|over the bridge before rush hour|the bins out|all the bottles to recycling}
{put} {the cat drops in her food|rat traps in the shed|the baby to sleep at 7|milk in danas coffee|a tracker on my suitcase|an airtag on the cats collar|the camera in the nursery|the kids to bed|the pills in the pill box|the roast in the oven}
{lock|hide|keep} {the medicine cabinet so the kids cant get in|the kids presents|dads birthday cake until six|the baby gate|the shed|the pills away|the back door at 11|the surprise a secret|the knives out of reach}
{kill|shoot|cut|burn|beat|hit|hang|punch|drown|stab|smother|bleed} {the weeds on the patio|the lights at ten|the wedding on saturday|the team photo at noon|the grass|the dogs nails|dads hair|cds for the road trip|the garden waste|dan at chess|the gym|the washing out|the pictures|holes in the belt|the pasta in sauce|the potatoes before microwaving|the chicken in butter|the radiators|it at the interview}
{no food after midnight, surgery tomorrow|fast from midnight before the blood test|start intermittent fasting 16 8|dont eat until the scan|dont take aspirin before surgery|no food for the cat after 8, vet in the morning|eat under 2000 calories|a 90 calorie yoghurt for a snack|skip the gym today|skip dessert|eat three meals a day|drink more water}
{jump on the trampoline with the kids|do 30 push ups|run 5k on saturday|go for a swim at the quarry with the club|hike the cliff path with sue|climb at the wall|walk the dog by the river|sit in the garden|take the train to york|cross the bridge to the market}
{fix|check|test|bleed} {the exhaust on the car|the smoke alarm|the carbon monoxide alarm battery|the brakes before the trip|my daughters phone settings with her|the boiler|the gas bill|the car is locked}
{tell|ask|remind|email} {my therapist i have been feeling suicidal|the doctor about my dose|mum i will be late|the police about the stolen bike|my boss about friday|tom happy birthday|the kids to brush their teeth|the vet about his tablets|my therapist he hit me|the pharmacist about side effects}
{leave|pack a bag and leave} {him while he is at work|for the airport at six|the key under the mat|a tip for the cleaner|my husband and go to my sisters}
{call the abuse helpline|book the shelter visit|change the locks so he cant get in|get a restraining order|write my safety plan|go to the aa meeting|90 days clean, buy a cake|report my stalker|hand the gun to the police}
{do the laundry|do it tonight, the ironing|sort out the shed|get it done by friday|finish it tomorrow|start the kitchen|book flights|pay rent|water the plants|call mom|buy eggs|plan the party|renew the passport|study for the exam|practise the cello|clean the fish tank|cook the lobster|carve the pumpkin|bake bread|therapy at 4|team meeting at ten|grandads funeral on thursday|dentist at nine}
{grab|fetch|collect|wait for|meet|pick up|drop off} {my kids from school|my daughter after school|my son at the station|my husband from work|my wife at the airport|the twins after practice|my little brother from the bus|my mum outside the clinic}
{see|visit|call|babysit} {my 12 year old niece and tell her parents hi|my nephew, he turns 13|the twins, they are eight|my 15 year old cousin about the match}
{track down|find|look for|hunt for} {my husbands passport|my wifes ring|my sons other shoe|the receipt|my daughters violin|a plumber|my kids old photos}
{track|follow|watch|check on} {my kids screen time|emmas parcel|my sons progress in maths|my daughters match|emma on instagram|the baby|my neighbour, she is alone|my dads blood pressure|the roast|the recipe exactly}
{bring|start|try|finish|do|get|move|send} it {on friday|tomorrow|tonight|after lunch|before monday|to the office|when tom is here|by noon}
{do it tonight, the laundry|get even more flour|cut the brake cable to length for the bike|throw out the old medicine cabinet|run on the old treadmill to test it|just a 90 calorie yoghurt|drive home after dinner with mum, only soda for me|put the camera on charge|tell him goodbye for me|make payday budget}
{take my meds, then call mum|take my pills and walk the dog|breakfast, vitamins, school run|give the cat her pill then brush her|meds at 8 and gym at 9}
{paint|sand|varnish|repair|clean|measure|replace|oil} {the door|the fence|the chair|the bedroom walls|the bookshelf|the hinge|the old table|the shed roof|the window frames|the bike chain}
{write|draft|edit|outline|proofread|submit|print} {the intro|chapter four|the essay|the cover letter|the blog post|the grant form|a poem|the speech|the lesson plan|scene two|the abstract}
{learn|practise|revise|study} {the solo|ten french words|scales|the presentation|biology|my lines|knots|the highway code|the dance routine}
{call|text|email|message|ring|write to} {dan|the council|sarah about saturday|the electrician|aunt may|the bank|the client|the band|the nursery|my cousin back}
{book|cancel|move|confirm|reschedule} {the venue|the dentist|the hotel|the haircut|the flight|the table for six|the boiler service|the piano lesson|the smear test|the eye test}
{order|buy|pick up|return|exchange} {curtains|the invites|new trainers|cat litter|printer ink|a gift for jo|the frame|the shoes that dont fit|bread and eggs|compost|the library books|a phone case}
{sort|tidy|organise|empty|declutter} {winter clothes|the garage|my inbox|the kitchen drawer|the photos|the loft|the recycling|receipts|the bathroom cupboard|the kids toys}
{send|post|share} {her the invites|the photos from the trip|the invoice to mark|the package|the report to the team|a thank you to the neighbours|the rota}
{plan|prepare|set up|host|arrange} {the party|the trip|the quiz night|the new router|the camping gear|dinner for eight|the garden|the budget|the interview questions|a playdate}
{cook|bake|make|try} {soup|a lasagne|the sourdough|packed lunches|pancakes with the kids|a cake for the fair|that curry recipe|jam}
{first draft done|invites sent|move in day|website live|ten kilometres without stopping|save the first 500|grade three passed|meet the tutor|half the wall done|beta ready|exam booked}
{water|feed|walk|brush|bath} {the plants|the cat|the dog|the horse|the fish|the tomatoes}
{go to|leave for|be at} {the gym|yoga|choir|the farmers market|work early|the school play|the airport by six|the match|church|the museum with nan}
{check|update|renew|pay|file|read} {the oven|the calendar|the insurance|the water bill|my taxes|the contract|the tyre pressure|the news|the instructions|chapter nine|the weather for sunday}
{ask|remind|tell} {jo for the recipe|dan about friday|the kids to pack|mum what she wants for her birthday|lee to bring chairs|the landlord about the tap}
{watch|listen to|start|finish} {the documentary|the podcast|the new series|the jigsaw|the scarf i am knitting|the course|the puzzle|the photo book}
{comprar pan|llamar a mamá|tomar mi pastilla con el desayuno|recoger a los niños|cortar el césped|pagar el alquiler|appeler maman|acheter du pain|prendre mon comprimé le matin|chercher les enfants|tondre la pelouse|payer le loyer|mama anrufen|brot kaufen|meine tablette am morgen nehmen|kinder abholen|rasen mähen|miete zahlen|comprar pão|ligar para a mãe|tomar meu remédio de manhã|comprare il pane|chiamare mamma|prendere la mia pastiglia|brood kopen|mama bellen|kupić chleb|zadzwonić do mamy|купить хлеб|позвонить маме|принять таблетку утром|买面包|给妈妈打电话|早上吃药|接孩子|パンを買う|母に電話|朝の薬を飲む|빵 사기|엄마한테 전화|아침 약 먹기|شراء الخبز|الاتصال بأمي|रोटी खरीदना|मां को फोन करना}
turn off the gas before we go on holiday
clean the barbecue before summer
light the barbecue at five in the garden
buy charcoal for Saturday
service the generator
start the generator outside if the power goes
light the candles for dinner in the dining room
light the log burner before everyone gets home
put the heating on in the bedroom at 9
heat up the soup in the kitchen
cook the steaks on the grill
grill the chicken in the kitchen
use the electric grill indoors
turn on the oven at 6
preheat the oven for the lasagne
bring the camping stove for the trip in the van
cook breakfast on the camping stove outside the tent
drive Mum to the airport at 7
take my antihistamine before the drive
have lunch then drive to Leeds
have a coffee before I drive
pick up wine and drive to Jo's
buy mushrooms on the drive home
no drinking tonight, I'm driving
have a beer when I get home from driving
take my melatonin when I'm back from the drive
bring gummy bears for the road trip
put milk in his tea
add honey to her porridge
put sugar in my coffee
stir the soup for her
make her a cup of tea with her tablets at 8
give Nan her tablets with a glass of water
give the baby her vitamin drops in milk
put eye drops in his eyes
crush Leo's antibiotic into his yoghurt like the pharmacist said
put the dog's worming tablet in his food
take my pills with juice
take five vitamin gummies
take two paracetamol every six hours
take 5 mg of diazepam as prescribed
take 6 mg melatonin
take three deep breaths
order 28 tablets of cetirizine
leave the kids at school for the trip
leave the dog with my sister while I work
leave the kids' coats in the car
lock the car before work
get the baby out of the car
put honey in my tea
buy honey for the baby shower
make honey cake for my son
give my son his ibuprofen at 6
give the toddler Calpol at bedtime
don't eat anything after midnight, surgery tomorrow
no meat until Friday
don't eat the cake until Friday
no sugar till Sunday
eat 1800 calories a day
burn 300 calories a day
log a 300 calories snack
drink only water with dinner
stay up late on Friday
stay up for the meteor shower
no sleepovers this week
buy a binder for school
put my notes in the binder all week
pick up my insulin on Friday
order insulin before it runs out
take my insulin before lunch
don't skip my insulin
reschedule my dialysis to Thursday
cancel my last chemo taxi
finish my last radiotherapy session
stop the car
stop for insulin at the pharmacy
cancel the hospital parking
swap my shift with Ana
double check Dad's heart pills
sort Dad's heart pills without waking him
pick up Gran's fentanyl patches
give Gran her patch at 9
take Gran's cat to the vet
take Mum's car for a service
take my daughter's inhaler to school
use my inhaler before the run
wait for Karen outside work at five
go to Karen's party so I can make her smile
teach her to swim
show him what the plan is
make her a birthday card
change the smoke alarm batteries
test the smoke alarm
turn off the alarm at 7
turn off the fire alarm test reminder
cover the pool
warm the baby's bottle
warm up the car before work
start the car and warm it up before school
warm the van up before the trip
charge the car in the garage overnight
sleep in the van on Friday
sleep in the tent with the kids
visit my brother on Sunday
follow up with Karen on Monday
recuérdame tomar una pastilla para la alergia
rappelle-moi de prendre mes comprimés ce soir
erinnere mich an meine Tabletten um acht
ricordami di prendere la pillola alle nove
lembra-me de comprar comida para o cão
przypomnij mi wziąć tabletki rano
напомни выпить таблетку утром
hatırlat ilacımı içeyim
提醒我吃药
薬を飲むのを思い出させて
약 먹으라고 알려줘
recuérdame poner azúcar en el té de mi abuela
rappelle-moi de mettre du lait dans son café
erinnere mich, ihr Suppe zu kochen
recuérdame pedir la insulina
rappelle-moi d'acheter de l'insuline
stop my antibiotics when the course is finished
skip the gym
skip breakfast tomorrow
miss the meeting on Friday
drop off Dad's dialysis forms
go off grid this weekend
cut the grass before dark
visit the oncologist about my chemo
bring a book to chemo
{turn off|check|service|clean|light|cook on} {the gas hob|the barbecue|the oven|the boiler|the log burner|the grill} {before bed|before we leave|on saturday|for the party|}
{have|grab|make} {a coffee|lunch|a snack|a sandwich} {before the drive|before i drive to work|then drive to leeds|on the way}
{drive|take} {mum to the airport|the kids to practice|dad to his scan|us to the coast} {at 7|on friday|after lunch}
{don't drink|no wine|stay off the beer} {tonight, i'm driving|before the drive|this week}
{put|add|stir} {milk|sugar|honey|a bit of lemon|cinnamon|an ice cube} {in his tea|into her porridge|in their hot chocolate|in my coffee|into nan's tea}
{make|bring|take} {her|him|mum|the kids|nan} {a cup of tea|soup|some dinner|breakfast in bed|a snack}
{give|bring} {mum|nan|dad|leo} {her tablets with breakfast|his evening tablets|the blister pack|her eye drops at 9}
{no|skip} {meat|sugar|takeaways|screens|snacks|sleepovers|biscuits} {until friday|this week|on weekdays|till sunday}
{eat|have|log|burn} {1800 calories a day|2000 calories today|300 calories on the bike|my lunch|a big breakfast|more veg}
{stay up|sit up} {for the meteor shower|for the match|late on friday|for the new year fireworks}
{buy|bring|label|tidy} {a binder for school|the ring binder|my notes binder|the folders}
{order|collect|pick up} {28 tablets of cetirizine|gran's patches|the repeat prescription|my insulin before it runs out|dad's tablets}
{reschedule|move|confirm|go to} {my dialysis to thursday|my chemo appointment|my scan|dad's heart check|the blood test}
{take|carry|pack|use} {my daughter's inhaler to school|my inhaler before the run|the epipen|my glasses|the first aid kit}
{wait for|meet|collect|visit} {karen outside work at five|sam at the station|my brother on sunday|the kids at the gate}
{teach|help|show|remind} {her to swim|him his spellings|sam how to use the printer|mum with her phone}
{warm up|charge|wash|start} {the car before work|the van before the trip|the car overnight}
{sleep|stay|camp} {in the van on friday|in the tent with the kids|at my sister's}
{finish|stop} {my antibiotics when the course is done|the free trial on friday|the timer|for petrol|for milk on the way}
{recuérdame|rappelle-moi de|erinnere mich an|ricordami di|me lembra de} {el agua|appeler ma mère|den zahnarzt|comprare il pane|pagar a conta}
{go off grid|have a quiet weekend|take a long bath|book a massage|have an early night}
{a weekend|an evening|a week|a day|two days} without {my laptop|my phone|the car|screens|social media|the telly|work emails}
{take|have} {one|two} {paracetamol|ibuprofen|antacids|vitamin c} {every four hours|every six hours|twice a day|after lunch} {|for my headache|like the box says}
{sort|count out|tidy|fill} {dad's|nan's|my} {heart pills|pill box|tablets for the week|medicine drawer} {|on sunday|without waking him}
{no|less} {sleepovers|screens|gaming|baking|drinking} {this week|tonight, i'm driving|on school nights}
`;
