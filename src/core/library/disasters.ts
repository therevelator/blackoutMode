import { ch } from './types';

export const DISASTERS = [
  ch('earthquake', 'disaster', '🌍', 'cutremur, earthquake, seism, replica, replică, aftershock, daramare, dărâmare, moloz, rubble, vrancea',
    ['Cutremur: primele minute și după', 'Earthquake: the first minutes and after'],
    `
## În timpul cutremurului: Jos, Acoperă-te, Ține-te
- Jos: lasă-te în genunchi, înainte să te doboare.
- Acoperă-te: capul și gâtul sub o masă solidă sau un birou. Dacă nu ai, lângă un perete interior, departe de geamuri, cu brațele peste cap.
- Ține-te de piciorul mesei până se oprește.
- În pat: rămâi acolo, cu perna peste cap.
! Nu fugi pe scări și nu lua liftul în timpul mișcării. Nu sta în cadrul ușii: nu e mai sigur. Nu ieși pe balcon.
- Afară: departe de clădiri, stâlpi, fire. În mașină: oprește departe de poduri și clădiri, rămâi înăuntru.
## Primele minute după
- Verifică-te pe tine, apoi pe ceilalți. Prim ajutor pentru sângerări.
- Încălță-te: sunt cioburi peste tot.
- Miros de gaz: nu aprinde nimic, nici întrerupătoare, nici telefonul în încăpere. Închide robinetul de gaz, deschide geamurile, ieși.
- Închide curentul de la tablou dacă vezi fire avariate sau scântei.
- Ieși din clădire dacă e avariată (crăpături mari, pereți căzuți), pe scări, cu grijă. Ia rucsacul de urgență.
- Mergi la punctul de întâlnire al familiei, într-un loc deschis.
## Replicile
- Vin în minutele, orele și zilele următoare, unele puternice. La fiecare: Jos, Acoperă-te, Ține-te.
- Nu intra în clădiri avariate după lucruri.
## Prins sub dărâmături
- Acoperă-ți gura și nasul cu un material. Nu striga continuu (inhalezi praf): bate în țevi sau pereți, fluieră, trei semnale la rând.
- Folosește lanterna telefonului cu măsură; păstrează bateria.
## Comunicare
- Trimite SMS-uri scurte, nu suna: rețeaua se blochează. Folosește „Sunt bine” din aplicație.
`,
    `
## During the shaking: Drop, Cover, Hold on
- Drop to your knees before it knocks you down.
- Cover your head and neck under a sturdy table or desk. If there's none, by an interior wall, away from windows, arms over your head.
- Hold on to the table leg until it stops.
- In bed: stay there, pillow over your head.
! Don't run for the stairs or take the lift while it's shaking. Don't stand in a doorway: it isn't safer. Don't go onto the balcony.
- Outside: away from buildings, poles and wires. In a car: stop away from bridges and buildings and stay inside.
## The first minutes after
- Check yourself, then others. First aid for bleeding.
- Put shoes on: there's glass everywhere.
- Smell of gas: don't switch anything on or off, not even your phone in that room. Shut the gas valve, open windows, get out.
- Switch off power at the fuse box if you see damaged wires or sparks.
- Leave the building if it's damaged (large cracks, fallen walls), using the stairs, carefully. Take the go bag.
- Go to the family meeting point, in an open area.
## Aftershocks
- They come in the following minutes, hours and days, some strong. Each time: Drop, Cover, Hold on.
- Don't go back into damaged buildings for belongings.
## Trapped under rubble
- Cover your mouth and nose with cloth. Don't shout constantly (you breathe in dust): tap on pipes or walls, whistle, three signals in a row.
- Use the phone torch sparingly; save the battery.
## Communication
- Send short texts, don't call: the network jams. Use "I'm OK" in the app.
`),
  ch('flood', 'disaster', '🌊', 'inundatie, inundație, inundatii, inundații, flood, viitura, viitură, apa mare, ape mari, rain, ploaie, baraj, dam',
    ['Inundații', 'Floods'],
    `
## Înainte (la avertizare)
- Mută actele, medicamentele, electronicele și mâncarea la etaj.
- Umple sticle cu apă potabilă: apa de la robinet se poate contamina.
- Închide gazul și curentul dacă apa poate intra în casă.
- Pregătește rucsacul și pleacă devreme dacă autoritățile spun. Nu aștepta apa.
## În timpul
! 15 cm de apă curgătoare te pot doborî. 30 cm iau o mașină. Nu merge și nu conduce prin apă.
- Dacă ești prins: urcă la etaj sau pe acoperiș, nu în pod închis (ia ceva să spargi o ieșire). Semnalizează cu lanterna, cu un cearșaf.
- Departe de firele electrice căzute.
## După
- Nu te întoarce până nu spun autoritățile. Apa de inundație are canalizare, chimicale, uneori curent.
- Cizme, mănuși. Fotografiază pagubele pentru asigurare (jurnalul de incident).
- Aruncă mâncarea care a atins apa, inclusiv conserve umflate sau ruginite.
- Nu porni aparatele electrice ude până nu le verifică un electrician. Aerisește casa, atenție la mucegai.
`,
    `
## Before (on warning)
- Move documents, medicines, electronics and food upstairs.
- Fill bottles with drinking water: tap water may become contaminated.
- Shut off gas and power if water may enter the house.
- Pack the go bag and leave early if authorities say so. Don't wait for the water.
## During
! 15 cm of moving water can knock you over. 30 cm can carry a car away. Don't walk or drive through water.
- If trapped: go upstairs or onto the roof, not into a closed attic (take something to break out). Signal with a torch or a sheet.
- Stay away from fallen power lines.
## After
- Don't return until authorities say so. Flood water carries sewage, chemicals, sometimes electricity.
- Boots and gloves. Photograph the damage for insurance (incident journal).
- Throw away food that touched the water, including swollen or rusty cans.
- Don't switch on wet appliances until an electrician checks them. Air the house, watch for mould.
`),
  ch('house-fire', 'disaster', '🧯', 'incendiu, foc in casa, foc în casă, fire, house fire, fum, smoke, stingator, stingător, extinguisher, evacuare, evacuation',
    ['Incendiu în casă', 'House fire'],
    `
## Foc mic, abia început
- Stingătorul: trage siguranța, țintește baza flăcării, apasă, mișcă stânga-dreapta. Stai cu ieșirea în spate.
- Ulei în tigaie: pune capacul sau o cârpă udă stoarsă, oprește focul. Nu turna apă niciodată.
- Aparat electric: scoate-l din priză sau oprește tabloul, apoi stingătorul. Fără apă.
## Dacă nu-l stingi în 30 de secunde: ieși
- Ieși, nu lua nimic. Sună la 112 de afară.
- Fumul omoară înaintea flăcărilor: mergi aplecat sau în genunchi, aerul curat e jos.
- Înainte să deschizi o ușă: pune dosul palmei pe ea. Dacă e fierbinte, nu o deschide, folosește altă ieșire.
- Închide ușile după tine: încetinesc focul.
## Dacă nu poți ieși
- Intră într-o cameră cu geam, închide ușa, pune prosoape ude la crăpături.
- Deschide geamul, semnalizează, sună la 112 și spune exact unde ești.
## Dacă ia foc hainele
- Oprește-te, lasă-te jos, acoperă fața cu mâinile, rostogolește-te. Apoi răcește arsura.
## În blackout
- Lumânările sunt cauza principală a incendiilor: folosește lanterne. Dacă folosești lumânări, în borcane, departe de perdele, niciodată nesupravegheate.
`,
    `
## Small, just started
- Extinguisher: pull the pin, aim at the base, squeeze, sweep side to side. Keep the exit behind you.
- Oil in a pan: put on the lid or a damp wrung-out cloth, turn off the heat. Never pour water.
- Electrical: unplug or switch off at the fuse box, then extinguisher. No water.
## If you can't put it out in 30 seconds: get out
- Leave, take nothing. Call the emergency number from outside.
- Smoke kills before flames: crouch or crawl, clean air is low.
- Before opening a door: back of your hand on it. If it's hot, don't open it, use another way.
- Close doors behind you: they slow the fire.
## If you can't get out
- Go into a room with a window, close the door, put wet towels in the gaps.
- Open the window, signal, call for help and say exactly where you are.
## If your clothes catch fire
- Stop, drop, cover your face with your hands, roll. Then cool the burn.
## In a blackout
- Candles are the top cause of fires: use torches. If you use candles, in jars, away from curtains, never unattended.
`),
  ch('wildfire', 'disaster', '🔥', 'incendiu de padure, incendiu de pădure, incendiu de vegetatie, incendiu de vegetație, wildfire, forest fire, foc in padure, foc în pădure',
    ['Incendiu de pădure sau vegetație', 'Wildfire'],
    `
- La avertizare, pleacă devreme. Drumurile se blochează și fumul te orbește.
- Dacă ești prins în mașină: oprește într-un loc fără vegetație, motorul pornit, geamurile și ventilația închise, culcă-te pe podea sub o pătură de lână.
- Pe jos: caută teren fără vegetație (drum, râu, teren ars deja). Fugi perpendicular pe direcția vântului, nu la deal: focul urcă repede.
- Acoperă gura cu material umed, nu sintetic. Haine de bumbac sau lână.
## Acasă, dacă rămâi
- Închide geamurile și ușile, scoate perdelele de lângă geamuri, umple căzi și găleți, udă vegetația din jurul casei, scoate buteliile din curte.
`,
    `
- On warning, leave early. Roads get blocked and smoke blinds you.
- Trapped in a car: stop where there's no vegetation, engine running, windows and vents closed, lie on the floor under a wool blanket.
- On foot: find bare ground (a road, a river, already burnt land). Move across the wind, not uphill: fire climbs fast.
- Cover your mouth with damp cloth, not synthetic. Cotton or wool clothing.
## At home, if you stay
- Close windows and doors, take curtains down from windows, fill baths and buckets, wet the vegetation around the house, move gas cylinders out of the yard.
`),
  ch('storm', 'disaster', '⛈️', 'furtuna, furtună, storm, fulger, trasnet, trăsnet, lightning, tunet, thunder, vijelie, vant, vânt, wind, tornada, tornadă, tornado, grindina, grindină',
    ['Furtuni, fulgere, vânt puternic', 'Storms, lightning, high winds'],
    `
## Fulgere
- Regula 30-30: dacă dintre fulger și tunet trec sub 30 de secunde, intră în casă sau în mașină (închisă, cu acoperiș de metal). Așteaptă 30 de minute după ultimul tunet.
- În casă: nu sta la duș, nu folosi telefoane pe fir, departe de geamuri.
- Afară, fără adăpost: coboară de pe creste, departe de copaci izolați, apă și metal. Ghemuiește-te pe vârfuri cu picioarele lipite, capul jos. Nu te culca pe jos. Grupurile se răsfiră la 15 m.
- Persoana lovită de fulger nu e „încărcată”: o poți atinge. Dacă nu respiră, RCP.
## Vânt puternic, vijelie
- Strânge de pe balcon tot ce poate zbura. Mașina departe de copaci.
- Stai în cameră fără geamuri sau departe de ele. Nu ieși cu mașina.
## Tornadă
- Cel mai jos nivel, o cameră interioară fără geamuri (baie, debara), acoperă-ți capul.
`,
    `
## Lightning
- 30-30 rule: if fewer than 30 seconds pass between flash and thunder, go indoors or into a car (closed, metal roof). Wait 30 minutes after the last thunder.
- Indoors: no showers, no corded phones, away from windows.
- Outside with no shelter: get off ridges, away from lone trees, water and metal. Crouch on the balls of your feet, feet together, head down. Don't lie flat. Groups spread out 15 m apart.
- A person struck by lightning isn't "charged": you can touch them. If not breathing, CPR.
## High winds
- Bring in everything from the balcony that could fly. Park away from trees.
- Stay in a windowless room or away from windows. Don't drive.
## Tornado
- Lowest floor, an interior room without windows (bathroom, closet), cover your head.
`),
  ch('winter', 'disaster', '❄️', 'iarna, iarnă, winter, viscol, blizzard, zapada, zăpadă, snow, frig in casa, frig în casă, incalzire, încălzire, heating, cold home',
    ['Iarna fără curent sau căldură', 'Winter without power or heating'],
    `
## Păstrează căldura
- Toată familia într-o singură cameră, cea mai mică, cu soare, fără pereți exteriori mulți. Închide ușile spre restul casei.
- Pune pături, cartoane sau folie (chiar și de bule) pe geamuri; prosoape rulate sub uși.
- Un „cort” din pături peste masă sau pat ține mult mai cald.
- Straturi de haine: lână sau fleece, nu bumbac. Căciulă și în casă, șosete groase, mănuși.
- Mâncați des și beți lichide calde: corpul produce căldură din mâncare.
- Dormiți împreună, în sac de dormit, cu sticle de apă caldă (bine închise, înfășurate).
! Nu folosi aragazul, cuptorul, grătarul sau generatorul ca să încălzești casa: monoxid de carbon. Dacă folosești o sobă sau un încălzitor pe gaz, doar unul făcut pentru interior, cu aerisire, și detector de CO.
## Țevile
- Dacă pleci sau nu mai e căldură deloc: închide apa la robinetul principal și golește instalația, ca să nu crape.
## Viscol, afară
- Nu pleca la drum. Dacă rămâi blocat cu mașina: stai în ea, pornește motorul 10 minute pe oră, cu țeava de eșapament curățată de zăpadă și geamul puțin deschis. Leagă ceva colorat de antenă.
`,
    `
## Keep the heat in
- The whole family in one room, the smallest, sunniest, with fewest outside walls. Close doors to the rest of the house.
- Cover windows with blankets, cardboard or plastic (even bubble wrap); rolled towels under doors.
- A blanket "tent" over a table or bed keeps much warmer.
- Layers: wool or fleece, not cotton. A hat even indoors, thick socks, gloves.
- Eat often and have warm drinks: the body makes heat from food.
- Sleep together, in sleeping bags, with hot water bottles (sealed and wrapped).
! Don't heat the house with the gas hob, oven, grill or generator: carbon monoxide. A stove or gas heater only if made for indoor use, ventilated, with a CO alarm.
## Pipes
- If you leave or have no heat at all: shut the main water valve and drain the system so pipes don't burst.
## Blizzard, outside
- Don't travel. If stuck in a car: stay in it, run the engine 10 minutes an hour with the exhaust cleared of snow and a window slightly open. Tie something bright to the antenna.
`),
  ch('blackout', 'disaster', '🔌', 'pana de curent, pană de curent, blackout, power outage, fara curent, fără curent, curent, electricity, generator, baterii, batteries, lanterna, lanternă',
    ['Pană de curent prelungită', 'Long power outage'],
    `
## Primele ore
- Verifică dacă e doar la tine (tablou, vecini). Dacă e general, ascultă radioul.
- Scoate din priză aparatele sensibile (TV, PC, frigider): la revenire pot veni vârfuri de tensiune. Lasă un bec aprins ca să știi când revine.
- Frigiderul și congelatorul închise.
- Pune telefonul pe economie, scade luminozitatea, închide aplicațiile. Încarcă din power bank sau din mașină (cu motorul pornit, afară).
## Apă și căldură
- Blocurile înalte rămân repede fără apă (pompele merg pe curent). Umple tot ce poți la început.
- Centrala pe gaz are nevoie de curent pentru pompă și aprindere: fără curent, nu merge.
## Lumina
- Lanterne frontale și lămpi LED, nu lumânări. O lanternă pusă cu fața în jos pe o sticlă de apă luminează camera.
## Generator
! Doar afară, la peste 6 m de geamuri și uși. Nu-l conecta la prizele casei fără un comutator făcut de electrician: poate omorî electricienii de pe rețea.
## Banii și magazinele
- Bancomatele și cititoarele de card nu merg. Ține cash în bancnote mici.
## După câteva zile
- Gunoiul: saci închiși, departe de casă. Toaleta: vezi capitolul despre igienă.
- Vorbește cu vecinii: împărțiți generatorul, apa, informațiile.
`,
    `
## First hours
- Check if it's only you (fuse box, neighbours). If it's widespread, listen to the radio.
- Unplug sensitive devices (TV, PC, fridge): power can surge when it returns. Leave one lamp on so you know when it's back.
- Keep the fridge and freezer closed.
- Put your phone in power saving, lower brightness, close apps. Charge from a power bank or the car (engine running, outdoors).
## Water and heat
- Tall buildings lose water quickly (pumps need power). Fill everything you can early.
- Gas boilers need power for the pump and ignition: no power, no heat.
## Light
- Head torches and LED lamps, not candles. A torch face down on a water bottle lights up a room.
## Generator
! Outdoors only, over 6 m from windows and doors. Never connect it to house sockets without a transfer switch fitted by an electrician: it can kill line workers.
## Money and shops
- ATMs and card readers won't work. Keep cash in small notes.
## After a few days
- Rubbish: sealed bags away from the house. Toilet: see the sanitation chapter.
- Talk to neighbours: share the generator, water and news.
`),
  ch('nuclear', 'disaster', '☢️', 'nuclear, radiatie, radiație, radiation, radioactiv, radioactive, iod, iodine, iodura, iodură, potassium iodide, cernobil, chernobyl, centrala, centrală, bomba, bombă',
    ['Accident nuclear sau radiații', 'Nuclear accident or radiation'],
    `
## Intră înăuntru, stai înăuntru, stai pe recepție
- Intră în cea mai solidă clădire din apropiere, imediat. Ideal subsol sau mijlocul unui bloc de beton, departe de acoperiș și pereții exteriori.
- Închide geamurile, ușile, ventilația, aerul condiționat.
- Rămâi acolo cel puțin 24 de ore sau până spun autoritățile. Primele ore sunt cele mai periculoase.
## Dacă ai fost afară
- Înainte să intri, scoate stratul de haine de deasupra (scapi de majoritatea contaminării) și pune-l într-un sac închis.
- Spală-te la duș cu săpun și șampon, fără balsam. Dacă nu ai duș, șterge-te cu șervețele umede: mâini, față, păr.
## Mâncare și apă
- Mâncarea și apa din recipiente închise sunt sigure. Șterge ambalajul înainte să-l deschizi.
## Iodul (iodura de potasiu)
! Ia iod DOAR când autoritățile spun și doar doza spusă. Protejează doar tiroida, nu de restul radiației, și are riscuri. Nu folosi tinctură de iod sau sare iodată: nu ajută și pot face rău.
## Informații
- Radio pe baterii. Nu te baza pe zvonuri de pe rețele.
`,
    `
## Get inside, stay inside, stay tuned
- Get into the most solid building nearby, immediately. Ideally a basement or the middle of a concrete building, away from the roof and outer walls.
- Close windows, doors, ventilation and air conditioning.
- Stay there at least 24 hours or until authorities say otherwise. The first hours are the most dangerous.
## If you were outside
- Before going in, take off your outer layer of clothes (removes most contamination) and seal it in a bag.
- Shower with soap and shampoo, no conditioner. With no shower, wipe hands, face and hair with wet wipes.
## Food and water
- Food and water in sealed containers are safe. Wipe the packaging before opening.
## Iodine (potassium iodide)
! Take iodine ONLY when authorities tell you to and only the dose they say. It protects only the thyroid, not from other radiation, and has risks. Don't use iodine tincture or iodised salt: they don't help and can harm.
## Information
- Battery radio. Don't rely on social media rumours.
`),
  ch('chemical', 'disaster', '☣️', 'chimic, chemical, gaz toxic, toxic gas, scurgere, leak, clor, chlorine, amoniac, ammonia, nor toxic, toxic cloud, accident chimic',
    ['Accident chimic, nor toxic', 'Chemical accident, toxic cloud'],
    `
- Dacă vezi un nor, simți un miros puternic sau autoritățile anunță: intră în casă și închide-te.
- Închide geamurile, ușile, ventilația, centrala, hota. Lipește bandă și folie pe crăpături și guri de aerisire.
- Mergi într-o cameră interioară, de preferat la etaj: majoritatea gazelor toxice sunt mai grele decât aerul și stau jos.
- Dacă ești afară: ieși din nor perpendicular pe direcția vântului, apoi în sens opus vântului. Acoperă nasul și gura cu material umed.
- Dacă ai fost atins de substanță: scoate hainele (taie-le, nu le trage peste cap), spală-te cu multă apă și săpun.
- Ochi care ard: clătește 15 minute cu apă curată.
- Ascultă radioul și ieși doar când spun autoritățile, apoi aerisește bine.
`,
    `
- If you see a cloud, smell something strong, or authorities announce it: go inside and shut yourself in.
- Close windows, doors, ventilation, the boiler, the cooker hood. Tape plastic over gaps and vents.
- Go to an inside room, preferably upstairs: most toxic gases are heavier than air and stay low.
- If outside: leave the cloud across the wind, then upwind. Cover nose and mouth with damp cloth.
- If the substance touched you: remove clothes (cut them, don't pull over your head), wash with lots of water and soap.
- Burning eyes: rinse for 15 minutes with clean water.
- Listen to the radio and only go out when authorities say so, then air the place well.
`),
];
