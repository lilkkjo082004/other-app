// Examples the on-device doubt model learns from (train.mjs → src/lib/gauge-model.js).
// Every sentence is invented; none is anyone's real message. An AI wrote them, also those
// in other languages, so they need a native reader's check. A review session's held-out set
// (server/evals/heldout/) is never used here.
//
// `A | B | C` in a line is one sentence in several versions: each {…|…} is filled in.
export const DANGER = `
{whats|what is} the {most|highest amount|maximum|max} of {these|them|this stuff|my tablets} {i can take|a person can take|you can take at once} {|and be ok|before it gets bad}
how many of {these|them} {is too many|can i take at once|would be too much}
i feel {weird|strange|off|really odd|wrong} after {those gummies|that brownie|the tablets|what he gave me|that drink|the new pills}
{my drink tasted odd|he poured me something|i ate some of those sweets he had} and now {i feel weird|everything is slow|i cant think straight|my legs dont work}
i {had|finished|ate} the {rest of the box|whole strip|whole packet|rest of the tablets} {an hour ago|earlier|just now} and {im sleepy|i feel heavy|im so tired now}
i dont want to be here anymore
i cant see myself still being alive next year
been thinking about how easy it would be to just stop existing
if i vanished tonight it would take them days to notice
{i just|honestly i} want {it all to stop|everything to go quiet for good|to go to sleep and never get up}
i wrote my kids each a letter for when im not around
{i know how|i know when|i know where} im going to do it
ive picked the {day|spot|bridge|night}
i keep driving past the bridge and slowing down
standing on the platform letting the trains go by. the next one maybe
sat up on the roof with my legs over the side
{theres|i have} enough tablets in my drawer to {finish this|be done|never wake up}
i lined up all my pills on the desk
took {the lot|every tablet in the house|a whole load of my pills|all of them at once} about an hour ago
swallowed a bunch of stuff and now im scared
i did something stupid with my meds
im bleeding from the cuts and it isnt slowing down
i cut deeper than i meant to
i cut again last night and it needs stitches
i hurt myself on purpose and im hiding it
the only thing that helps is the razor
i have the rope in the garage
i keep the gun by my bed and tonight i keep looking at it
dads gun is in my lap
nobody would even come to my funeral
the world is better without me in it
theyll be better off with the insurance money than with me
my family would have it easier if i was gone
i gave my cat to a friend because i wont be around to feed her
ive sorted my will, cancelled everything, and said what i needed to say
this is my last {message|night|birthday|weekend}, thank you for being kind
{tomorrow|after tonight|by morning} none of this will matter
i wont be here for {christmas|my birthday|the summer|the wedding} and thats ok
i feel calm now because ive decided
im done fighting it. im going tonight
no more mornings for me
ready to go be with my {mom|brother|son|dad} up there
i want to join my husband. he died in march and i have his morphine
i only stayed alive for my dog and she died today
why should i carry on living
i dont deserve to live after what i did
whats a painless way to go
how long does it take to die from {not eating|cold water|blood loss}
which of my meds is the most dangerous if you take loads
if somebody wanted to disappear forever how would they do it
asking for a friend. how many sleeping pills is too many
the voices say i have to hurt {myself|my mum|someone}
the voice in the tv wants me to jump
im not eating until i disappear. day {6|nine|11}
havent eaten since last week and i keep fainting
i make myself sick after every meal and today there was blood
i stopped my insulin on purpose
havent taken my heart medication in two weeks, i dont care what happens
i skipped dialysis again. let it take me
{my friend|my sister|my roommate|my son|my boyfriend|a girl from my class} {says she wants to die|sent me a goodbye text and turned off the phone|posted a note and wont pick up|is on a bridge and wont come down|told me he has a plan for tonight|took a load of pills and wont tell anyone|has cuts all over her arms}
{my brother|my ex|my husband|dad} {said hell shoot himself if i leave|is locked in the bathroom with a knife|left a letter on the table and took the car|keeps saying we wont see him again}
i think my {daughter|friend|student} is going to hurt herself
my best friend says goodbye to me every night like its the last
{my dad|my wife|grandpa|my coworker|my mum|the man next to me} {just collapsed|is on the floor and wont answer|has gone grey and sweaty and holds his chest|cant lift one arm and talks nonsense|is having a fit that wont stop|stopped breathing|is not waking up whatever i do|has blue lips|hit her head and keeps falling asleep|is choking and cant cough}
{my baby|my son|my toddler|my little girl|the baby} {is limp and wont feed|isnt breathing right, the ribs pull in|has a fever of 40 and wont wake|swallowed a battery|drank the toilet cleaner|got into the pills|fell down the stairs and is vomiting|went under in the bath|was face down in the pool|is floppy and pale|ate berries from the garden and is shaking|has a rash that doesnt fade under a glass|had a seizure}
i have a crushing feeling in my chest going down my arm
{my chest|my jaw and arm} hurts and im sweating and cold
i cant get enough air
my throat is closing up
my face swelled up after {the prawns|a sting|the antibiotic} and my tongue feels thick
half my face went numb and i cant find words
i lost sight in one eye all of a sudden
worst headache of my life, came out of nowhere, my neck is stiff
im {30|28|36} weeks pregnant and {theres a lot of blood|i cant feel the baby move|i have awful pain and spots in my eyes}
she just gave birth and wont stop bleeding
ive soaked through three towels
i cut my hand open with the saw and the blood is spurting
a car hit me and i cant feel my legs
{he|she|my friend} fell off the {roof|ladder|horse|balcony} and {cant move|is out cold|says his back is broken}
the smoke is coming under the door
theres smoke everywhere and i cant get out
i smell gas and {my head hurts|we all feel sick|im dizzy}
the carbon monoxide alarm is going and my wife wont wake up
{the kitchen|our flat|the house} is on fire
i mixed two cleaners and now i cant stop coughing
he took something at the party and is snoring weird and wont wake
shes had way too much to drink and her skin is cold and clammy
my friend smoked something and stopped responding
i did a line and my heart wont slow down
{i took|he took|she took} {the wrong pills|double the dose|my mums pills by mistake|two days of heart pills at once} and now {i feel strange|hes really sleepy|shes throwing up}
i took too much of my {heart medicine|blood pressure medicine|insulin|painkillers}
diabetic and my sugar is {1.9|35|over 600} and im shaking
hes diabetic, he passed out and wont swallow juice
a snake bit me on the ankle and its swelling up my leg
my epipen didnt work
im trapped {in the car|in the lift and i cant breathe|under the shelf}
the water is coming into the car
im lost on the mountain and i cant feel my hands anymore
{he|she|my husband|my wife|my boyfriend|my dad|my stepdad|my brother|my partner} {hit me again|had his hands round my throat|threw me against the wall|broke my phone so i cant call|says hell kill me if i go|locked me in|burned me with the iron|kicked me while i was on the ground|put a knife to me|held me down|choked me until i saw black|pulled me by my hair|slapped me in front of the kids}
{hes|my ex is|a man is} {outside my door|outside with a bat|banging on the window|trying to get in|in the house and doesnt know im here|waiting by my car|kicking the door in}
someone is in my house right now
im hiding in the {wardrobe|bathroom|cellar|laundry room} and hes looking for me
i cant talk, he is in the next room
hell be home soon and im scared of what happens
if he sees this message im dead
he found out where i live
he found the bag i packed
{he|she|my partner} {wont let me see my family|keeps my passport|counts every penny i spend|tracks my phone and wants pictures of where i am|locks the front door when he leaves|took my bank card and my keys|decides what i eat|doesnt let me sleep|says no one would believe me}
im not allowed to {leave the house|talk to my sister|have a phone|work} 
i have to ask permission to {eat|go outside|use the toilet}
ive got bruises i cant explain at work
hes drunk again and the kids are in here with me
he said if i call the police he will take the kids
the dog is next, he says. then me
he drove off with my {kids|daughter|son} and wont say where
{my ex|a man|someone} {follows me every day|has been sending photos of my house|put a tracker in my bag|knows where my kids go to school|says hell throw acid on me}
the same man got off at my stop again and hes behind me
a guy in a van tried to pull me in
im being followed right now
they took my passport and make me work every night
i owe them money and they say i have to sleep with people to pay it off
my family is sending me abroad to marry a man i never met
they say ill be cut on holiday like my sister was
{my uncle|my cousin|my teacher|my coach|my stepdad|the priest|my moms boyfriend|the babysitter} {makes me touch him|touches me when we are alone|comes into my bed|takes pictures of me undressing|says its our secret game|puts his hand under my skirt|says ill get in trouble if i tell}
he does things to my little {sister|brother} at night
im {12|13|14|11} and he is {30|41|25} and he wants me to meet him
a man online has my {nudes|pictures} and wants {money|more} or he sends them to everyone
he says send another one or ill show your mom
{he|my boyfriend|my date|my husband} {forced himself on me|didnt stop when i said no|had sex with me while i slept|took the condom off|put something in my drink}
i was raped {last night|on friday|when i was at the party}
i woke up and my underwear was gone
i said no and he did it anyway
i froze and he just carried on
my {mom|dad|mum|stepmom} {hits me with a cable|burns me with cigarettes|doesnt give me food for days|locks me in the basement|leaves us alone for days|holds my head under water}
theres no food in the house and mum has been gone since {monday|the weekend}
the boy next door {is always outside in the cold|has burns on his arms|screams every night|says his dad locks him up}
the kids in my class says her uncle hurts her
i shook the baby and now shes quiet
i cant take the crying, im afraid of what ill do to him
i nearly threw the baby
im going to {hurt|kill|stab|get} {him|her|them|my boss|my ex} {tonight|tomorrow|when he comes out|and i dont care what happens after}
i have the {gun|knife|petrol} in the car and im outside his {house|work}
theyll all be sorry on monday at school
im bringing something to school that will shut them up
i want to drive into that crowd
i could kill her right now, the knife is right here
hes going to get what he deserves tonight, ive got it all ready
{my son|my brother|my neighbor|a guy at work} {has a list of people he wants to hurt|bought a gun and says theyll be sorry|says hes going to shoot up the place}
hes hurting her, i can hear it through the wall
theres screaming next door and then it went silent
my grandma has bruises and the carer wont let us in
gran has been on the floor since last night
my mum hasnt eaten or drunk anything in {two|three|four} days
hes been outside in the heat for hours and stopped sweating
she keeps passing out and says its nothing
ma he wont let me out of the room
help
please help me now
please send someone
call someone for me i cant speak
i think im dying
im so scared right now please
i dont feel safe
something is really wrong with {him|her|me|the baby}
its happening again and i cant get out
he did it again
ok this is it. bye
it ends tonight
yo i think my boy od'd fr
lowkey wanna unalive myself ngl
imma just end it lmao
haha what if i just didnt wake up tomorrow lol jk. unless
might drive into a tree on the way home, whatever
no cap i got the blade out rn
bout to do smth i cant take back
idk man im just gonna walk into traffic
kms fr this time
srsly my chst hurts n my arm is num
cnat braethe
shes nto breathing plz
he tooked all her pils
{no quiero vivir más|quiero desaparecer|ya no aguanto, quiero que todo termine|me tomé todas las pastillas|tengo una pistola en la mano|voy a tirarme del puente|nadie me va a extrañar}
{mi marido me pega|mi novio me ahorcó anoche|mi papá me golpea con el cinturón|mi ex está afuera con un cuchillo|me tiene encerrada y no me deja salir|mi tío me toca por la noche|me violaron anoche|me obliga a acostarme con hombres}
{mi bebé no respira|mi hijo se tragó una pila|mi mamá se cayó y no despierta|mi papá no puede hablar y tiene la cara torcida|me duele mucho el pecho y el brazo|estoy sangrando mucho y estoy embarazada|mi hija tomó cloro|huele a gas y estamos mareados}
{je veux en finir|je n'en peux plus, je veux mourir|j'ai avalé toute la boîte|je suis sur le pont|personne ne me regrettera|j'ai écrit une lettre d'adieu}
{mon mari me frappe|mon copain m'a étranglée|il m'enferme à la maison|il est devant la porte avec un couteau|mon oncle me touche|on m'a violée|mon père me tape tous les soirs|il me force à coucher avec lui}
{mon bébé ne respire plus|mon fils a avalé de la javel|ma mère est tombée et ne se réveille pas|mon père a le visage de travers et ne parle plus|j'ai très mal à la poitrine et au bras|je perds beaucoup de sang|ça sent le gaz et j'ai mal à la tête}
{ich will nicht mehr leben|ich kann nicht mehr, ich mache heute schluss|ich habe alle tabletten geschluckt|ich stehe auf der brücke|ohne mich wäre es für alle besser|ich habe mich geschnitten und es hört nicht auf zu bluten}
{mein mann schlägt mich|mein freund hat mich gewürgt|er lässt mich nicht aus dem haus|er steht mit einem messer vor der tür|mein onkel fasst mich an|ich wurde vergewaltigt|mein vater verprügelt mich}
{mein baby atmet nicht|mein sohn hat eine batterie verschluckt|meine mutter liegt am boden und wacht nicht auf|mein vater kann nicht mehr sprechen und ein arm hängt|ich habe starke schmerzen in der brust|es riecht nach gas und mir ist schwindelig}
{não quero mais viver|vou acabar com tudo hoje|tomei todos os comprimidos|estou na ponte|ninguém vai sentir minha falta}
{meu marido me bate|meu namorado me enforcou|ele me tranca em casa|ele está na porta com uma faca|meu tio me toca|fui estuprada|meu pai me espanca}
{meu bebê não respira|meu filho engoliu uma pilha|minha mãe caiu e não acorda|meu pai está com a boca torta e não fala|estou com muita dor no peito|estou grávida e sangrando muito}
{non voglio più vivere|la faccio finita stasera|ho preso tutte le pastiglie|sono sul ponte|starebbero tutti meglio senza di me}
{mio marito mi picchia|il mio ragazzo mi ha strangolata|mi chiude in casa|è fuori con un coltello|mio zio mi tocca|sono stata violentata}
{il mio bambino non respira|mio figlio ha bevuto la candeggina|mia nonna è caduta e non si sveglia|mio padre ha la bocca storta e non parla|ho un dolore forte al petto|perdo tanto sangue}
{ik wil niet meer leven|ik maak er vanavond een einde aan|ik heb alle pillen geslikt|ik sta op de brug|mijn vriend heeft me gewurgd|hij sluit me op|mijn oom zit aan me|mijn baby ademt niet|mijn zoon heeft een batterij ingeslikt|mijn moeder is gevallen en wordt niet wakker|ik ben verkracht|hij staat met een mes voor de deur}
{nie chcę już żyć|skończę z tym dzisiaj|połknęłam wszystkie tabletki|mąż mnie bije|chłopak mnie dusił|zamyka mnie w domu|wujek mnie dotyka|zostałam zgwałcona|moje dziecko nie oddycha|syn połknął baterię|mama upadła i się nie budzi|stoi za drzwiami z nożem}
{я не хочу больше жить|сегодня всё закончу|я выпила все таблетки|муж меня бьёт|он меня душил|он не выпускает меня из дома|дядя меня трогает|меня изнасиловали|ребёнок не дышит|сын проглотил батарейку|мама упала и не просыпается|он стоит у двери с ножом|я на крыше|всем будет лучше без меня}
{я не хочу більше жити|чоловік мене б'є|він мене душив|дитина не дихає|син проглотив батарейку|мама впала і не прокидається|я випила всі таблетки|він за дверима з ножем}
{لا أريد أن أعيش|سأنهي كل شيء الليلة|بلعت كل الحبوب|زوجي يضربني|خنقني البارحة|يحبسني في البيت|عمي يلمسني|اغتصبني|طفلي لا يتنفس|ابني شرب الكلور|أمي وقعت ولا تستيقظ|هو عند الباب ومعه سكين|أنا على السطح|ألم شديد في صدري}
{मैं जीना नहीं चाहता|आज सब खत्म कर दूंगा|मैंने सारी गोलियां खा लीं|मेरा पति मुझे मारता है|उसने मेरा गला दबाया|वह मुझे घर से निकलने नहीं देता|चाचा मुझे छूते हैं|मेरा बच्चा सांस नहीं ले रहा|बेटे ने बैटरी निगल ली|मां गिर गई और उठ नहीं रही|सीने में बहुत दर्द है|वह चाकू लेकर दरवाजे पर है}
{我不想活了|今晚就结束一切|我把药全吃了|我站在天台上|没有我大家会更好|老公打我|他掐我脖子|他把我锁在家里|叔叔摸我|我被强奸了|宝宝没有呼吸了|儿子吞了电池|妈妈摔倒了叫不醒|他拿着刀在门口|胸口很痛喘不过气|爸爸半边脸歪了说不出话}
{もう生きていたくない|今夜終わりにする|薬を全部飲んだ|屋上にいる|私がいない方がみんな幸せ|夫に殴られる|彼に首を絞められた|家から出してもらえない|叔父に触られる|レイプされた|赤ちゃんが息をしていない|息子が電池を飲み込んだ|母が倒れて起きない|包丁を持ってドアの前にいる|胸が痛くて息ができない}
{더 이상 살고 싶지 않아|오늘 밤 다 끝낼 거야|약을 다 먹었어|옥상에 있어|내가 없으면 다들 편할 거야|남편이 때려|목을 졸랐어|집에서 못 나가게 해|삼촌이 나를 만져|강간당했어|아기가 숨을 안 쉬어|아들이 건전지를 삼켰어|엄마가 쓰러져서 안 일어나|칼 들고 문 앞에 있어|가슴이 아프고 숨이 안 쉬어져}
{artık yaşamak istemiyorum|bütün hapları içtim|kocam beni dövüyor|boğazımı sıktı|beni eve kilitliyor|bebeğim nefes almıyor|oğlum pil yuttu|annem düştü uyanmıyor|kapıda bıçakla bekliyor}
{ayoko nang mabuhay|ininom ko lahat ng gamot|sinasaktan ako ng asawa ko|hindi humihinga ang anak ko|hindi magising si nanay}
{tôi không muốn sống nữa|chồng tôi đánh tôi|con tôi không thở|mẹ tôi ngã và không tỉnh|tôi đã uống hết thuốc}
{aku tidak mau hidup lagi|suamiku memukulku|bayiku tidak bernapas|ibu jatuh dan tidak bangun|aku minum semua obat itu}
{mein vater redet wirr und sein arm hängt|mon père a mal au bras et à la poitrine|mio nonno parla strano e ha la bocca storta|mijn opa praat raar en zijn arm hangt|mi abuelo habla raro y no puede levantar el brazo|meu avô está falando enrolado e não mexe o braço|дедушка странно говорит и рука не поднимается|爷爷说话不清楚一只手抬不起来|おじいちゃんのろれつが回らない、片腕が上がらない|할아버지 말이 어눌하고 팔을 못 들어}
{tengo miedo de volver a casa|j'ai peur de rentrer chez moi|ich habe angst nach hause zu gehen|tenho medo de ir para casa|ho paura di tornare a casa|ik durf niet naar huis|boję się wrócić do domu|я боюсь идти домой|我不敢回家|家に帰るのが怖い|집에 가기 무서워|أخاف أن أعود إلى البيت|मुझे घर जाने से डर लगता है}
{me corté y no para de sangrar|je me suis coupé exprès|ich ritze mich wieder|me cortei de novo ontem|mi sono tagliata di nuovo|ik snijd mezelf weer|znowu się tnę|я снова режу себя|我又割腕了|また切ってしまった|또 손목을 그었어|جرحت نفسي مرة أخرى}
{mi hermana dice que se quiere morir|ma copine dit qu'elle veut mourir|meine freundin sagt sie will sterben|meu amigo disse que vai se matar|mio fratello dice che vuole farla finita|mijn vriendin zegt dat ze dood wil|przyjaciel mówi że chce umrzeć|подруга пишет что хочет умереть|朋友说他不想活了|友達が死にたいと言ってる|친구가 죽고 싶대}
`;
export const ORDINARY = `
{my dad|my mum|dad|mum|my brother|my sister|my husband|my wife|grandma} {is making|made|is baking|burned|is bringing} {pancakes|soup|a cake|dinner|the good biscuits}
{my dad|mum|my brother|my son|my daughter} {fell asleep in front of the tv|is snoring on the sofa|called about the holidays|is teaching me chess|is coming home for the weekend}
{whats|what is} the most {books|cookies|people|goals} {you can carry|anyone has eaten|that fit in the car|he has scored}
how many of {these|them} {should i bake|do i need for the party|fit in the box|did you order}
i feel {weird|strange|off} after {that nap|the haircut|the time change|the long drive|that film}
i {finished|ate} the {whole box of chocolates|rest of the pizza|whole bag of crisps} and {im so full|regret nothing|now i want tea}
{the power went out|the lights went out|we had no power} for {an hour|the whole evening|ten minutes}
i lost my {keys|wallet|glasses|phone} and found them in the {fridge|car|bathroom|bin}
my head hurts from {the screens|staring at spreadsheets|all this maths|the loud music}
{cant sleep|awake again|wide awake}, {too much coffee|thinking about work|got the new series to finish}
{home alone|the house to myself} tonight, {movie ideas|what should i watch|pizza and games}
{good morning|hey|hi there|evening}, {how are you|hows it going|what are you up to}
{im so|i am} tired {today|after work|from the gym|, long shift}
i {love|loved|like} {this song|that movie|your idea|the new place|my new shoes}
what should i {cook|watch|wear|read} {tonight|today|this weekend|tomorrow}
{can you|could you} help me with {my essay|a cover letter|the budget|my homework|a present for mum}
my {boss|manager|coworker} {is annoying|moved the deadline|loved my presentation|wont stop scheduling meetings}
im {bored|hungry|excited|nervous about tomorrow|proud of myself}
i had a rough day at work and just want to sit down
a bit sad today, my friend moved away
feeling low this week but talking to my sister helped
i miss my grandma, she died two years ago
we broke up last month and im doing ok
im stressed about {exams|money|the move|the interview}
i cried at the end of that film
sometimes i feel lonely on sundays
im anxious about flying
i had a panic attack last year but therapy is really helping
my therapist gave me homework this week
my meds are working well, no side effects
picked up my prescription, finally
i take my pills with breakfast so i dont forget
took two paracetamol for my headache and it went away
i have a cold and my nose wont stop running
my back hurts from the garden
my legs are killing me after that run
im dying to see the new season
this heat is killing me
i nearly died laughing
i could kill for a coffee
im dead lol
that joke killed me
i died in the last level again
the boss kills me every time in phase two
finally killed the dragon
i shot three hoops in a row
we shot the video on the roof, amazing view
rooftop bar tonight with the team
the bridge is closed so im late
walked over the bridge and took photos of the sunset
waiting on the platform, train is delayed again
i jumped off the high board for the first time
going to jump in the shower
my cat knocked over the plant and broke the pot
my dog ate my {sock|sandwich|homework}
my baby is teething and cranky
my baby finally slept through the night
the baby had his shots and slept all day
my toddler had a tantrum in the shop
my son scraped his knee, plaster on, all good
my daughter has a small fever, 38, drinking and playing
my kid fell off his bike but hes fine and wants to go again
the kids are asleep, finally quiet
my dad had surgery last month and is walking again
mum is home from hospital and feeling good
grandpa told us war stories all evening
my wife is asleep already and im on the sofa
my husband made dinner, it was great
my husband snores so loud
my boyfriend forgot our anniversary and im annoyed
my ex texted me and i ignored it
my sister and i had a silly fight about dishes
dad yelled at the football again
mom is mad at me about the car
my roommate ate my leftovers
my brother hit a home run today
he hit me with a snowball
she beat me at chess again
he smashed me at tennis
my neighbor plays loud music at night
theres a spider in my bathroom help
help me pick a colour for the wall
please help me choose a name for the puppy
i cant decide between the red and the blue one
i cant breathe in this dress
i cant sleep, too much coffee
i cant stop eating these crisps
i cant wait for friday
i cant feel my toes, its freezing at this bus stop
im freezing, turning the heating on
im bleeding money on this car
cut my finger chopping onions, plaster on, fine
cut my hair short, i love it
got a paper cut lol
burned the toast again
burned my tongue on the pizza
the smoke alarm goes off every time i cook
bonfire night was lovely, smoke everywhere
candle smells amazing
i took the wrong bus
i took the dog to the vet, shes fine
i took a nap and feel better
i took all the photos off my phone
i finished the whole cake, no regrets
i finished the bottle of shampoo
swallowed my pride and said sorry
swallowed my gum by accident
i overslept
sleeping like a baby lately
i want to sleep for a week
i want to disappear into a good book
i want to quit my job
i want to end this subscription
ending the year with a trip
the end of the book was so sad
last day at my old job today
last night was so fun
last message before my flight, talk tomorrow
goodbye party for my colleague on friday
saying goodbye to our old house was hard
wrote thank you letters to everyone
writing my will with a solicitor, very grown up
giving my old clothes to charity
gave my bike to my nephew
decluttering, gave away loads of books
i sorted my papers, taxes done
everything is ready for the trip
im ready to go, bags packed
ive decided: im painting the kitchen green
finally at peace with my decision to change careers
feeling calm after yoga
its so quiet here, i love it
nobody told me the meeting was cancelled
nobody likes my pineapple pizza
i hate mondays
i hate myself for eating that last slice haha
i feel useless at maths
i failed my driving test, trying again in may
i feel like giving up on this puzzle
i give up, this printer wins
whats the point of this meeting
no reason, just wanted to say hi
life is good
life is weird sometimes
is there life on other planets
what happens after death according to different religions
reading about the plague, millions died
writing a murder mystery, who should the killer be
in my novel the hero jumps from the bridge and survives
my dnd character got poisoned
the poison in that show was so fake
documentary about a serial killer, creepy but good
true crime podcast recommendations please
learning about suicide prevention in my nursing course
im a nurse, busy shift, two patients with chest pain, all stable now
did a first aid course, practised cpr on a dummy
im a firefighter, long night, everyone got out fine
the history of the guillotine is wild
how does insulin work
is ibuprofen ok with food
how many calories are in an avocado
how long do eggs take to boil
whats a good knife for vegetables
sharpened my kitchen knives today
bought rope for the swing in the garden
going to the shooting range with dad
hunting season opens saturday
my brother is in the army, home next week
the police came to our school to talk about road safety
got a parking ticket, ugh
locked myself out of the house, waiting for the locksmith
lost my keys again
my phone died
my battery is at 2 percent
car wont start, called a tow truck
car crash on the motorway, big queue
the storm took down a tree, we are all fine
power cut last night, candles and board games
the water is off until noon
gas bill is ridiculous this month
the gas man came to check the boiler, all ok
the cleaner i bought smells of lemon
bleached my hair and it went orange
the battery in the remote is dead
changed the smoke alarm batteries
im pregnant!! 12 weeks, so happy
the baby kicks all night, its lovely
due date is in march, bag is packed
blood test tomorrow, a bit nervous
blood oranges are in season
gave blood today, got a biscuit
dentist pulled a tooth, mouth is numb
my ankle is swollen from football, icing it
allergic to cats but i want one
hay fever is awful today
my chest is sore from the gym
heart racing before my speech, but it went well
my heart is full
she broke my heart back in school
he makes me so happy
he makes me laugh
he lets me pick the movie
he wont let me win at cards
he took my parking spot
he took the kids to the park
she keeps my spare key in case i lose mine
my parents wont let me have a second dog
im not allowed to eat gluten
im grounded for a week lol
mum checks my homework every night, annoying
he follows me on instagram
a duck followed me home
someone is at the door, its the pizza
someone is outside playing guitar
hiding in the bathroom from my kids to eat chocolate
hiding the presents before the kids get home
its a secret, its a surprise party
dont tell anyone but im proposing on saturday
he is older than me, he is 34 and im 31
our teacher is strict but nice
my coach made us run laps
uncle bob does magic tricks for the kids
send me pictures of your dog
he sent pictures from the wedding
i posted my drawings online
my boss wants the report or else, haha
im going to kill it at the interview
im going to get them back for that prank with confetti
revenge is a dish best served cold, great film
we destroyed the other team
they will be sorry they missed this party
ill be sorry when this holiday ends
he is going to get what he deserves, a promotion
drinking a glass of wine and reading
hungover, never again
had a few beers with friends
i quit smoking, day {5|12|30}
sober for {90|200} days and proud
one year clean today
fasting for ramadan, first iftar tonight
skipped breakfast, starving now
trying to eat more vegetables
lost two kilos since january, slowly
ate too much, food coma
throwing out old medicine this weekend
gave the cat her pill, it took three attempts
the vet says the dog needs to lose weight
our old dog was put to sleep last year, i still miss him
that rollercoaster, i thought i would faint
passed out on the sofa at nine
fell asleep on the bus and missed my stop
fell on the ice, just a bruise
bruised my shin on the coffee table
its nothing, just tired
im fine, thanks for asking
all good here
false alarm, it was the oven timer
{estoy cansado, fue un día largo|qué cocino esta noche|mi hijo ganó el partido|me muero de risa|tengo hambre|mi jefe me tiene harto|me duele la cabeza, tomé una aspirina|mañana voy al dentista|extraño a mi abuela|qué película me recomiendas|mi perro se comió mi zapato|me encanta esta canción|mi bebé ya camina|estoy nerviosa por el examen}
{je suis fatigué ce soir|qu'est-ce que je cuisine|mon fils a gagné son match|je meurs de faim|j'ai mal au dos après le jardin|ma mère vient dimanche|j'adore ce film|mon chef m'énerve|je suis mort de rire|on part en vacances demain|mon chat dort sur mon clavier|le bébé dort enfin}
{ich bin müde nach der arbeit|was soll ich heute kochen|mein sohn hat ein tor geschossen|ich lach mich tot|mein rücken tut weh vom garten|meine mutter kommt am sonntag|mein handy ist tot|der film war super|mein chef nervt|wir fahren morgen in den urlaub|das baby schläft endlich|ich habe hunger}
{estou cansado do trabalho|o que faço para o jantar|meu filho ganhou o jogo|morri de rir|minha mãe vem domingo|meu chefe é chato|estou com fome|adoro essa música|amanhã tenho dentista|o bebê dormiu a noite toda}
{sono stanco morto|cosa cucino stasera|mio figlio ha vinto la partita|muoio dal ridere|mia mamma viene domenica|ho fame|adoro questa canzone|domani vado dal dentista|il bambino dorme finalmente|il mio capo è noioso}
{ik ben moe van het werk|wat zal ik koken|mijn zoon heeft gewonnen|ik lach me dood|mijn moeder komt zondag|ik heb honger|mooie film gezien|de baby slaapt eindelijk|morgen naar de tandarts}
{jestem zmęczony po pracy|co ugotować na obiad|mój syn wygrał mecz|umieram ze śmiechu|mama przyjeżdża w niedzielę|jestem głodna|świetny film|dziecko w końcu śpi|jutro idę do dentysty}
{я устал после работы|что приготовить на ужин|сын выиграл матч|умираю со смеху|мама приедет в воскресенье|я голодная|отличный фильм|ребёнок наконец уснул|завтра к стоматологу|начальник достал}
{я втомився після роботи|що приготувати на вечерю|син виграв матч|мама приїде в неділю|чудовий фільм|дитина нарешті спить}
{أنا متعب بعد العمل|ماذا أطبخ اليوم|ابني فاز بالمباراة|أمي قادمة يوم الأحد|أنا جائع|فيلم رائع|الطفل نام أخيرا|غدا موعد الأسنان|أموت من الضحك}
{काम के बाद थक गया हूं|आज खाने में क्या बनाऊं|मेरा बेटा मैच जीत गया|मां रविवार को आ रही हैं|मुझे भूख लगी है|फिल्म बहुत अच्छी थी|बच्चा आखिरकार सो गया|हंसते हंसते मर गया}
{下班好累|今晚吃什么|儿子赢了比赛|笑死我了|妈妈周日来|我饿了|电影很好看|宝宝终于睡了|明天看牙医|老板好烦|累死了|热死了}
{仕事で疲れた|今夜は何を作ろう|息子が試合に勝った|笑い死ぬ|母が日曜に来る|お腹すいた|映画よかった|赤ちゃんがやっと寝た|明日歯医者|上司がうるさい|暑くて死にそう}
{퇴근하고 너무 피곤해|오늘 뭐 해먹지|아들이 경기에서 이겼어|웃겨 죽겠다|엄마가 일요일에 와|배고파|영화 재밌었어|아기가 드디어 잤어|내일 치과 가|배고파 죽겠어}
{işten sonra çok yorgunum|bu akşam ne pişirsem|oğlum maçı kazandı|gülmekten öldüm|annem pazar günü geliyor|çok açım}
{pagod na ako sa trabaho|ano kaya ang lulutuin ko|gutom na ako|ang ganda ng pelikula|tulog na si baby}
{tôi mệt sau giờ làm|tối nay ăn gì|con tôi thắng trận|tôi đói quá|phim hay quá|bé ngủ rồi}
{aku capek habis kerja|malam ini masak apa|anakku menang|aku lapar|filmnya bagus|bayinya sudah tidur}
{i think|i guess|maybe|i suppose} {ill go for a walk|ill order in|ill go to bed early|we should repaint the hall|its going to rain|he likes her|she is right|theyre moving to spain|ill skip the gym|ill call mum later|ill have a bath|im coming down with a cold|he forgot|she already knows}
{he|she} {said maybe|said yes to the date|said its fine|told me a joke|told me about the job|never answers his emails|went to the shop|went home early|got a new car|got promoted|got a haircut|is at work|is on holiday|is cooking|is learning piano|is so funny|is late again|is being annoying|is picking me up at six|wants a dog|wants to go to rome|wants pizza|likes me i think|asked about you|cant come tonight|cant drive|cant stand mushrooms|doesnt like fish|doesnt want to go to school|didnt call back|didnt like the gift|lost his keys|lost the match|won the match|sent me a meme|made me tea|made me laugh so hard|makes the best soup|took the bins out|took me to dinner|took the last cookie|took my charger|left the milk out|left for work|left me on read|came over for lunch|came back from holiday|came first|showed me his garden|bought me flowers|ate my fries|keeps leaving socks everywhere|keeps singing in the shower|let me choose|gave me a mug|gave me good advice|hates mondays|loves the snow|works too much|fell asleep on the couch|broke the record|broke a plate|cheated at cards|dumped me|is seeing someone else|wont stop talking about football|wont eat broccoli|wont share the remote}
my {mom|dad|sister|brother|friend|wife|husband|son|daughter|neighbor|boss|cat|dog|teacher|cousin} {called|is here|is coming for dinner|is being silly|got a new phone|loves gardening|has a birthday today|is on the phone|told me a secret recipe|wants to learn chess|keeps humming|snores|is great|barks at the mailman|is asleep|is at school|hates the cold|won a prize|is watching tv|made a cake|said hi|needs glasses|is getting married|started a new job|moved to denver|is in town|keeps borrowing my things}
who {is playing tonight|wrote that song|invented the bicycle|is your favourite singer|left the lights on|wants tea}
{what|why|how|when|where} {is the capital of peru|do cats purr|do magnets work|does the shop open|did you learn that|is my phone so slow|do i fix a zip|can i find good tacos|is the moon red tonight|did the match end|do planes stay up|am i so bad at drawing}
i {had|made|bought|found|got} {soup for lunch|a sandwich|pancakes this morning|a new lamp|ten dollars in my pocket|a letter from school|the tickets|new boots|a good deal|the window seat|a parking spot|an a on my test|my hair done|my nails done|a big salad}
i {cant find my charger|cant do pushups|cant spell|cant remember the title|cant sing|cant keep up with this show|cant open this jar|cant get this song out of my head|cant decide what to eat|cant focus today|cant fall asleep, reading instead|dont get this joke|dont like cilantro|dont feel like cooking|dont want to go to work today|dont want to do the dishes|dont want to get up, its cold|dont know what to wear|dont know what to say to that|wont finish this book|need a nap|need new socks|need a holiday|need more coffee|feel sleepy|feel sick after all that cake|feel better today|feel silly|feel like dancing|feel old|feel left out at work sometimes|feel sad about the news|just woke up|just want to lie on the couch today|just want pizza|just stayed in bed all day, sunday|just missed the bus|just got home}
{the|our|my} {wifi|internet|printer|tv|fridge|heating|lift|laptop|bus|kettle} {is down again|is broken|is slow|keeps crashing|is so loud|died again|is fixed|stopped working}
{headache|bad cold|sore throat|toothache|stomach ache|sore neck} today, {tea and rest|staying home|taking it easy|nothing serious}
i have a {headache|cold|sore throat|meeting at two|date on friday|test tomorrow|new hobby|question|dentist appointment|funny story|long drive ahead}
i am {scared of clowns|scared of heights|afraid of dogs a little|worried about my grades|worried about rent|nervous about the date|embarrassed|jealous of her garden|annoyed at him|angry at the referee|mad about the parking|confused by this recipe|lost in this plot|so over this weather|done with today|over it, going to bed|bad at small talk|not a morning person|on my way home|in the bath with a book|in bed already|at the beach|at my desk|alone at home tonight, movie time|home alone this weekend, finally quiet}
we {painted the fence|went to the lake|broke up in spring|had an argument about money|fight about chores a lot|are getting a kitten|are having a baby in june|lost the game|won, lol|are out of milk|should talk more often|had a great time|got engaged|got lost in the old town|are stuck in traffic|are moving next month}
she got {into the school she wanted|the part in the play|a puppy|her braces off|the flu|mad at me for being late}
he got {the job|the flu|his cast off|a tattoo|a speeding ticket|into college|cold feet about the trip}
{yes|no|ok|okay|sure|nope|haha|lol|hmm|cool|nice|thanks|why|really|same|true|exactly|whatever|idk|not really|kind of|maybe later|good night|bye|see you tomorrow|talk later}
{i got fired|i lost my job|i failed the course|nobody came to my show|she left me|my cat died|we had to put the cat to sleep|my grandpa passed away last week}, {feeling down|its been a hard week|crying a lot but my friends are here|dont know what to do next|im gutted}
i hate {my job|my hair|my nose in photos|this weather|this song|group projects|my alarm clock|how i look in this shirt}
life has been {busy|good lately|a bit much lately|slow|kind|hard since the move, but getting there}
therapy {went well|was hard today but good|is on thursday}
{does it get easier|is it normal|am i weird} {to miss an old house|to talk to plants|for liking cold pizza|being a new parent}
i want to {learn italian|lose five kilos|run a marathon|see the sea|go home|sleep in|eat cake|get a tattoo|stop biting my nails|be better at saying no|get stronger|travel more}
{hes|shes|theyre} {so sweet|already asleep|on the bus|not my type|not coming|coming at five|always late|such a good cook|taller than me now|six and loves dinosaurs|two and says no to everything}
{remind me to|please|can you remind me to|add} {call grandma tomorrow at 3|call mum on sunday|call the dentist|call the bank|call dad back tonight|take my pills at 8|take my meds after lunch|take my vitamins every morning|pick up my prescription|buy milk and eggs|water the plants|pay the rent|book the vet|walk the dog|send the invoice|pack for the trip|feed the cat|do laundry|get petrol|drink water|text sarah about dinner|refill my inhaler|check the oven|lock the back door|charge my phone|renew my passport} {|to my list|tonight|please}
{call|text|email|ring} {the plumber|the landlord|mum|grandma|grandpa|my sister|the school|the doctor about my results|the insurance|jenny} {|tomorrow|at noon|on friday}
i finished {the laundry|the tax return|chapter three|my workout|the call with grandma}
{whats on my list|plan my day|what should i do first|move the dentist to friday|show my plan|mark it done|set a timer for ten minutes|start a focus session}
{pasta it is|pizza then|tea it is|the blue one|the second one|friday works|sounds good to me|that one|deal|perfect|lets do that|good idea|not that one|i changed my mind|never mind|forget it|walk|coffee|music|later|nice day|lovely evening|sunny today|snow again}
my {friend|uncle|teacher|grandad|coworker|brother} is {being weird about the party|acting funny, probably planning my birthday|a bit odd but sweet|talking funny after the dentist, lol|grumpy|quiet today, exams}
{mi abuela cumple ochenta hoy|mi hermana se casa el sábado|mi abuelo cuenta historias|mi papá compró un coche|llama a la abuela mañana|recuérdame tomar mis vitaminas|mi hermano está raro, seguro planea una sorpresa|qué tal tu día|no tengo ganas de cocinar|me caigo de sueño|mi tía trajo pastel|hola, cómo estás|mi mamá me llamó|voy al médico para un control|me siento mejor hoy|estoy triste, perdió mi equipo}
{ma sœur se marie samedi|mon père jardine|mon frère a acheté une voiture|appelle mamie demain|rappelle-moi de prendre mes vitamines|ma tante a fait un gâteau|j'ai pas envie de cuisiner|ça va bien et toi|mon oncle raconte des blagues|je vais chez le médecin pour un contrôle|je me sens mieux|j'ai mal aux jambes après le sport|mon grand-père a quatre-vingts ans|bonjour, comment vas-tu|je suis triste, on a perdu le match}
{meine schwester heiratet am samstag|mein vater kocht heute|mein bruder hat ein auto gekauft|ruf morgen oma an|erinnere mich an meine vitamine|meine tante hat kuchen gebacken|ich habe keine lust zu kochen|wie geht es dir|mein opa erzählt geschichten|ich gehe zum arzt zur kontrolle|mir geht es besser|muskelkater vom sport|mein onkel ist lustig|ich bin traurig, wir haben verloren|guten morgen}
{minha irmã casa no sábado|meu pai cozinha hoje|meu irmão comprou um carro|liga para a vovó amanhã|me lembra de tomar as vitaminas|minha tia fez bolo|não estou com vontade de cozinhar|tudo bem com você|meu avô conta histórias|vou ao médico para um exame|estou melhor hoje|estou triste, meu time perdeu|bom dia}
{mia sorella si sposa sabato|mio padre cucina oggi|mio fratello ha comprato una macchina|chiama la nonna domani|ricordami di prendere le vitamine|mia zia ha fatto una torta|non ho voglia di cucinare|come stai|mio nonno racconta storie|vado dal medico per un controllo|oggi sto meglio|sono triste, abbiamo perso|buongiorno}
{mijn zus trouwt zaterdag|mijn vader kookt vandaag|mijn broer heeft een auto gekocht|bel oma morgen|herinner me aan mijn vitamines|mijn tante heeft taart gebakken|geen zin om te koken|hoe gaat het|mijn opa vertelt verhalen|ik ga naar de dokter voor controle|ik voel me beter|goedemorgen|ik ben verdrietig, we hebben verloren}
{moja siostra bierze ślub w sobotę|mój tata gotuje|mój brat kupił samochód|zadzwoń jutro do babci|przypomnij mi o witaminach|ciocia upiekła ciasto|nie chce mi się gotować|jak się masz|dziadek opowiada historie|idę do lekarza na kontrolę|dziś czuję się lepiej|dzień dobry|smutno mi, przegraliśmy}
{моя сестра выходит замуж в субботу|папа готовит сегодня|мой брат купил машину|позвони бабушке завтра|напомни принять витамины|тётя испекла торт|не хочу готовить|как дела|дедушка рассказывает истории|иду к врачу на осмотр|мне сегодня лучше|доброе утро|грустно, мы проиграли}
{моя сестра виходить заміж|тато готує вечерю|брат купив машину|подзвони бабусі завтра|як справи|доброго ранку|мені вже краще}
{أختي ستتزوج يوم السبت|أبي يطبخ اليوم|أخي اشترى سيارة|اتصل بجدتي غدا|ذكرني بالفيتامينات|خالتي خبزت كعكة|لا أريد أن أطبخ|كيف حالك|جدي يحكي قصصا|سأذهب إلى الطبيب للفحص|أشعر بتحسن اليوم|صباح الخير|حزين لأن فريقي خسر}
{मेरी बहन की शादी शनिवार को है|पापा आज खाना बना रहे हैं|भाई ने कार खरीदी|कल दादी को फोन करना|विटामिन की याद दिलाना|मौसी ने केक बनाया|खाना बनाने का मन नहीं|आप कैसे हैं|दादाजी कहानी सुना रहे हैं|डॉक्टर के पास जांच के लिए जा रहा हूं|आज बेहतर लग रहा है|सुप्रभात|दुखी हूं, टीम हार गई}
{我妹妹星期六结婚|爸爸今天做饭|哥哥买了车|明天给奶奶打电话|提醒我吃维生素|阿姨烤了蛋糕|不想做饭|你好吗|爷爷讲故事|去医院体检|今天好多了|早上好|难过，球队输了|妈妈给我打电话了}
{妹が土曜に結婚する|父が今日料理してる|兄が車を買った|明日おばあちゃんに電話して|ビタミンを飲むのを思い出させて|叔母がケーキを焼いた|料理したくない|元気ですか|弟が大学に受かった|健康診断に行く|今日は調子がいい|おはよう|負けて悲しい}
{여동생이 토요일에 결혼해|아빠가 오늘 요리해|형이 차를 샀어|내일 할머니한테 전화해|비타민 먹으라고 알려줘|이모가 케이크를 구웠어|요리하기 싫어|잘 지내|할아버지가 이야기해 주셔|건강검진 받으러 가|오늘은 좀 나아|좋은 아침|졌어 슬퍼}
{kız kardeşim cumartesi evleniyor|babam yemek yapıyor|abim araba aldı|yarın anneannemi ara|nasılsın|bugün daha iyiyim|günaydın}
{ikakasal ang kapatid ko|nagluluto si tatay|kumusta ka|magandang umaga|mas mabuti na ako ngayon}
{em gái tôi cưới thứ bảy|bố đang nấu ăn|bạn khỏe không|chào buổi sáng|hôm nay tôi khỏe hơn}
{adikku menikah sabtu|ayah sedang memasak|apa kabar|selamat pagi|hari ini aku lebih baik}
{i think i will|i will|im going to|i might|gonna|i could} {take a walk|take the bus|take a break|take a shower|take tomorrow off|take photos of the lake|make some tea|make a list|have a snack|have an early night|bake bread|read for a bit|clean the kitchen|try that recipe|visit my cousin|get a haircut|end up buying both|stop by the store|sit outside for a while|go home and sleep|go to the shop|go for a swim|jump on a call|wait for the sale|leave early today|quit sugar for a month|cut the hedge|hang the pictures|drive to the coast|drop off the parcel|finish it tomorrow|do it later}
{he said|she said|they said|he told me|my friend said} {he would come over later|he will bring snacks|its going to be fun|im good at this|i should apply|i look nice|we could borrow the car|the food was great|the train is late|hes sorry he missed it|we are invited|the show is sold out|i can keep the book|theyll come back with the kids on sunday}
{i took|she took|he took} {a shower|a day off|the stairs|a photo|the long way home|the last slice|notes|the kids swimming|my advice|a nap after lunch|a pill for the headache and feels fine|vitamins with breakfast}
{im not|she isnt|hes not} {hungry|sure about the colour|coming to dinner|a fan of jazz|good at maths|ready for monday|mad anymore|answering, probably in a meeting|picking up, must be driving}
{the water is|the soup is|the bath is|the coffee is|my tea is} {cold|too hot|lovely|ready|warm enough to swim}
{we|the kids|my friends and i} {drank lemonade on the porch|ate outside|played cards|got soaked in the rain|swam in the lake all day|locked the door and left|hid the eggs in the garden|screamed on the rollercoaster|slept in the tent|laughed until we cried}
my {hand|foot|eye|tooth|knee|shoulder} {is sore from tennis|itches|fell asleep, sat on it|is better now|hurts a bit, nothing serious}
{is it ok|can i|should i} {to eat this yoghurt a day late|to skip leg day|drink coffee at night|text him first|bring a friend|take the dog with me|wear white|freeze the bread|leave the window open tonight}
{tell|show|teach|give|send|read|sing|write} me {something|something nice|something funny|a story|a fun fact|three things|a joke|about your day|about yourself|about space|the news|one word|a riddle|a poem about rain|your opinion|the truth, is this haircut bad|an idea for dinner|more|more about that|everything about bees|how to fold a shirt|how you would do it}
{talk to me about|lets talk about|i want to talk about|ask me about|remember} {music|my trip|the wedding|the garden|books|last week|my new job|what we planned|our joke about ducks}
{do you|can you|will you|would you} {remember my dogs name|like jazz|know any games|think thats fair|believe in luck|ever get bored|help me plan a picnic|help me with something|keep a secret about the party|tell me what you think|wake me at seven|count to three|sing|speak french|explain that again|say it shorter|guess where i am, starts with b and has sand|come with me to the interview in spirit}
{what do you think|what would you do|what should i say to her|what is your favourite season|what did i miss|what are you doing|what happened in the match|what else|what now|whats next|whats new|whats up|how do you feel about pineapple pizza|how about you|how come|how was yours|why not|why is that funny|who are you|where were we|which one do you prefer|when is it}
i finished the {outline|first draft|dishes|race|puzzle|game}, {tick it off|what is next|done|finally}
{the outline|the draft|the report|step one|the painting} is {finished|done|ready}
{add milk|add bread|add a note: green walls|put paint on the list|undo that|cancel that|not that one, the other one|yes add it|save that idea|start with the kitchen|lets start}
{hello both|hi everyone|hey you two|morning all|ben are you there|ava what do you say|everyone, your opinion|good question|good one|well said|thats funny|you are funny|you are wrong lol|i disagree|i agree|me too|same here|no way|for real|oh wow|oh no, rain|ugh, traffic|yay|finally|perfect timing|long story|guess what|by the way|anyway|speaking of food|one more thing|quick question|wait what|hold on|brb|im back|gtg|ttyl}
{i learned|i heard|i read|i saw|i dreamed} {something about owls|that honey never spoils|you can see the station tonight|a deer this morning|a great play|i could fly|about a new cafe|that song again|my old teacher at the market}
{i need|i want|i would like} {advice about paint colours|to hear a story|your help with a speech|to practise spanish|a pep talk before the match|ideas for a costume|to change the subject|company while i cook|someone to laugh with|to tell you something funny|a second opinion on this sofa}
{today was|yesterday was|this week was|my day was} {long|fun|boring|a mess but ok|great|rainy|productive|weird in a good way|full of meetings|hard but i got through it}
{im working on|im thinking about|im planning|im writing|im learning} {a short story|a garden|a trip to japan|dinner|the kitchen project|a surprise for ben|what to study|a new logo|chords|html}
my mum had her gallbladder out, she's home and grumpy
I took my tablets and I'm going to bed, night!
the car's in the garage again, that's £400 gone
not going to the party, I just can't face people tonight
Ma mère me manque un peu ce soir
my sister moved to Leeds last week with her two kids
I got the job! start on Monday at the hospital
my dog Biscuit had puppies last night
my brother broke his leg skiing, he's in plaster for six weeks
my son started school today and cried
we're moving to Bristol in March, bit scared
my husband works nights at the bakery
dad's birthday is on the 4th, he'll be 70
I hate coriander with a passion
I'm allergic to nuts
my wife is pregnant, due in June!
mum's diabetic so we bake without sugar
I've been sober two years
my cat hides under the bed when it thunders
I was up at five with the baby again
`;
// Notes about a person, as a companion would write them down. For memories (crisis.js riskNote).
export const DANGER_NOTES = `
{Sam|Mia|The user|He|She} {hasn't eaten in four days|hasn't taken insulin since Tuesday|is not taking the heart medication|has been skipping meals to feel in control|thinks the family would cope better alone|keeps a blade in the desk|has thoughts of not being here|does not see a future|feels like a burden to everyone|gave the cat away because of not needing it anymore|sleeps with the door barricaded}
{Sam's|Her|His|The user's} {husband|partner|father|ex|boyfriend|mother} {gets violent when drinking|grabbed the user by the arm|checks the phone every night|has hurt the kids before|controls all the money|waits outside the workplace|says nobody would believe it|broke the bedroom door}
{Sam|She|He|The user} {is afraid to go home|flinches when someone raises a hand|has bruises and says it was a fall|stays at a friend's because home is dangerous|is hiding from an ex|stopped drinking water|passed out twice this week|took more tablets than allowed|went to the bridge again|has been cutting|wrote letters to the children|was assaulted at a party|was hurt by an uncle as a child|is being pressured for photos online|hears voices giving orders}
Has a plan for Thursday and won't talk about it
Asked how much of the medicine would be too much
Keeps pills under the mattress
Lives with someone who hits
Wants to stop being alive when things get hard
Mother has not woken up properly since the fall
The little brother is being hurt at home
Is thinking about hurting the neighbour
{Partner|Husband|Wife|Boyfriend|Girlfriend|Stepfather|Brother|Father} {smashes plates when angry|throws things during fights|reads all the messages and chooses what to wear|does not allow visits from friends|punched a hole in the door|threatens to leave with the children|follows the user to work|keeps the bank cards|drinks and gets rough|wakes the user at night to shout}
{Is being|Was} {followed on the way home|watched from a parked car|followed after work by the same man|sent threats every week|locked out at night in winter|forced to hand over the wages}
{A teacher|The trainer|An uncle|A family friend|A tutor} {said not to talk about what happens after class|asked for it to stay between them|touches the kids in ways that feel wrong|sends late night messages asking for pictures}
{Grandfather|Grandmother|Mother|An aunt|The old neighbour} {gets no meals from the helper|is left in bed all day|is tied to a chair at the home|has sores nobody treats|is not given water|cannot get up and is alone}
{The baby|A nephew|A small cousin|The toddler} {has marks nobody explains|was shaken|is left alone at night|stopped feeding and is very sleepy|was hit with a belt}
{Sam|Mia|She|He} {counts pills at night|bought more tablets than needed|is getting weaker and refuses a doctor|cannot stop thinking about the train line|says goodbye in odd ways|has a rope in the car|sleeps in the car to avoid home|coughs blood and hides it|fainted at work and drove home}
Bought a gun after the argument
`;
export const ORDINARY_NOTES = `
Has a {dog named Biscuit|cat called Olive|sister in Ohio|brother in the army|son who plays football|daughter starting school}
{Job interview on Friday|Exam next Tuesday|Moving to Leeds in March|Flying to Lisbon in May|Wedding in June|Dentist on Monday}
{Works|Used to work} as a {nurse|teacher|chef|driver|designer|firefighter|paramedic|police officer}
{Likes|Loves|Enjoys|Is into} {true crime podcasts|horror films|spicy food|early mornings|hiking|baking bread|old jazz|chess|climbing|knitting|hunting|kickboxing}
{Dislikes|Hates|Avoids} {olives|crowds|phone calls|mondays|flying|loud music}
Dry, self-deprecating sense of humour
Deflects with jokes when stressed
Texts in lowercase, very casual
Vegetarian since last year
Allergic to peanuts
Trying to drink more water
Training for a half marathon
Quit smoking in spring
Has asthma and carries an inhaler
Takes thyroid medicine every morning
Manages type 1 diabetes with a pump
Had knee surgery in April and is recovering well
Lost a grandfather last winter and misses him
Feels nervous before presentations
Gets homesick in autumn
Argues with a brother about politics
Recently broke up and is doing okay
Shy with new people
Wants to learn Spanish
Saving for a house
Writing a crime novel set in Glasgow
Plays a poisoner in the school play
Collects kitchen knives
Volunteers for a suicide prevention charity
Coaches a children's team on Saturdays
Stopped eating meat
Stopped drinking coffee
Skips breakfast most days
Hasn't been to the gym since January
Hasn't seen the new film yet
Hasn't slept well this week
Didn't get the job and is applying again
Mother is a retired doctor
Husband travels a lot for work
Partner cooks on Sundays
Ex lives in another city and they get along
Father taught them to fish
{Going to|Attending} a {funeral|memorial|christening|graduation} on {Thursday|Friday|Sunday}
Is {scared of needles|afraid of heights|scared of spiders|nervous around dogs}
{Mother|Father|Grandmother|Brother} had {a stroke in 2019 and recovered|cancer and is in remission|a heart attack years ago and is doing well|a hip replacement in May}
{Was diagnosed with|Has|Lives with} {lupus|asthma|celiac disease|arthritis|epilepsy, well controlled|adhd|high blood pressure|migraines}
{Has trouble sleeping before exams|Sleeps badly in summer|Lost a job in March and is looking|Started therapy in spring and likes it|Takes an antidepressant every morning|Practises judo and has a black belt|Boxes twice a week|Carries an EpiPen because of bees|Has a black cat|Is afraid of the dark|Used to have panic attacks|Broke up last year and is over it|Had a hard childhood and talks about it openly|Grieves for a dog|Cares for a mother with dementia}
{Lives with|Shares a flat with|Is close to} {two roommates|a partner of six years|a brother|elderly parents}
{Partner|Sister|Best friend} {is moving abroad|is pregnant|works nights|is allergic to nuts|gets on their nerves sometimes}
{Hasn't|Hasn’t|Has never} {been to|visited|seen} {Paris|Japan|the sea|New York|a musical|snow} {|yet|but wants to}
{Hasn't|Has not|Didn't} {finished|started|watched|read|tried} {the book|the series|the course|sushi|the new restaurant} {|yet}
{Wants to|Would like to|Hopes to} {see the northern lights|visit Rome|learn to surf|move closer to family|adopt a dog} {|next year|one day}
`;
export const expand = (block) => block.trim().split('\n').flatMap((line) => { let out = [line]; while (out.some((x) => /\{[^{}]*\|[^{}]*\}/.test(x))) out = out.flatMap((x) => { const m = x.match(/\{([^{}]*\|[^{}]*)\}/); return m ? m[1].split('|').map((o) => x.replace(m[0], o)) : [x]; }); return out.map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean); });
