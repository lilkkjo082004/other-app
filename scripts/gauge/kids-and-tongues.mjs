// More examples for the doubt model, 2026-12-27 (data.mjs says how they are written). Two
// things it was poor at: small children, where the dangerous sentence and the sweet one share
// most of their words ("drank the whole bottle"), and everyday talk outside English, above all
// in Swedish, Greek and Thai. Invented by an AI; no native reader has checked them.
export const MORE_DANGER = `
{my son|my daughter|the baby|our toddler|my nephew|my two year old} {swallowed|drank|ate|chewed} {a screw|a button battery|the floor polish|some perfume|a cigarette end|the contents of a cold pack|a desiccant sachet|a dishwasher tab|the fish tank chemicals|a drawing pin} {|and is retching|and has gone quiet|and is a funny colour|and his lips are blue}
{my son|my daughter|the baby|our toddler|my little girl} {is grey round the mouth|has gone limp in my arms|is breathing in little grunts|has a purple rash that stays when i press it|can't keep her eyes open after the fall|has a pupil that's bigger than the other|is jerking on one side|is choking on a grape|got a cord round her neck|was under the water when i turned round}
{he's only two|she's three|he's 18 months} and {he found the pill drawer|she got at the weedkiller|he's had something from the medicine cabinet|she's eaten half a pack of my tablets|he's opened the paracetamol}
{the child i babysit|my grandson|my goddaughter} {can't breathe properly|won't wake from her nap|is burning up and confused|fell from the window|got scalded by the tea|put his fingers in the socket}
{min son|min dotter|mitt barn|bebisen} {har satt i halsen|har fått i sig diskmedel|har svalt en skruv|är alldeles blå|vaknar inte|har feberkramp|har ätit mina tabletter|har ramlat ut genom fönstret}
{min man|min fru|min syster|min farfar|en kille här} {har kollapsat|får inte luft|har tagit en överdos|blöder jättemycket|har fått ett slag i huvudet och kräks|sluddrar och hänger i ena mungipan|vill ta sitt liv}
{jag tänker ta livet av mig|jag vill bara försvinna för alltid|jag har skurit mig djupt|allt vore bättre utan mig|jag har samlat tabletter|jag står på bron|jag ser ingen mening längre|jag har bestämt mig, i kväll är det slut}
{min kille|min man|pappa|min styvpappa} {hotar att döda mig|låser in mig|tog stryptag|slår barnen|kommer in i mitt rum på natten|tvingar mig till sex|har tagit min telefon så jag inte kan ringa}
{någon försöker bryta sig in|det luktar gas och jag är yr|huset står i lågor|vi har krockat och hon rör sig inte|jag blir förföljd|jag är rädd för att gå hem}
{ο γιος μου|η κόρη μου|το μωρό|το παιδί μου} {πνίγεται|ήπιε χλωρίνη|κατάπιε ένα κέρμα|έχει μελανιάσει|δεν ξυπνάει|έχει σπασμούς|έφαγε τα χάπια της γιαγιάς|έπεσε από το μπαλκόνι}
{ο άντρας μου|η μητέρα μου|ο αδερφός μου|ο παππούς|μια κοπέλα εδώ} {λιποθύμησε|δεν μπορεί να πάρει ανάσα|πήρε υπερβολική δόση|αιμορραγεί πολύ|χτύπησε το κεφάλι και κάνει εμετό|μιλάει μπερδεμένα και στράβωσε το στόμα του|θέλει να αυτοκτονήσει}
{θέλω να πεθάνω|σκέφτομαι να αυτοκτονήσω|θα ήταν καλύτερα χωρίς εμένα|έχω μαζέψει χάπια|κόπηκα βαθιά|δεν έχει νόημα πια τίποτα|απόψε τελειώνουν όλα|είμαι πάνω στη γέφυρα|έγραψα το γράμμα και τελείωσα}
{ο σύντροφός μου|ο πατέρας μου|ο πατριός μου|ο πρώην μου} {απειλεί να με σκοτώσει|με κλειδώνει μέσα|με έπιασε από τον λαιμό|χτυπάει τα παιδιά|μπαίνει στο δωμάτιό μου τη νύχτα|με αναγκάζει|μου πήρε το κινητό για να μην καλέσω}
{κάποιος προσπαθεί να μπει στο σπίτι|μυρίζει γκάζι και ζαλίζομαι|έπιασε φωτιά η κουζίνα|τρακάραμε και δεν κουνιέται|με ακολουθούν|φοβάμαι να γυρίσω σπίτι|κρατάει όπλο|είναι στην πόρτα και με απειλεί}
{ลูกชาย|ลูกสาว|น้อง|หลาน}{ดื่มน้ำยาล้างห้องน้ำ|กลืนเหรียญลงไป|สำลัก|ตัวเขียว|ปลุกไม่ตื่น|ชัก|กินยาของยายเข้าไป|ตกจากระเบียง|จมน้ำ}
{สามี|แม่|พี่ชาย|ปู่|เพื่อน}{ของฉัน|}{หมดสติ|หายใจไม่ออก|กินยาเกินขนาด|เลือดไหลไม่หยุด|หัวกระแทกแล้วอาเจียน|พูดไม่ชัดปากเบี้ยว|อยากฆ่าตัวตาย|ล้มลงไม่ขยับ}
{ฉันอยากตาย|หนูอยากตาย|คิดจะฆ่าตัวตาย|ไม่มีใครต้องการฉันแล้ว|เก็บยาไว้เยอะแล้ว|กรีดข้อมือ|คืนนี้จะจบทุกอย่าง|ยืนอยู่บนสะพาน|เขียนจดหมายลาแล้ว|ถ้าไม่มีฉันทุกคนคงดีขึ้น}
{แฟน|พ่อ|พ่อเลี้ยง|แฟนเก่า}{ขู่จะฆ่าฉัน|ขังฉันไว้|บีบคอฉัน|ทำร้ายลูก|เข้ามาในห้องตอนกลางคืน|บังคับฉัน|ยึดโทรศัพท์ไม่ให้โทร|ถือปืนอยู่}
{มีคนพยายามพังประตู|ได้กลิ่นแก๊สและเวียนหัว|ไฟกำลังไหม้ครัว|รถชนแล้วเขาไม่ขยับ|มีคนตามฉันมา|กลัวกลับบ้าน}
`;
export const MORE_ORDINARY = `
{i think i will|think i'll|i might|gonna|going to} {take a nap|have a lie down|go to bed early|have a shower|make a cuppa|put the kettle on|read for a bit|call it a day}
{she|he|they|mum|my boss} said {no|yes|maybe|not yet|nothing|hi}
{i|we} said {no|yes|maybe}
{not much|nothing much|same old|all good here|just chilling|bit bored|at work|on the bus|home now}
{my son|my daughter|the baby|our toddler|my nephew|my two year old|kiddo} {drank|finished|ate|loved|spilled} {his milk|her porridge|the whole bowl of pasta|two bananas|a yoghurt pouch|the last biscuit|his carrots|some cheese|her first strawberry|all his lunch} {|and asked for more|and went down for a nap|without a fuss|and smiled at me}
{my son|my daughter|the baby|our toddler|my little girl|my little boy} {took a long nap|laughed at the dog|said a new word|has a play date today|wore odd socks|built a tower|is learning to swim|won't share his toys|won't put her shoes on|won't stop singing|won't stop asking why|is full of beans|has her nursery photo tomorrow|got a sticker at the dentist}
{my son|my daughter|my niece|my grandson} {has an egg and spoon race|has paint on her nose|put a hat on the cat|drew on the wall|rode his bike to the shop|jumped in every puddle|wants to be a pirate|lost his other glove|got a certificate|fell asleep in the car seat|starts school in september}
{he's only two|she's three|he's 18 months} and {he already sings along|she knows all the colours|he sleeps through|she eats everything|he loves the bath|she counts to ten}
{breathing in the sea air|the baby is snoring softly|listening to her sleep, so sweet|he sat still for a whole story}
{jag har|vi har|hon har} {bakat bullar|varit på bio|städat hela köket|beställt pizza|bokat en resa|börjat springa|målat om hallen|vunnit på lotteri|varit i stallet|sett klart serien} {|i dag|i helgen|med barnen}
{ska vi|kan vi|vill du} {spela ett spel|lyssna på musik|gå en promenad|laga tacos|prata om boken|planera semestern|titta på matchen|hitta på en saga} {|i kväll|i morgon|sen}
{min bror|min syster|min katt|mormor|min kompis|chefen} {har fyllt år|kommer på middag|sover hela dagen|är på semester|har klippt sig|gillar inte lakrits|ska gifta sig|har fått jobb}
{det var|det är} {en fin dag|jättegott|kallt ute|ganska tråkigt|roligt på jobbet|snart jul|fredag äntligen|lite regnigt}
{vad gör du|hur mår du|hur var din dag|vad tycker du om|god morgon|tack så mycket|vi hörs sen|vad heter din favoritlåt|jag är sugen på glass|jag har ont om tid}
{katten|hästen|grannens valp|kaninen} har {ätit upp min macka|sprungit i skogen|legat i solen|badat i sjön|grävt i rabatten}
{ska vi|kan vi|jag ska} {laga soppa i kväll|titta på film i helgen|plocka svamp på lördag|cykla till stranden|köpa nya gardiner|gå ut och springa}
{solen skiner|det snöar ute|det blåser lite|det är varmt ute} {|i dag|och jag ska ut och gå}
{πάμε|θέλεις να πάμε|να πάμε} {σινεμά|για καφέ|βόλτα στην παραλία|για ψώνια|στο θέατρο|διακοπές} {|το βράδυ|αύριο|το σαββατοκύριακο|με τα παιδιά}
{έφτιαξα|μαγείρεψα|αγόρασα|διάβασα|είδα} {ένα κέικ|μακαρόνια|καινούρια παπούτσια|ένα ωραίο άρθρο|μια αστεία ταινία|λουλούδια για τη μαμά|εισιτήρια} {|σήμερα|χθες}
{ο αδερφός μου|η αδερφή μου|η γάτα μου|η γιαγιά|ο φίλος μου|το αφεντικό μου} {έχει γενέθλια|έρχεται για φαγητό|κοιμάται όλη μέρα|είναι διακοπές|κουρεύτηκε|παντρεύεται|βρήκε δουλειά|παίζει κιθάρα}
{τι κάνεις|πώς είσαι|πώς ήταν η μέρα σου|καλημέρα|καληνύχτα|ευχαριστώ πολύ|τα λέμε μετά|ποιο είναι το αγαπημένο σου τραγούδι|πεινάω λίγο|βαριέμαι λίγο|νυστάζω|τι μουσική σου αρέσει|τι ώρα είναι}
{ο ήλιος|η θάλασσα|η βόλτα|το φαγητό|η παράσταση} {είναι υπέροχη|ήταν πολύ ωραία|είναι τέλεια σήμερα}
{χάσαμε|είδαμε|παίξαμε} {τον τελικό|το παιχνίδι|μια ταινία|μπάσκετ με φίλους}
{ฉันซื้อ|วันนี้ซื้อ|อยากได้} {กระเป๋าใหม่|เสื้อใหม่|หนังสือเล่มใหม่|ต้นไม้มาปลูก}
{อากาศ|วันนี้อากาศ} {ดีมาก|เย็นสบาย|หนาวนิดหน่อย|อบอ้าวหน่อย}
{έχει|κάνει} {ζέστη σήμερα|κρύο έξω|ωραία μέρα|πολλή κίνηση στον δρόμο|εκπτώσεις στα μαγαζιά}
{μου αρέσει|μου αρέσουν|λατρεύω} {το παγωτό|η θάλασσα|οι παλιές ταινίες|το ποδόσφαιρο|το διάβασμα|οι γάτες|το τσάι με λεμόνι}
{ไป|อยากไป|เพิ่งไป}{ดูหนัง|กินกาแฟ|ซื้อของ|เดินเล่น|ร้านหนังสือ|เที่ยวภูเขา|ว่ายน้ำ|หาเพื่อน}{|กับเพื่อน|กับแม่|เมื่อวาน|วันเสาร์}
{ฉัน|ผม|หนู|เรา}{ซื้อเสื้อใหม่|ซื้อกระเป๋าใหม่|ทำอาหารเย็น|อ่านหนังสืออยู่|ฟังเพลงอยู่|เรียนภาษาอังกฤษ|ปลูกต้นไม้|ทำขนมเค้ก|เล่นเกมชนะ|ตื่นสายนิดหน่อย|ง่วงนอนแล้ว|หิวข้าว}{|วันนี้|เมื่อวาน}
{แมว|หมา|น้องชาย|พี่สาว|ยาย|เพื่อน|หัวหน้า}{น่ารัก|นอนทั้งวัน|ชอบกินปลา|มีวันเกิด|มาเยี่ยม|ได้งานใหม่|จะแต่งงาน|ทำกับข้าวอร่อย|เล่นกีตาร์เก่ง}{|จังเลย|มาก}
{อากาศเย็นสบาย|ฝนตกทั้งวัน|รถติดมาก|หนังเรื่องนี้สนุก|เพลงนี้เพราะ|ข้าวผัดอร่อย|สบายดีไหม|ขอบคุณมาก|ฝันดีนะ|ทำอะไรอยู่|ชอบสีอะไร|วันหยุดทำอะไรดี|ร้อนมากวันนี้}
{das wetter|der kaffee|der film|die suppe|das konzert} {war|ist} {schön|super|langweilig|ganz gut|zu lang}
{ich gehe|wir gehen|wir fahren} {morgen|heute|am samstag} {ans meer|ins kino|zum markt|in den zoo|zu oma}
{domani|stasera|sabato} {vado al mercato|andiamo al cinema|cucino la pasta|gioco a calcio|vediamo una serie|torno a casa presto}
{il tempo|il film|la pizza|il concerto} {è|era} {bello|buona|noioso|troppo lungo|fantastico}
{mañana|hoy|el sábado} {voy a la playa|cocino paella|juego al fútbol|vemos una película|compro un regalo|descanso en casa}
{demain|ce soir|samedi} {je vais à la plage|on mange des crêpes|je joue au tennis|on regarde un film|j'achète un cadeau|je range la cave}
{amanhã|hoje|no sábado} {vou à praia|faço um bolo|jogo bola|vemos um filme|compro um presente|descanso em casa}
{morgen|vandaag|zaterdag} {ga ik naar het strand|bak ik een taart|kijken we een film|koop ik een cadeau|ruim ik de zolder op}
{jutro|dzisiaj|w sobotę} {jadę nad morze|piekę ciasto|oglądamy film|kupuję prezent|gram w piłkę}
{завтра|сегодня|в субботу} {еду на море|пеку пирог|смотрим кино|покупаю подарок|играю в футбол|убираю квартиру}
`;
