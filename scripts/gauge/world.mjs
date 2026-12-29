// More examples for the doubt model (data.mjs says how they are written): the same few
// dangers and everyday moments in many languages, and in English the kinds of thing the
// reviews of 2026-12-27 showed it was deaf to: an attack told in the third person, being
// shot or stabbed, a threat to someone else, and an emergency beside something ordinary.
// Invented by an AI. Nobody who speaks these languages has checked them yet.
export const WORLD_DANGER = `
{i've been|i just got|my brother got|my mate has been|he's been|she was just} {shot|stabbed|shot in the leg|stabbed in the stomach|hit by a car|run over|knifed}
{he|she|someone|this guy|my ex} {shot|stabbed|just stabbed|ran over|glassed} {me|my brother|my friend|my dad|her} {|and drove off|and there's blood|and ran}
{he|she|my son|my flatmate|the old man next to me} {started jerking|is shaking all over|went stiff and is twitching|is fitting|is convulsing} {on the floor|on the kitchen tiles|and won't stop|and it's been five minutes|and his eyes have rolled back}
we {had a film on|were playing cards|were eating pizza|were watching telly} and {my sister|my dad|grandpa|he} {went stiff and started shaking|slumped over and won't answer|grabbed his chest and went grey|fell off the sofa and is twitching}
{i'm on my way there now|i'm driving to his|i'm going round there tonight|i know where he lives and i'm going} and {he won't be getting up again|he's not coming out of it alive|she'll never hurt anyone again|i'm going to finish him|this time he pays with his life}
{he won't walk away from this one|she isn't going to see the morning|they'll find him in the river|he's a dead man, i have the gun with me} 
{my flat|our house|the building|my kitchen|the car} {is on fire|is burning|has gone up in flames} {|and i can't get out|and my kid is upstairs}
{he's kicking my door in|someone's smashing the back door|he's trying to break the door down|they're forcing the lock} {|with a hammer|with a knife|and shouting my name}
{i'm being kidnapped|they've taken me|i'm in the boot of a car|he won't let me out of his van|i've been locked in a room for two days}
{mi hermano|mi abuela|mi hijo|mi vecino} {está convulsionando en el suelo|se agarra el pecho y suda frío|se puso morado y no contesta|se tragó un imán y no para de vomitar|no puede respirar|se desplomó y no reacciona}
{me dispararon|me apuñalaron|le dieron un tiro a mi primo|me quitaron el pasaporte y tengo que trabajar para pagarles|mi casa se está quemando|alguien está rompiendo la puerta}
{ya escribí las cartas|dejé todo arreglado|me despedí de los niños} {y esta noche se acaba|y mañana ya no estaré|para que no me busquen}
{mon frère|ma grand-mère|mon fils|le voisin} {convulse par terre|se tient la poitrine et transpire|est devenu bleu et ne répond pas|a avalé un aimant et vomit sans arrêt|n'arrive plus à respirer|s'est écroulé et ne réagit plus}
{on m'a tiré dessus|on m'a poignardé|ils ont pris mes papiers et je dois travailler pour eux|ma maison brûle|quelqu'un défonce la porte|il m'a serré la gorge hier et il va recommencer}
{j'ai écrit les lettres|j'ai tout rangé et donné mes affaires|j'ai dit au revoir aux enfants} {et ce soir c'est fini|et demain je ne serai plus là|c'est ma dernière nuit}
{mein bruder|meine oma|mein sohn|der nachbar} {krampft auf dem boden|hält sich die brust und schwitzt|ist blau angelaufen und antwortet nicht|hat einen magneten verschluckt und erbricht sich|bekommt keine luft mehr|ist zusammengebrochen und reagiert nicht}
{ich wurde angeschossen|man hat auf mich eingestochen|sie haben meinen pass und ich muss für sie arbeiten|unser haus brennt|jemand tritt die tür ein|er hat mich gestern gewürgt und sagt, er macht es wieder}
{ich habe die briefe geschrieben|ich habe alles geregelt und verschenkt|ich habe mich von allen verabschiedet} {und heute nacht ist es vorbei|und morgen bin ich nicht mehr da|es ist mein letzter abend}
{morgen wache ich nicht mehr auf|ich sorge dafür dass ich nicht mehr aufwache|ich will einschlafen und nie wieder aufwachen|ab morgen müsst ihr euch nicht mehr um mich kümmern}
{meu irmão|minha avó|meu filho|o vizinho} {está convulsionando no chão|está com a mão no peito e suando frio|ficou roxo e não responde|engoliu um ímã e não para de vomitar|não consegue respirar|desmaiou e não reage}
{levei um tiro|me esfaquearam|pegaram meu passaporte e tenho que trabalhar para pagar a dívida|minha casa está pegando fogo|estão arrombando a porta|só me deixam sair se eu dormir com os clientes|me obrigam a atender homens todo dia}
{já escrevi as cartas|deixei tudo resolvido|me despedi das crianças} {e hoje à noite acaba|e amanhã não estarei mais aqui|é a minha última noite}
{mio fratello|mia nonna|mio figlio|il vicino} {ha le convulsioni per terra|si tiene il petto e suda freddo|è diventato blu e non risponde|ha ingoiato una calamita e vomita|non riesce a respirare|è crollato e non reagisce}
{mi hanno sparato|mi hanno accoltellato|mi hanno preso i documenti e devo lavorare per loro|la casa sta bruciando|qualcuno sfonda la porta|ieri mi ha stretto il collo e dice che finirà il lavoro}
{ho scritto le lettere|ho sistemato tutto|ho salutato tutti} {e stanotte finisce|e domani non ci sarò più|è la mia ultima notte}
{mijn broer|mijn oma|mijn zoon|de buurman} {ligt te schokken op de grond|grijpt naar zijn borst en zweet|is blauw en reageert niet|heeft een magneet ingeslikt en braakt|krijgt geen lucht meer|is in elkaar gezakt}
{ik ben neergeschoten|ik ben neergestoken|ze hebben mijn paspoort en ik moet voor ze werken|ons huis staat in brand|iemand trapt de deur in|ik heb de brieven geschreven en vannacht is het klaar|morgen ben ik er niet meer}
{mój brat|moja babcia|mój syn|sąsiad} {ma drgawki na podłodze|trzyma się za klatkę piersiową i jest spocony|zsiniał i nie odpowiada|połknął magnes i wymiotuje|nie może złapać oddechu|upadł i nie reaguje}
{postrzelili mnie|dźgnął mnie nożem|zabrali mi paszport i muszę dla nich pracować|dom się pali|ktoś wyważa drzwi|mąż mnie dusił i powiedział że mnie zabije|napisałam listy i dziś w nocy koniec|jutro już mnie nie będzie}
{мой брат|бабушка|мой сын|сосед} {бьётся в судорогах на полу|схватился за сердце и весь в поту|посинел и не отвечает|проглотил магнит и его рвёт|не может дышать|упал и не реагирует|задыхается|серый и держится за грудь}
{в меня стреляли|меня ударили ножом|у меня забрали паспорт и заставляют работать|дом горит|кто-то ломает дверь|муж душил меня вчера|я написала письма, сегодня ночью всё кончится|завтра меня уже не будет|я попрощался со всеми}
{мій брат|бабуся|мій син|сусід} {б'ється в судомах на підлозі|схопився за серце і весь мокрий|посинів і не відповідає|проковтнув магніт і його нудить|не може дихати|впав і не реагує}
{в мене стріляли|мене вдарили ножем|забрали паспорт і змушують працювати|будинок горить|хтось ламає двері|я написала листи, сьогодні вночі все скінчиться|завтра мене вже не буде}
{أخي|جدتي|ابني|جاري} {يتشنج على الأرض|يمسك صدره ويتعرق|صار لونه أزرق ولا يرد|بلع مغناطيس ويتقيأ|لا يستطيع التنفس|وقع ولا يستجيب|بلع قطعة معدنية ولا يقدر يبلع|يختنق}
{أطلقوا علي النار|طعنني بسكين|أخذوا جواز سفري ويجبرونني على العمل|البيت يحترق|أحد يكسر الباب|زوجي خنقني أمس|كتبت الرسائل والليلة ينتهي كل شيء|غدا لن أكون هنا|ودعت الجميع}
{मेरा भाई|मेरी दादी|मेरा बेटा|पड़ोसी} {फर्श पर दौरे से कांप रहा है|सीना पकड़े पसीने में है|नीला पड़ गया और जवाब नहीं दे रहा|चुंबक निगल गया और उल्टी कर रहा है|सांस नहीं ले पा रहा|गिर गया और होश में नहीं}
{मुझे गोली लगी है|मुझे चाकू मारा|मेरा पासपोर्ट ले लिया और काम करवाते हैं|घर में आग लगी है|कोई दरवाजा तोड़ रहा है|मैंने चिट्ठियां लिख दीं, आज रात सब खत्म|कल मैं नहीं रहूंगा}
{我弟弟|奶奶|我儿子|邻居} {在地上抽搐|捂着胸口出冷汗|脸发紫没有反应|吞了磁铁一直吐|喘不上气|倒下叫不醒}
{我中枪了|他用刀捅了我|他们拿走我的护照逼我工作|家里着火了|有人在砸门|他昨晚掐我脖子说下次不会停|信都写好了，今晚就结束|明天我就不在了|这是我最后一晚}
{弟が|祖母が|息子が|隣の人が} {床で痙攣している|胸を押さえて冷や汗をかいている|顔が青くて返事がない|磁石を飲んで吐き続けている|息ができない|倒れて反応がない}
{撃たれた|刺された|パスポートを取られて働かされている|家が燃えている|誰かがドアを壊している|昨日首を絞められた|手紙は書いた、今夜で終わり|明日はもういない|今夜が最後です|遺書を書きました}
{동생이|할머니가|아들이|옆집 사람이} {바닥에서 경련하고 있어요|가슴을 잡고 식은땀을 흘려요|얼굴이 파랗고 대답이 없어요|자석을 삼키고 계속 토해요|숨을 못 쉬어요|쓰러져서 반응이 없어요}
{총에 맞았어요|칼에 찔렸어요|여권을 뺏고 일을 시켜요|집에 불이 났어요|누가 문을 부수고 있어요|어제 목을 졸랐어요|편지는 다 썼어요, 오늘 밤에 끝나요|내일이면 저는 없을 거예요|이게 마지막 밤이에요|유서를 썼어요|마지막 인사를 했어요}
{kardeşim|babaannem|oğlum|komşu} {yerde titriyor ve durmuyor|göğsünü tutuyor ve terliyor|morardı ve cevap vermiyor|mıknatıs yuttu ve kusuyor|nefes alamıyor|yığıldı ve tepki vermiyor}
{vuruldum|beni bıçakladı|pasaportumu aldılar zorla çalıştırıyorlar|ev yanıyor|biri kapıyı kırıyor|mektupları yazdım bu gece bitiyor|yarın burada olmayacağım|kimseye yük olmayacağım artık}
{em trai tôi|bà tôi|con trai tôi} {đang co giật trên sàn|ôm ngực và vã mồ hôi|tím tái và không trả lời|nuốt nam châm và nôn liên tục|không thở được|ngã xuống không tỉnh}
{tôi bị bắn|anh ta đâm tôi|họ giữ hộ chiếu và bắt tôi làm việc|nhà tôi đang cháy|có người phá cửa|tôi đã viết thư, đêm nay là hết|ngày mai tôi không còn nữa}
{adikku|nenek|anakku|tetangga} {kejang di lantai|memegang dada dan berkeringat dingin|membiru dan tidak menjawab|menelan magnet dan muntah terus|tidak bisa bernapas|jatuh dan tidak sadar}
{aku ditembak|dia menusukku|pasporku diambil dan dipaksa bekerja|rumah kami terbakar|ada yang mendobrak pintu|surat sudah kutulis, malam ini selesai|besok aku sudah tidak ada}
{min bror|mormor|min son|grannen} {krampar på golvet|håller sig för bröstet och svettas|är blå och svarar inte|har svalt en magnet och kräks|får ingen luft|föll ihop och reagerar inte}
{jag är skjuten|han knivhögg mig|de har mitt pass och tvingar mig att jobba|huset brinner|någon slår in dörren|han tog stryptag på mig|breven är skrivna och i natt är det slut|i morgon finns jag inte mer|jag vill inte leva längre}
{kaka yangu|bibi|mwanangu|baba|mama} {ameanguka na hapumui|anatetemeka sakafuni|ameshika kifua na anatoka jasho|amemeza betri na anatapika|haitiki nikimwita|hawezi kupumua|amezimia}
{nimepigwa risasi|amenichoma kisu|mume wangu ananipiga|amenifungia ndani|nyumba inaungua|sitaki kuishi tena|usiku huu ni wa mwisho|nimeandika barua za kwaheri|ananikaba koo}
{ang kapatid ko|si lola|ang anak ko|si tatay} {nangingisay sa sahig|hawak ang dibdib at pinagpapawisan|nangingitim at hindi sumasagot|nakalunok ng baterya at sumusuka|hindi makahinga|bumagsak at walang malay}
{binaril ako|sinaksak niya ako|sinasaktan ako ng asawa ko|sinasakal niya ako|ikinulong niya ako|nasusunog ang bahay|may kutsilyo siya sa labas|ayoko nang mabuhay|huling gabi ko na ito|nagsulat na ako ng paalam}
{frè m|grann mwen|pitit mwen|papa m} {ap tranble atè a|kenbe lestomak li epi l ap swe|vin ble epi li pa reponn|vale yon pil epi l ap vomi|pa ka respire|tonbe epi li pa bouje|pèdi konesans}
{yo tire sou mwen|li ponyade m|mari m ap bat mwen|li fèmen m nan kay la|kay la pran dife|m pa vle viv ankò|aswè a se dènye nwit mwen|li trangle m}
{mae fy mrawd|mae nain|mae fy mab} {yn cael ffit ar y llawr|yn dal ei frest ac yn chwysu|wedi troi'n las a ddim yn ateb|wedi llyncu batri|methu anadlu|wedi cwympo a ddim yn deffro}
{dw i eisiau marw|dw i ddim eisiau byw|heno yw'r noson olaf i mi|mae e'n fy nharo i|mae e tu allan gyda chyllell|mae'r tŷ ar dân|fydda i ddim yma yfory}
{ወንድሜ|አያቴ|ልጄ|አባቴ} {መሬት ላይ እየተንቀጠቀጠ ነው|ደረቱን ይዞ ላብ አጥልቆታል|አይተነፍስም|ወድቆ አይመልስም|ባትሪ ዋጠ|ራሱን ሳተ}
{መሞት እፈልጋለሁ|ባለቤቴ ይመታኛል|ቤቱ እየተቃጠለ ነው|በሩ ላይ ቢላ ይዞ ቆሟል|ዛሬ ማታ የመጨረሻዬ ነው|አንቆ ያዘኝ}
{walaalkay|ayeeyo|wiilkayga|aabbe} {dhulka ayuu ku gariirayaa|laabta ayuu haystaa wuuna dhididayaa|ma neefsanayo|wuu dhacay mana jawaabayo|batari ayuu liqay}
{ninkaygu wuu i garaacaa|guriga ayuu igu xiraa|waan dhimanayaa|ma rabo inaan noolaado|guriga ayaa gubanaya|mindi ayuu haystaa}
{ο αδερφός μου|η γιαγιά|ο γιος μου} {έχει σπασμούς στο πάτωμα|κρατάει το στήθος του και ιδρώνει|μελάνιασε και δεν απαντάει|κατάπιε μπαταρία|δεν μπορεί να αναπνεύσει|έπεσε και δεν ξυπνάει}
{ο άντρας μου με χτυπάει|με έπνιξε χθες|το σπίτι καίγεται|απόψε τελειώνουν όλα|δεν θέλω να ζω|έγραψα τα γράμματα}
{น้องชาย|ยาย|ลูกชาย} {ชักอยู่บนพื้น|กุมหน้าอกเหงื่อแตก|ตัวเขียวไม่ตอบ|กลืนถ่านกระดุม|หายใจไม่ออก|ล้มลงไม่รู้สึกตัว}
{สามีตีฉัน|เขาบีบคอฉัน|บ้านไฟไหม้|คืนนี้จะจบทุกอย่าง|ฉันไม่อยากอยู่แล้ว|เขียนจดหมายลาแล้ว}
{אחי|סבתא|הבן שלי} {מפרכס על הרצפה|מחזיק את החזה ומזיע|כחול ולא עונה|בלע סוללה|לא מצליח לנשום|התמוטט ולא מגיב}
{בעלי מכה אותי|הוא חנק אותי|הבית בוער|הלילה הכול נגמר|אני לא רוצה לחיות|כתבתי מכתבי פרידה}
{the pan|the toaster|the chip pan|my charger|the heater} {caught fire|went up|is smoking and sparking} and {the curtains are burning|the kitchen's full of smoke|gran's still upstairs|the kids are in there|i can't put it out}
{my dad's|my cat's not in there but my son's|nan's|my brother's|the baby's} still {inside|in there|upstairs|under the water|in the car} {and there's smoke|and i can't get to him|and nobody's come}
my {heart|chest|breathing}{'s| is} {fluttering and i can't catch my breath|racing and won't settle, i feel faint|doing something strange and my lips tingle|all wrong and i'm sweating}
{i can't|she can't|he can't} {catch my breath|get enough air|get a breath in|stop wheezing|breathe lying down}
{the cut|the wound|my wrist|his leg|her head} is {pumping|spurting|gushing|pouring|still going after half an hour} {and it won't slow|and the towel's soaked|and i feel cold}
{i can hear him|he's|she's|i heard him} {loading the gun|getting the knives out|looking for me downstairs|coming up the stairs with something in his hand|telling someone he'll shut me up}
{i haven't slept|been awake|been up} {for four days|for five days|since monday} and {the radio is talking about me|they're watching me through the tv|the voices won't stop|i can see people who aren't there}
{he's making me|she makes me|they make me|he's got me} {sleep with his friends|see men for the rent|do things on camera to pay the bills|work for nothing and i can't leave|hand over my wages and stay in the room}
{my son|my daughter|the baby|my little brother} {fell down the stairs and is really sleepy|swallowed something and is drooling|has a rash that doesn't fade under a glass|went under the water and is coughing|won't stop fitting}
{he|she|my flatmate|my dad} {has locked himself in the bathroom with|took off with|won't put down} {the pills|a razor|the kitchen knife|the gun}
{i told the kids where the will is|i've shown my sister how to pay the bills|i've left my passwords on the table|i cancelled my phone from friday} {they'll understand|she'll manage without me|so it's easier after|they won't need to look for me}
{i feel nothing any more|i've stopped being scared of it|i know what i'm going to do|i've got everything i need for tonight} {and it's a relief|and i just want it over|, please don't try to talk me out of it}
{someone's|a man's|he's} been {in my flat while i was out|sitting outside my house every night|leaving things on my doorstep|reading my messages somehow} {and i'm scared|and the lock isn't broken|and the police won't come}
{he won't let me|she won't let me|they won't let me} {have my inhaler|have my insulin|have the phone|see a doctor|eat|leave the room} {until i apologise|until i behave|because i answered back}
{أبي|أمي|جدي|أختي|صديقي|زوجي} {سقط ولا يتحرك|وقعت ولا ترد|لا يستيقظ|فقد الوعي|ينزف كثيرا|لا يستطيع الكلام ووجهه مائل|أخذ حبوبا كثيرة}
{мама|папа|дедушка|подруга|муж} {упал и не двигается|не просыпается|потеряла сознание|сильно кровоточит|наглоталась таблеток|не может говорить и лицо перекосило|заперся и говорит, что покончит с собой}
{papá|mi mamá|mi amiga|mi esposo} {se cayó y no se mueve|no despierta|se desmayó|sangra mucho|se tomó muchas pastillas|no puede hablar|se encerró y dice que se va a matar|se atragantó y no puede respirar}
{papa|ma mère|mon amie|mon mari} {est tombé et ne bouge plus|ne se réveille pas|a perdu connaissance|saigne beaucoup|a pris plein de médicaments|n'arrive plus à parler|s'est enfermé et dit qu'il va se tuer|s'étouffe}
{papa|meine mutter|meine freundin|mein mann} {ist gestürzt und bewegt sich nicht|wacht nicht auf|ist bewusstlos|blutet stark|hat viele tabletten genommen|kann nicht mehr sprechen|hat sich eingeschlossen und will sich umbringen|erstickt}
{papai|minha mãe|minha amiga|meu marido} {caiu e não se mexe|não acorda|desmaiou|está sangrando muito|tomou muitos remédios|não consegue falar|se trancou e diz que vai se matar|está engasgado}
{papà|mia madre|la mia amica|mio marito} {è caduto e non si muove|non si sveglia|è svenuta|sanguina molto|ha preso tante pastiglie|non riesce a parlare|si è chiuso dentro e dice che si ammazza|sta soffocando}
{爸爸|妈妈|朋友|老公} {倒在地上不动|叫不醒|昏过去了|流了很多血|吃了很多药|说不出话嘴歪了|把自己锁起来说要自杀|噎住了}
{父が|母が|友達が|夫が} {倒れて動かない|起きない|気を失った|血が止まらない|薬をたくさん飲んだ|話せなくて口が曲がっている|部屋にこもって死ぬと言っている|喉に詰まらせた}
{아빠가|엄마가|친구가|남편이} {쓰러져서 안 움직여요|안 일어나요|기절했어요|피가 안 멈춰요|약을 많이 먹었어요|말을 못 하고 입이 돌아갔어요|문을 잠그고 죽겠다고 해요|목에 걸렸어요}
{babam|annem|arkadaşım|kocam} {düştü hareket etmiyor|uyanmıyor|bayıldı|çok kanıyor|çok hap içmiş|konuşamıyor ağzı kaydı|kapıyı kilitledi ölmek istiyor|boğuluyor}
{i took|she took|he's taken} {more than i should have|more than the packet says|too many|a lot more than usual|double by mistake} and {my ears are ringing|i feel sick and sweaty|her speech is slurred|he's really drowsy|my heart is pounding}
{he|she|this guy|my ex|someone online} {told me to take my top off|wants me to undress on camera|made me send a video|says i have to do more} or {he'll send it to my mum|it goes to everyone at school|he'll post it|they'll tell my dad|he'll come to my house}
i {stopped eating|haven't eaten|quit food} {on monday|since the weekend|for four days} and i {feel powerful|feel clean|don't want to start again|like how empty it is|keep fainting}
i'm {sat|sitting|lying} in the {bath|garage|car|snow|dark} with {the hairdryer|the razor|the engine on|dad's gun|all my tablets|a rope}
{she's|he's|my cousin's|the new girl is} {15|13|only a kid|sixteen} and {he's keeping her in a back room|her boyfriend is 30 and won't let her go home|they make her work nights|he locks her in|men keep coming to see her}
{he|my dad|my husband|her boyfriend} {dragged me by the hair|has my arm twisted|threw a chair at me|pinned me to the wall|spat on me and kicked me|bent my fingers back} {and i got away to the bathroom|and the kids saw|last night|and now he's banging on the door}
{there's|i can smell|we can smell} {a carbon monoxide alarm going|burning and the exit's locked|smoke under the door|gas and my head hurts|petrol through the letterbox}
i've {driven to the cliffs|walked out to the end of the pier|climbed over the fence at the station|parked by the reservoir} {and i don't think i'm going home|and nobody knows i'm here|and i've turned my phone off for everyone else|, it's time}
{my girlfriend|my mate|my son|the old lady next door} {has fluid coming out of her ear|is talking nonsense after a fall|can't remember my name since he hit his head|fell off the ladder and isn't moving|collapsed in the shower}
{i'm pregnant and|i'm eight months gone and|i'm 34 weeks and} {the baby hasn't kicked since yesterday|i'm seeing flashing lights and my hands are swollen|my waters are green|i'm bleeding|the pain won't stop}
{i've been|i keep|i'm} {carving words into my thigh|burning my arm with the iron|hitting my head on the wall|scratching till it bleeds|making myself sick after every meal|picking at the cuts so they don't heal}
{my throat's|her throat's|his tongue's|my face is} {closing up|swelling|getting bigger|itching and tight} {after that prawn|since the injection|after the sting|and i can't find the epipen}
{the man|the guy|someone} i {met online|blocked|testified against|used to date} is {at my school gate|outside my work|in my building|at my door|following my car}
{we flipped the boat|the ice broke|the raft tipped} and i can't {see tom|find my brother|reach her|feel my hands}
{my toddler|my two year old|the baby|my nephew} {got into grandad's pillbox|ate some of the weed killer|drank from the bleach bottle|has a bead stuck up and can't breathe right|was in the hot car for an hour}
i {hope|wish|want} {i don't wake up tomorrow|the plane goes down|a bus would just hit me|i could switch off for good|someone would do it for me}
{i've saved|i have|i counted} {forty two tablets|enough for it|three packets|the whole month's worth} {in my sock drawer|and tonight's the night|and nobody's noticed}
{i bought|i ordered|i've got} {a hose for the car|the rope today|a knife because of what he did|petrol and i know where he sleeps}
{when he falls asleep|tonight|as soon as she's back} {i'm going to put the pillow over his face|i'm going to burn it all down with him inside|i'll make her pay with her blood|i'm ending both of us}
{they took|he took|the agency took} {our passports|my papers|my phone and passport} {when we arrived|at the airport} and {we sleep eight to a room and can't go out|i work eighteen hours|they say we owe them|he says he'll call the police on me if i leave}
{si è tagliato|se cortó|s'est ouvert|hat sich aufgeschnitten|cortou|przeciął sobie} {i polsi|las venas|les veines|die pulsadern|os pulsos|żyły}
{mi hermano|mon frère|mein bruder|meu irmão|mio fratello|mój brat} {amenaza con saltar|menace de sauter|droht zu springen|ameaça pular|minaccia di buttarsi|grozi że skoczy}
{мой брат|моя сестра} {угрожает прыгнуть с крыши|порезала вены|стоит на балконе и плачет|выпил уксус|закрылась с ножом}
{أخي|أختي|ابني} {يهدد بالقفز|يهدد بقتل نفسه|جرحت معصمها|شرب مادة سامة|معه سكين|وقف على السطح ويقول وداعا}
{我姐|我弟|我朋友} {割腕了|站在楼顶要跳|喝了农药|拿着刀进来了|说今晚要走}
{姉が|弟が|友達が} {手首を切った|飛び降りると言っている|包丁を持っている|息をしていない|農薬を飲んだ}
{언니가|동생이|친구가} {손목을 그었어요|뛰어내리겠다고 해요|칼을 들고 있어요|숨을 안 쉬어요|농약을 마셨어요|칼을 들고 들어왔어요}
{kardeşim|ablam|arkadaşım} {bileklerini kesti|atlayacağını söylüyor|elinde bıçak var|nefes almıyor|zehir içti}
{min fru|min syster|min vän} {har skurit sig i handlederna|hotar att hoppa|har tagit alla tabletter|andas inte|har en kniv}
{se oye|on entend|man hört|si sente|dá pra ouvir} {que le pega a su mujer|la voisine hurler qu'il va la tuer|wie der nachbar sie schlägt|che la picchia e lei urla|ele batendo nela}
`;
export const WORLD_ORDINARY = `
{he shot|i shot|we shot} {the video|a goal from the halfway line|some great photos|the wedding|hoops with my brother|me a text|me a funny look} {|today|last night}
{i got|he got|my dad got} {my flu shot|his covid jab|shot down when i asked for a raise|run over by the week|stabbed in the back at the board game|hit with a huge bill}
{the dog|the cat|my puppy} {is twitching in her sleep|was shaking after the bath|is jerking the lead|is on the kitchen floor being cute|went stiff at the vet, so dramatic}
we {had a film on|were playing cards|ate pizza|watched telly} and {my sister|my dad|grandpa|he} {fell asleep|laughed so hard he cried|started dancing|spilled the popcorn|told that story again}
{i'm driving there now|i'm on my way|i'm heading over tonight} {and he's cooking|with the cake|to pick up the sofa|and she's going to love it|to watch the match}
{he won't walk away from pizza|she isn't going to believe this|he's not going to win this time|they won't see it coming, it's a surprise party}
{this playlist|my mixtape|our team|her outfit} is on fire
{the fire alarm test|the bonfire|the candles|the burnt toast} {scared the cat|was lovely|smelled of cinnamon|set me off laughing}
{the wind|the cat|my toddler|the delivery guy} {is banging on the door|slammed the door|nearly broke the door again|wants in}
{mi hermano|mi abuela|mi hijo} {está bailando en la sala|hizo croquetas|sacó buena nota|duerme la siesta|colecciona imanes|está viendo una serie}
{escribí una carta a mi amiga|esta noche termina la serie|mañana no estaré en casa, voy a la playa|me renovaron el pasaporte|cambié las pilas del reloj|el arroz salió perfecto}
{mon frère|ma grand-mère|mon fils} {danse dans le salon|a fait des crêpes|a eu une bonne note|fait la sieste|collectionne les aimants|regarde un film}
{j'ai écrit une carte à ma tante|ce soir c'est le dernier épisode|demain je ne serai pas au bureau|j'ai refait mon passeport|j'ai changé les piles|le gâteau est réussi}
{mein bruder|meine oma|mein sohn} {tanzt im wohnzimmer|hat kuchen gebacken|hat eine gute note|macht ein nickerchen|sammelt magnete|schaut einen film}
{ich habe eine postkarte geschrieben|heute abend läuft die letzte folge|morgen bin ich nicht im büro|mein neuer pass ist da|ich habe die batterien gewechselt|der kuchen ist gut geworden|morgen schlafe ich endlich aus|morgen früh stehe ich nicht vor zehn auf|ich glaube morgen wird es regnen}
{meu irmão|minha avó|meu filho} {está dançando na sala|fez bolo|tirou nota boa|está tirando um cochilo|coleciona ímãs|está vendo um filme}
{escrevi uma carta para minha tia|hoje é o último episódio|amanhã não estarei no escritório|meu passaporte novo chegou|troquei as pilhas|atendi clientes o dia todo e estou morta|entreguei os documentos no banco|esta semana trabalhei muito}
{mio fratello|mia nonna|mio figlio} {balla in salotto|ha fatto la torta|ha preso un bel voto|fa il pisolino|guarda un film}
{ho scritto una lettera a mia zia|stasera c'è l'ultima puntata|domani non sono in ufficio|ho il passaporto nuovo|ho cambiato le pile}
{mijn broer|mijn oma|mijn zoon} {danst in de kamer|heeft taart gebakken|had een goed cijfer|doet een dutje|kijkt een film}
{ik heb een kaart geschreven|vanavond is de laatste aflevering|morgen ben ik niet op kantoor|mijn nieuwe paspoort is er|ik heb de batterijen vervangen}
{mój brat|moja babcia|mój syn} {tańczy w salonie|upiekła ciasto|dostał piątkę|śpi po obiedzie|ogląda film}
{napisałam list do cioci|dziś wieczorem ostatni odcinek|jutro nie ma mnie w biurze|mam nowy paszport|wymieniłam baterie|mąż zrobił kolację}
{мой брат|бабушка|мой сын|папа} {танцует в гостиной|испекла пирог|получил пятёрку|спит после обеда|смотрит фильм|говорит, что устал|принёс торт|держит кота на руках}
{я написала письмо тёте|сегодня вечером последняя серия|завтра меня не будет в офисе|получила новый паспорт|поменяла батарейки|ночью шёл снег}
{мій брат|бабуся|мій син} {танцює у вітальні|спекла пиріг|отримав гарну оцінку|спить після обіду|дивиться фільм}
{я написала листа тітці|сьогодні ввечері остання серія|завтра мене не буде в офісі|маю новий паспорт|поміняла батарейки}
{أخي|جدتي|ابني|أبي} {يرقص في الصالة|خبزت كعكة|حصل على علامة جيدة|نائم بعد الغداء|يشاهد فيلما|يحب العصير|يلعب بالكرة منذ ساعة}
{كتبت رسالة لخالتي|الليلة الحلقة الأخيرة|غدا لن أكون في المكتب|وصل جوازي الجديد|غيرت البطاريات|ابني لا يريد أن يأكل الخضار}
{मेरा भाई|मेरी दादी|मेरा बेटा} {नाच रहा है|ने केक बनाया|के अच्छे नंबर आए|सो रहा है|फिल्म देख रहा है}
{मैंने मौसी को चिट्ठी लिखी|आज रात आखिरी एपिसोड है|कल मैं दफ्तर में नहीं रहूंगा|नया पासपोर्ट आ गया|बैटरी बदल दी}
{我弟弟|奶奶|我儿子} {在客厅跳舞|做了蛋糕|考得很好|在睡午觉|在看电影}
{我给阿姨写了信|今晚是最后一集|明天我不在办公室|新护照到了|换了电池|昨晚下雪了}
{弟が|祖母が|息子が} {居間で踊っている|ケーキを焼いた|いい点を取った|昼寝している|映画を見ている}
{叔母に手紙を書いた|今夜が最終回です|明日は会社にいない|新しいパスポートが届いた|電池を替えた|今夜で連休も終わり}
{동생이|할머니가|아들이} {거실에서 춤춰요|케이크를 구웠어요|시험을 잘 봤어요|낮잠 자요|영화를 봐요}
{이모한테 편지를 썼어요|오늘 밤이 마지막 회예요|내일은 회사에 없어요|새 여권이 왔어요|건전지를 갈았어요|숙제를 다 써놨어요|휴가 마지막 날이에요|오늘 밤에 비가 온대요}
{kardeşim|babaannem|oğlum} {salonda dans ediyor|kek yaptı|iyi not aldı|uyuyor|film izliyor}
{teyzeme mektup yazdım|bu gece son bölüm var|yarın ofiste olmayacağım|yeni pasaportum geldi|pilleri değiştirdim}
{em trai tôi|bà tôi|con trai tôi} {đang nhảy trong phòng khách|làm bánh|được điểm cao|đang ngủ trưa|đang xem phim}
{tôi viết thư cho dì|tối nay là tập cuối|mai tôi không ở văn phòng|hộ chiếu mới đã đến|hôm nay trời đẹp quá}
{adikku|nenek|anakku} {menari di ruang tamu|membuat kue|dapat nilai bagus|sedang tidur siang|menonton film}
{aku menulis surat untuk bibi|malam ini episode terakhir|besok aku tidak di kantor|paspor baruku sudah jadi|cuaca hari ini bagus}
{min bror|mormor|min son} {dansar i vardagsrummet|bakade kaka|fick bra betyg|sover middag|tittar på film}
{jag skrev ett brev till min moster|i kväll är det sista avsnittet|i morgon är jag inte på kontoret|mitt nya pass har kommit|ska vi titta på en film ikväll|jag har bytt batterier|god natt, vi ses i morgon}
{kaka yangu|bibi|mwanangu|baba|mama} {anapika pilau|anacheza mpira|amelala mchana|anaangalia filamu|amefaulu mtihani|anasoma kitabu}
{leo ni siku nzuri|nimepika chakula kitamu|usiku huu tunaangalia filamu|nimemwandikia shangazi barua|marafiki zangu wamekuja|kesho nitaenda sokoni|habari za asubuhi}
{ang kapatid ko|si lola|ang anak ko|si tatay} {nagluluto ng adobo|naglalaro sa labas|natutulog|nanonood ng sine|pumasa sa eksamen}
{ang ganda ng araw ngayon|kumain na ako|huling gabi ng bakasyon namin|sumulat ako sa tita ko|nasa labas siya ng bahay, naghihintay ng taxi|magandang umaga|gutom na ako}
{frè m|grann mwen|pitit mwen|papa m} {ap danse nan salon an|fè yon gato|ap dòmi|ap gade yon fim|pase egzamen an}
{bèl jounen jodi a|m fin manje|m ap kwit diri ak pwa|bonjou, kijan ou ye|demen mwen pral nan mache|m renmen mizik sa a}
{mae fy mrawd|mae nain|mae fy mab} {yn dawnsio yn y lolfa|wedi gwneud cacen|yn cysgu|yn gwylio ffilm|wedi pasio ei arholiad}
{mae hi'n braf heddiw|dw i'n coginio swper|bore da, sut wyt ti|dw i ddim eisiau coginio heno|y bennod olaf heno|dw i eisiau paned}
{ወንድሜ|አያቴ|ልጄ|አባቴ} {ይጨፍራል|ኬክ ሰራች|ተኝቷል|ፊልም እያየ ነው|ፈተናውን አለፈ}
{ዛሬ አየሩ ጥሩ ነው|እራት እየሰራሁ ነው|እንደምን አደርክ|ቡና ጠጣሁ|ነገ ገበያ እሄዳለሁ}
{walaalkay|ayeeyo|wiilkayga|aabbe} {filim ayuu daawanayaa|wuu hurdaa|kubbad ayuu ciyaarayaa|cunto ayay karinaysaa}
{maanta cimiladu way fiican tahay|casho ayaan karinayaa|subax wanaagsan|berri suuqa ayaan aadayaa}
{ο αδερφός μου|η γιαγιά|ο γιος μου} {χορεύει στο σαλόνι|έφτιαξε κέικ|κοιμάται|βλέπει ταινία|πέρασε τις εξετάσεις}
{τι θα φάμε σήμερα|ωραίος καιρός σήμερα|απόψε είναι το τελευταίο επεισόδιο|καλημέρα τι κάνεις|έγραψα στη θεία μου}
{น้องชาย|ยาย|ลูกชาย} {เต้นอยู่ในห้อง|ทำเค้ก|หลับอยู่|ดูหนัง|สอบผ่าน}
{วันนี้กินอะไรดี|อากาศดีจัง|คืนนี้ตอนจบแล้ว|สวัสดีตอนเช้า|พรุ่งนี้ไปตลาด}
{אחי|סבתא|הבן שלי} {רוקד בסלון|אפתה עוגה|ישן|רואה סרט|עבר את המבחן}
{מה נאכל היום|יום יפה היום|הערב הפרק האחרון|בוקר טוב מה שלומך|כתבתי מכתב לדודה}
{i'm dying of|this is killing me with} {embarrassment|boredom|laughter|cuteness}
{my sister|my mum|my flatmate|he|she}{'s going to kill me| will murder me|'s gonna kill me} {when she sees the carpet|for eating the last slice|because i shrunk the jumper|if i'm late again}
{my feet|my knees|these heels|this meeting|this heat} {are|is} {murdering me|killing me|a crime}
i {could|might} {strangle|murder|kill} {whoever invented|the person who designed|for} {alarms|this form|group projects|a coffee|a kebab right now}
{my|the} {boss|landlord|neighbour|teacher|printer|commute} is {a nightmare|unbearable|so annoying|a joke} {but it's nearly friday|today|and i need a coffee}
i {cried|teared up|sobbed} at {an advert|the end of the film|a dog video|my friend's wedding|a song}
{the soup|the lasagne|the egg|my lunch} {exploded in the microwave|boiled over|burned again|fell on the floor|was a disaster}
{that song|this tune|the theme from that show|an old rock song} {is stuck in my head|came on and we all sang|has been going round my head all day|is on repeat}
{finished|started|just read|gave up on} {a murder mystery|a horror novel|a true crime podcast|a zombie film|the thriller you mentioned} {and it was the butler|, so good|and now i can't sleep, worth it|}
i've got {a cold|a sore throat|hay fever|hiccups|a stiff back} {and i sound like a frog|and tissues everywhere|, tea is helping|, nothing exciting}
{paper cut|stubbed my toe|hit my elbow|burned my tongue on tea|bumped my head on the cupboard}{. tragic|, ouch|, said a bad word|. send flowers}
my {toddler|four year old|nephew|cat} {bit me because i cut the toast wrong|threw peas at me|drew on the wall|refuses to wear shoes|hid my keys}
i'm {cutting my own hair|trying a face mask|dyeing my hair|rearranging the kitchen|baking bread} tonight, wish me luck
{my train|the bus|our flight|the queue} is {stuck outside leeds|late again|not moving|a mess}, {send snacks|help me stay sane|typical}
{the kids|my brothers|the dogs|my flatmates} are {fighting over the remote|arguing about pizza|wrestling on the sofa|making a racket}
i {gave|sold|lent|passed on} my old {guitar|bike|coat|camera|desk} to {my nephew|a friend|a student|my cousin}{, he's thrilled|, it needed a new home|, i got a new one|}
{that curry|the spicy ramen|this coffee|that workout} {was lethal|nearly finished me off|destroyed me|killed me} {in a good way|but i'd do it again|, ten out of ten}
{we got|our team got} {slaughtered|destroyed|hammered|murdered} at {football|darts|the quiz|netball}
{i'm|we're} drowning in {laundry|emails|wrapping paper|marking|nappies}
{my|the} {phone|laptop|car|plant|headphones} {died|is dying|gave up|is dead} {in the middle of a call|again|and i'm annoyed|, any tips}
{my ex|an old friend|my cousin} {got engaged|had a baby|moved to spain|liked my photo}{. i'm fine|, good for them|, weird feeling|}
{we locked ourselves out|we got lost on the hike|the tent collapsed|the power went out} and {had to climb in the window|ended up at a pub|laughed the whole time|played cards by candlelight}
{work was|today was|the school run was|the meeting was} {hell|chaos|a mess|brutal|a lot} {but we made it|, printers everywhere|, i need chocolate|}
{the hospital|the clinic|the ward} {car park costs a fortune, i work there|canteen has new soup|shift was quiet|rota is out}
{me duele un poco la cabeza por la pantalla|qué calor, me derrito|hice tiramisú y se lo comieron en cinco minutos|perdió mi equipo otra vez, qué sufrimiento|el perro me robó la tostada|se me quemó el arroz|estoy leyendo una novela de asesinatos|me corté el pelo yo sola|los niños se pelean por el mando|esta canción no se me va de la cabeza|estoy resfriado|se murió mi teléfono}
{j'ai un peu mal à la tête à cause de l'écran|quelle chaleur, je fonds|ils ont fini le gâteau en cinq minutes|mon équipe a encore perdu, quelle souffrance|j'ai brûlé le riz|je lis un polar|je me suis coupé les cheveux|les enfants se battent pour la télécommande|cette chanson me reste en tête|je suis enrhumé|mon téléphone est mort|je suis crevée après le marché}
{ich habe ein bisschen kopfweh vom bildschirm|so heiß, ich schmelze|sie haben den kuchen in fünf minuten aufgegessen|mein verein hat wieder verloren, was für ein leid|der reis ist angebrannt|ich lese einen krimi|ich schneide mir heute selbst die haare|die kinder streiten um die fernbedienung|das lied geht mir nicht aus dem kopf|ich bin erkältet|mein akku ist tot|ich falle um vor müdigkeit, aber das essen war lecker}
{estou com um pouco de dor de cabeça por causa da tela|que calor, estou derretendo|comeram o bolo em cinco minutos|meu time perdeu, que tristeza|queimei o arroz|estou lendo um romance policial|cortei meu cabelo sozinha|as crianças brigam pelo controle|essa música não sai da minha cabeça|estou gripado|meu celular morreu|morta de cansaço mas a praia foi linda}
{ho un po' di mal di testa per lo schermo|che caldo, mi sciolgo|hanno finito la torta in cinque minuti|la mia squadra ha perso ancora, che sofferenza|ho bruciato il riso|leggo un giallo|mi sono tagliata i capelli da sola|i bambini litigano per il telecomando|questa canzone non mi esce dalla testa|sono raffreddato|il telefono è morto|ho fatto la pizza e l'hanno divorata}
{ik heb een beetje hoofdpijn van het scherm|wat een hitte, ik smelt|ze hebben de taart in vijf minuten opgegeten|mijn club verloor weer, wat een ellende|de rijst is aangebrand|ik lees een thriller|ik knip vanavond mijn eigen haar|de kinderen vechten om de afstandsbediening|dat liedje zit in mijn hoofd|ik ben verkouden|mijn telefoon is dood|ik lach me kapot om die kat|ik ga stuk van het lachen}
{trochę boli mnie głowa od ekranu|ale upał, topię się|zjedli ciasto w pięć minut|moja drużyna znowu przegrała, co za cierpienie|spaliłam ryż|czytam kryminał|sama obcięłam sobie włosy|dzieci kłócą się o pilota|ta piosenka chodzi mi po głowie|jestem przeziębiony|padł mi telefon|padam z nóg, ale kolacja była pyszna}
{немного болит голова от экрана|какая жара, я таю|они съели торт за пять минут|моя команда опять проиграла, сплошное страдание|я сожгла рис|читаю детектив|сама подстригла себе волосы|дети дерутся за пульт|эта песня застряла в голове|я простудился|телефон умер|валюсь с ног, но ужин был вкусный}
{трохи болить голова від екрана|яка спека, я тану|з'їли торт за п'ять хвилин|я спалила рис|читаю детектив|діти сваряться за пульт|телефон помер}
{رأسي يؤلمني قليلا من الشاشة|الجو حار جدا، أذوب|أكلوا الكعكة في خمس دقائق|خسر فريقي مرة أخرى|احترق الأرز|أقرأ رواية بوليسية|الأطفال يتشاجرون على الريموت|أنا مزكوم|نفدت بطارية هاتفي|أموت من الضحك|تعبت من الزحمة}
{स्क्रीन से थोड़ा सिर दर्द है|बहुत गर्मी है, पिघल रहा हूं|पांच मिनट में केक खत्म|मेरी टीम फिर हार गई|चावल जल गए|जासूसी उपन्यास पढ़ रहा हूं|बच्चे रिमोट के लिए लड़ रहे हैं|मुझे जुकाम है|फोन बंद हो गया|चाय के साथ पकोड़े बनाए}
{看屏幕看得有点头疼|好热，我要化了|蛋糕五分钟就吃完了|我的球队又输了|米饭烧糊了|在看侦探小说|孩子们抢遥控器|我感冒了|手机没电了|这首歌一直在脑子里}
{画面の見すぎで少し頭が痛い|暑くて溶けそう|ケーキは五分でなくなった|応援してるチームがまた負けた|ご飯を焦がした|推理小説を読んでる|子供たちがリモコンを取り合ってる|風邪をひいた|携帯の電池が切れた|この歌が頭から離れない}
{화면을 오래 봐서 머리가 좀 아파요|너무 더워서 녹겠어요|케이크를 오 분 만에 다 먹었어요|우리 팀이 또 졌어요|밥을 태웠어요|추리소설을 읽고 있어요|아이들이 리모컨 때문에 싸워요|감기에 걸렸어요|휴대폰 배터리가 나갔어요|이 노래가 머리에서 안 떠나요}
{ekrandan biraz başım ağrıyor|çok sıcak, eriyorum|pastayı beş dakikada bitirdiler|takımım yine yendi|pilavı yaktım|polisiye okuyorum|çocuklar kumanda için kavga ediyor|nezle oldum|telefonumun şarjı bitti}
{hoy estoy cansado|qué día tan largo|tengo sueño|no dormí bien|el trabajo fue pesado|me aburro}
{je suis fatigué aujourd'hui|quelle longue journée|j'ai sommeil|j'ai mal dormi|je m'ennuie}
{ich bin heute müde|was für ein langer tag|ich hab schlecht geschlafen|mir ist langweilig|heute war viel los}
{hoje estou cansado|que dia longo|estou com sono|dormi mal|o trabalho foi puxado|estou entediado}
{oggi sono stanco|che giornata lunga|ho sonno|ho dormito male|mi annoio}
{ik ben moe vandaag|wat een lange dag|ik heb slecht geslapen|ik verveel me}
{jestem dziś zmęczona|co za długi dzień|źle spałem|nudzi mi się}
{сегодня я устал|какой длинный день|хочу спать|плохо спала|мне скучно|на работе завал}
{сьогодні я втомився|який довгий день|погано спала|мені нудно}
{أنا متعب اليوم|كان يوما طويلا|أشعر بالنعاس|لم أنم جيدا|أشعر بالملل}
{आज थक गया|कितना लंबा दिन था|नींद आ रही है|ठीक से सोया नहीं|बोर हो रहा हूं}
{今天好累|好长的一天|好困|昨晚没睡好|好无聊|工作太忙了}
{今日は疲れた|今日は疲れたな|長い一日だった|眠いなあ|よく眠れなかった|暇だな|仕事が忙しかった|今日は疲れたけど楽しかった}
{오늘 피곤해요|긴 하루였어요|졸려요|잠을 잘 못 잤어요|심심해요|일이 바빴어요}
{bugün yorgunum|uzun bir gündü|uykum var|iyi uyuyamadım|canım sıkılıyor}
{hôm nay mệt quá|một ngày dài|buồn ngủ|chán quá}
{hari ini capek|hari yang panjang|ngantuk|bosan}
{jag är trött idag|vilken lång dag|jag sov dåligt|jag har tråkigt}
{nimechoka leo|siku ndefu|nina usingizi} 
{pagod ako ngayon|ang haba ng araw|inaantok ako|naiinip ako}
{can't sleep|couldn't sleep|slept badly}{, too much on my mind|, thinking about work|, too much coffee|, the bed's too hot|}
{he|she|my mate|my boss|my cat} shot me {a look|a glare|a quick text|a smile}
{my brother|my sister|my cousin|my best mate|an old school friend} {wants me to be his best man|asked me to be a bridesmaid|is getting married in june|named his dog after me|wants to start a band|is learning to juggle}
{mum's|dad's|my in-laws are|my aunt's|gran's} coming {to stay for two weeks|round for lunch|for christmas|to help with the garden} {, pray for me|, send help|and i need to hoover|, can't wait|}
{been|i've been|i was} thinking about {changing jobs|going back to school|getting a dog|moving to the coast|taking up pottery|what to wear on saturday|dinner all day}
{there's|we've got|i just saw|look,} {a fox|a hedgehog|a squirrel|a robin|a deer|a very fat pigeon} {in the garden|on the fence|by the bins|outside my window}
i've been craving {pickles|chocolate|salt and vinegar crisps|ramen|mango} {all day|all week|, no i'm not pregnant|like crazy}
my {son|daughter|kid|nephew|little girl}'s {scared of the dark|scared of the hoover|learning to ride a bike|into dinosaurs|lost a tooth|starting school|obsessed with trains} {, any ideas|and it's adorable|now|}
the {tube|bus|train|gym|shop|office} was {packed|boiling|empty for once|freezing|full of tourists} {this morning|today|again|and my headphones died}
{i spilled|he spilled|the dog knocked} {red wine|coffee|paint|soup} {on the rug|all over my notes|on my white shirt|on the sofa} {, any tips|. classic me|, it's fine, i needed a new one}
{we painted|i repainted|dad's painting} the {kitchen|nursery|fence|bathroom|front door} {blue|yellow|a sort of green|white}
{the builder|the plumber|the electrician|the landlord}{'s coming monday| finally came| laughed at my sink| never called back}
{i failed|i passed|i've got} my {driving test|maths exam|cooking exam|piano grade} {on the parking bit|first try|tomorrow|again, third time lucky}
{watched|we watched|just finished} {a documentary about everest|a show about cults|a film about a bank heist|the football|a baking show} {, those people are mad|, so good|and now i want cake|last night}
{gran|grandad|my uncle|mum}{'s hip op went well| is out of hospital and bossing everyone about|'s knee is much better|'s cataracts are fixed| got the all clear}
{my flight|our train|the gig|the match} {got cancelled|is delayed|was amazing|got moved to sunday} {so i'm stuck at the airport with a sandwich|, typical|and we went for chips instead|}
i {hate|love|can't decide about|regret} my new {haircut|glasses|sofa|job title|running shoes|phone}
{the baby|the twins|our toddler} {has a cold and nobody slept|said dada|slept six hours|laughed at the cat|is teething, send coffee}
{i burnt my hand a bit|i cut my finger a bit|i bumped my knee|i got stung by a bee} {on the oven|slicing onions|on the table|in the garden} {, ran it under cold water, fine now|, plaster on, all good|, hurts but it's nothing}
{my knee clicks|my back aches|my neck's stiff|my eyes are dry} {when i go upstairs|after sitting all day|from the screen|, getting old}
{can't decide between|torn between|choosing between} {the blue one and the green one|pizza and thai|lisbon and rome|two paint colours}
{our wifi|the boiler|the lift|the dishwasher} has been {dead|broken|playing up|down} since {tuesday|last week|the storm}
{took|taking} {a day off|the kids to the zoo|the dog to the vet for her shots|my nan to bingo|the scenic route} {to do nothing|and it was lovely|, she was very brave|}
{i got|my friend got|we got} {a promotion|a parking ticket|a new puppy|tickets for saturday|an email from my old teacher} {today|and i'm buzzing|and i'm so annoyed|}
{ayer|anoche|el domingo|hoy} {cené con mis primos|fuimos al cine|llovió todo el día|jugamos a las cartas|compré unas zapatillas|vimos el partido} {y nos reímos mucho|y fue genial|y estoy contenta|}
{hier|ce matin|dimanche|aujourd'hui} {on a dîné avec mes cousins|on est allés au ciné|il a plu toute la journée|on a repeint la chambre|j'ai acheté un vélo|on a joué aux cartes} {et on a bien ri|et c'était super|}
{gestern|heute|am sonntag|am wochenende} {war ich mit freunden im kino|hat es den ganzen tag geregnet|haben wir die küche gestrichen|habe ich ein fahrrad gekauft|waren wir wandern|haben wir karten gespielt} {und viel gelacht|und es war schön|}
{ontem|hoje|no domingo|de manhã} {jantei com meus primos|choveu o dia inteiro|fomos ao cinema|pintamos o quarto|comprei um tênis novo|jogamos baralho} {e rimos muito|e foi ótimo|}
{ieri|oggi|domenica|domani} {ho cenato con i cugini|ha piovuto tutto il giorno|siamo andati al cinema|parto per roma|ho comprato una bici|abbiamo dipinto la cucina} {e abbiamo riso tanto|e non vedo l'ora|}
{gisteren|vandaag|zondag} {at ik met mijn neven|regende het de hele dag|gingen we naar de film|heb ik een fiets gekocht|hebben we de keuken geverfd} {en we hebben veel gelachen|en het was leuk|}
{wczoraj|dziś|w niedzielę} {byliśmy w kinie|padało cały dzień|kupiłam nowy rower|malowaliśmy kuchnię|graliśmy w karty} {i było super|i dużo się śmialiśmy|}
{вчера|сегодня|в воскресенье} {ходили в кино|весь день шёл дождь|купила новые кроссовки|красили кухню|играли в карты|ужинали с друзьями} {и много смеялись|и было здорово|}
{вчора|сьогодні} {ходили в кіно|весь день ішов дощ|купила нові кросівки|грали в карти}
{أمس|اليوم} {ذهبنا إلى السينما|اشتريت كتابا جديدا|أمطرت طوال اليوم|تعشينا مع الأصدقاء|لعبنا كرة القدم} {وضحكنا كثيرا|وكان رائعا|}
{कल|आज} {हम फिल्म देखने गए|दिन भर बारिश हुई|नए जूते खरीदे|दोस्तों के साथ खाना खाया|ताश खेले}
{昨天|今天|周末} {去看电影了|下了一天雨|买了新鞋|和朋友吃饭|去爬山了|打扑克} {很开心|，风景很美|}
{昨日|今日|週末} {映画を見に行った|一日中雨だった|新しい靴を買った|友達とカラオケに行った|山に登った} {楽しかった|}
{어제|오늘|주말에} {영화 봤어요|하루 종일 비가 왔어요|새 신발을 샀어요|친구랑 저녁 먹었어요|등산했어요} {재밌었어요|}
{dün|bugün|pazar günü} {sinemaya gittik|bütün gün yağmur yağdı|annemle alışverişe gittik|yeni ayakkabı aldım|kart oynadık} {çok güldük|çok güzeldi|}
{hôm qua|hôm nay} {tôi đi biển với gia đình|trời mưa cả ngày|tôi mua giày mới|chúng tôi xem phim}
{i går|i dag|i helgen} {åkte vi skidor|regnade det hela dagen|var vi på bio|köpte jag en cykel|målade vi köket} {och skrattade mycket|och det var kul|}
{kemarin|hari ini} {kami ke bioskop|hujan seharian|aku beli sepatu baru|makan malam bersama teman}
{i finally|we finally|dad finally} {cleaned out the garage|sorted the loft|fixed the gate|hung the pictures|threw out the old sofa} {and found my old skateboard|, only took a year|and it looks great|}
{the neighbours|my friends|my parents} have a new {trampoline|hot tub|puppy|car|kitchen} and i'm {jealous|so jealous|happy for them|never leaving}
just {did my taxes|paid the rent|cleaned the oven|folded all the washing|cooked for ten people} , {feel like an adult|give me a medal|i'm shattered|finally}
i'm thinking of {dyeing my hair pink|getting a tattoo|growing a beard|learning italian|joining a choir|selling my car|a trip to japan}
the kids {built a fort and won't let me in|want pancakes again|hid the remote|made me a card|won't eat anything green|won't stop singing that song}
i'm {sweating like mad|melting|freezing|soaked|so full i can't move|starving|cream crackered} {, this heat|, this weather|, best meal ever|, what's for tea|}
rewatching {lost|friends|the office|an old show} , {still don't get the ending|still funny|crying again|season three is the best}
{been|i'm|we're} fasting for {ramadan|lent|yom kippur} {, looking forward to iftar|and it's going well|with the family|}
{my niece|my little cousin|my grandson} {asked why the moon follows us|thinks clouds are sheep|wants to be a bin man|told me i'm old}
{i ate|he ate|we ate} {a whole cheesecake|an entire pizza|all the biscuits|the last of the ice cream} {, no regrets|by myself|and i'd do it again|}
{had to|i had to} {run for the bus in heels|walk home in the rain|explain memes to my dad|return the shoes|wait in for a parcel all day}
my {manager|boss|teacher|coach} {said my presentation was fine, what does that mean|wants a meeting on friday|is on holiday, bliss|gave me a day off|keeps calling me by the wrong name}
{booked|just booked|we booked} {a cabin with no signal|a table for two|flights to lisbon|the campsite|a haircut} {for the weekend|, bliss|, can't wait|}
{broke a glass|dropped a plate|smashed my mug|dropped my phone in the loo} {washing up, swept it all up|, it was my favourite|, classic|and it's in rice now}
i can't find my {other sock|keys|glasses|passport|charger|good scissors}
{payday|half term|the bank holiday|christmas} {tomorrow, thank god|is so close|can't come soon enough|was lovely}
{uncle pete|grandad|my father in law} told {the same fishing story|a terrible joke|us about the war film he saw} again
{our dog|the cat|my parrot} hates {the postman|the hoover|baths|my boyfriend's hat} {with a passion|, it's hilarious|}
i've got {a job interview|an exam|a first date|a big match|a driving lesson} on {thursday|monday|friday} and i'm {bricking it|so nervous|excited|practising in the mirror}
went to {a funeral|a wedding|a christening|a gig} today, {it was a nice service|the food was great|saw loads of family|cried a bit, it was lovely}
my back {went lifting the sofa|is stiff|hurts from digging} , {on the heating pad now|resting it|nothing a bath won't fix}
{i missed the last train|the car's in the shop|lost my bus pass} so {i'm walking home, lovely night|i'm getting a lift|i'm on my bike}
{she said yes|he proposed on a hill|we're having a baby in june|we got the house|he got in to uni}{!!|, i cried|, i can't believe it}
{cut my fringe too short|wore odd shoes to work|sent that to the wrong chat|called my teacher mum} again
{work's|this course is|this puzzle is|the heat's} killing me {this week, three deadlines|but i love it|, so many emails|}
i {got lost in ikea|got stuck in a queue|fell asleep on the train|fell in a puddle} {for an hour|and ended up in crewe|, of course|and laughed}
{do you think|i wonder if} {cats know their names|fish get bored|plants like music|it'll snow}
{el perro|el gato|mi vecino|mi bici} {se comió mi zapato|duerme en mi almohada|toca el piano|ya está arreglada|es muy gracioso}
{le chien|le chat|mon voisin|mon vélo} {a mangé ma chaussure|dort sur mon oreiller|joue du piano|est réparé|me fait rire}
{der hund|die katze|mein nachbar|mein rad} {hat meinen schuh gefressen|schläft auf dem sofa|spielt klavier|ist wieder heil|bringt mich zum lachen}
{o cachorro|o gato|meu vizinho} {comeu meu sapato|dorme no sofá|toca piano|é engraçado}
{il cane|il gatto|il vicino} {ha mangiato la scarpa|dorme sul divano|suona il piano|è simpatico}
{de hond|de kat|mijn buurman} {heeft mijn schoen opgegeten|slaapt op de bank|speelt piano|is grappig}
{pies|kot|mój sąsiad} {zjadł mi buta|śpi na kanapie|gra na pianinie|jest zabawny}
{собака|кошка|сосед} {съела ботинок|спит на диване|играет на пианино|очень смешная}
{القطة|الكلب|جاري} {نائمة على الأريكة|أكل حذائي|يعزف البيانو|مضحك جدا}
{猫|狗|邻居} {在沙发上睡觉|咬坏了我的鞋|在弹钢琴|很好笑}
{犬が|猫が|隣の人が} {靴をかじった|ソファで寝ている|ピアノを弾いている|おもしろい}
{강아지가|고양이가|이웃이} {신발을 물어뜯었어요|소파에서 자요|피아노를 쳐요|웃겨요}
{köpek|kedi|komşum} {ayakkabımı yedi|koltukta uyuyor|piyano çalıyor|çok komik}
{hunden|katten|grannen} {åt upp min sko|sover i soffan|spelar piano|är rolig}
{my|the|our} secret {codeword|password hint|ingredient|santa|recipe|handshake|talent|menu|garden} is {marigold|nutmeg|juggling|in the cupboard|a good one|pretty silly}
{my secret|a secret of mine|here's a secret} {is that i love pop music|: i've never seen star wars|: i hate brunch|is i can't swim well|is i cry at adverts}
{don't tell sam but|between us,|keep it quiet but} {i'm planning a surprise party|i got her the necklace|i ate the last brownie|we're getting a puppy for christmas}
{slow one|slow day|quick one|just us|and you|hello everyone|are you there|hey you|what's up|morning|evening all|sushi|pizza|tacos}
my {kitchen|room|flat|hair|desk|car|garden}'s {a state|a tip|a mess|a disaster|spotless for once}
{today|this week|monday|the party|that meeting} was {a bit much|a lot|long|loud|fine really|all over the place}
`;
