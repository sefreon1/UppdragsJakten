// =================== FOTOJAKT-LISTOR & AGENTORDRAR ===================

// Fotojakt-listor: laget fotar 5–10 saker, och ett collage skickas till Högkvarteret.
// env: 'any' | 'outdoor' | 'indoor'.  items: lista eller funktion (n, verktyg) => lista
export const HUNTS = [
  { name: 'Regnbågsjakten', emoji: '🌈', env: 'any', intro: 'Hitta saker i regnbågens alla färger!',
    items: ['något rött', 'något orange', 'något gult', 'något grönt', 'något blått', 'något lila', 'något rosa', 'något svart', 'något vitt', 'något brunt', 'något guldfärgat', 'något grått'] },
  { name: 'Formjakten', emoji: '🔷', env: 'any', intro: 'Hitta former överallt omkring er!',
    items: ['något runt', 'något fyrkantigt', 'något trekantigt', 'något hjärtformat', 'något stjärnformat', 'något ovalt', 'något randigt', 'något prickigt', 'något rutigt', 'något spiralformat', 'något sexkantigt'] },
  { name: 'Alfabetsjakten', emoji: '🔤', env: 'any', intro: 'Hitta saker som börjar på bokstäverna i tur och ordning!',
    items: (n, { ri }) => { const L = 'ABDEFGHKLMNOPRSTV'; const s = ri(0, L.length - n); return [...L.slice(s, s + n)].map((c) => `något som börjar på ${c}`); } },
  { name: 'Naturbingo', emoji: '🌲', env: 'outdoor', intro: 'Ut i naturen, agenter!',
    items: ['en kotte', 'ett löv', 'en sten större än en näve', 'en pinne formad som en bokstav', 'en blomma', 'en fjäder', 'mossa', 'ett grässtrå längre än en hand', 'ett bär eller en bärbuske', 'en svamp', 'ett spår i marken', 'en insekt eller ett litet kryp', 'bark med fint mönster', 'ett moln som liknar något'] },
  { name: 'Stadsjakten', emoji: '🏙️', env: 'outdoor', intro: 'Spana in omgivningen!',
    items: ['en skylt med en pil', 'en cykel', 'en lyktstolpe', 'en brevlåda', 'ett staket', 'en bänk', 'en papperskorg', 'en flagga', 'ett vägmärke', 'en dörr med nummer', 'ett fönster med blommor', 'en bil i en ovanlig färg', 'en brunnslock', 'en trappa'] },
  { name: 'Hemmajakten', emoji: '🏠', env: 'indoor', intro: 'Leta igenom huset (snällt – och städa efter er)!',
    items: ['en sked', 'en bok med blått omslag', 'en udda strumpa', 'en kudde', 'en tandborste', 'en nyckel', 'en kopp', 'en penna', 'en leksak', 'en fjärrkontroll', 'en kastrull', 'något i burk', 'en sak som behöver batterier', 'en tavla'] },
  { name: 'Sinnesjakten', emoji: '👃', env: 'any', intro: 'Använd alla sinnen!',
    items: ['något mjukt', 'något hårt', 'något som luktar gott', 'något som låter', 'något kallt', 'något varmt', 'något strävt', 'något blankt', 'något kladdigt', 'något lätt som en fjäder', 'något tungt', 'något surt eller salt'] },
  { name: 'Sifferjakten', emoji: '🔢', env: 'any', intro: 'Hitta siffrorna i ordning – på skyltar, klockor, förpackningar …',
    items: (n) => Array.from({ length: n }, (_, i) => `siffran ${i + 1}`) },
  { name: 'Agentutrustningen', emoji: '🕵️', env: 'any', intro: 'Samla ihop utrustning till ett hemligt uppdrag!',
    items: ['något att förklä sig med', 'något att skriva hemliga meddelanden med', 'något som lyser', 'något att gömma saker i', 'något som kan ge en signal', 'något som ser ut som en hemlig apparat', 'något att titta igenom', 'något superlitet', 'något som kan användas som rep', 'något riktigt gammalt', 'en hemlig "nyckel"', 'mat för en lång spaning'] },
  { name: 'Lagselfies', emoji: '🤳', env: 'any', intro: 'Ta lagbilder – hela laget ska synas varje gång!',
    items: ['laget som gör en våg', 'laget som ser chockat ut', 'laget som superhjältar', 'laget som låtsas sova', 'laget mitt i en dans', 'laget med tummarna upp', 'laget med tungorna ute', 'laget som statyer', 'laget som tittar uppåt', 'laget som arga pirater', 'laget som robotar', 'laget som ett rockband'] },
  { name: 'Djurjakten', emoji: '🐾', env: 'any', intro: 'Hitta djur – riktiga, på bild eller som leksak!',
    items: ['en hund', 'en katt', 'en fågel', 'en fisk', 'en häst', 'en björn', 'en insekt', 'ett djur på en förpackning', 'ett gosedjur', 'ett djur som inte finns i Sverige', 'en dinosaurie', 'ett djur som simmar'] },
  { name: 'Kökssafari', emoji: '🍳', env: 'indoor', intro: 'Kockagenter – till köket!',
    items: ['något rött att äta', 'en visp', 'något som kommer från ett annat land', 'en kryddburk', 'något som börjar på samma bokstav som ditt namn', 'något frysat', 'något runt att äta', 'en burk med lock', 'något sött', 'något grönt att äta', 'en slev', 'något som är gjort av glas'] },
];

// Roliga ordrar för GPS- och kedjeuppdrag: start visas när man ger sig av, end när uppdraget är klart.
export const GPS_QUIRKS = [
  { start: 'Är det kallt ute? Då ska alla ha mössa på sig innan ni går! 🧢', end: 'Nu får ni ta av er mössorna om ni vill. 😎' },
  { start: 'Regnar det? Då MÅSTE minst en i laget plaska i en vattenpöl på vägen! 💦', end: 'Hoppas ni plaskade ordentligt! 🐸' },
  { start: 'Glöm inte att ta med en diskborste! 🪥 Den är superviktig för uppdraget.', end: 'Diskborsten behövdes visst inte … Glöm inte att lämna tillbaka den! 😄' },
  { start: 'Ta med en sked. Ni kommer att behöva den. Kanske. 🥄', end: 'Skeden var inte alls nödvändig. Lägg tillbaka den i lådan!' },
  { start: 'Gå hela vägen som pingviner! 🐧', end: 'Ni får gå som människor igen.' },
  { start: 'Den som går först ska nynna på en låt hela vägen. 🎵', end: 'Vilken låt var det? Högkvarteret undrar!' },
  { start: 'Halvvägs: gör en high five med alla i laget! ✋', end: 'Snyggt lagarbete! 🙌' },
  { start: 'Ta med en strumpa som maskot för uppdraget. 🧦', end: 'Strumpmaskoten har gjort sitt. Tillbaka i lådan med den!' },
  { start: 'Är det soligt? Solglasögon på – riktiga agenter ser coola ut. 🕶️', end: 'Uppdrag utfört med stil.' },
  { start: 'Hälsa artigt på första fågeln ni ser på vägen. 🐦', end: 'Fågeln hälsar tillbaka (troligen).' },
  { start: 'Viska hela vägen – ni får inte bli upptäckta! 🤫', end: 'Nu får ni prata normalt igen.' },
  { start: 'Den yngsta i laget bestämmer vägen dit. 🧒', end: 'Snyggt navigerat!' },
  { start: 'Ta med en kudde. Man vet aldrig. 🛏️', end: 'Det visade sig att man visste: kudden behövdes inte. Lägg tillbaka den!' },
  { start: 'Blåser det? Kolla vilket håll vinden blåser ifrån och berätta det för laget. 🌬️', end: 'Meteorologer i laget? Bra jobbat.' },
  { start: 'Räkna hur många hundar ni ser på vägen. 🐕', end: 'Hur många blev det? Kom ihåg siffran – Högkvarteret kan fråga!' },
  { start: 'Hitta en pinne på vägen – den är nu lagets trollstav. 🪄', end: 'Trollstaven har gjort sitt. Lämna tillbaka den till naturen!' },
  { start: 'Ta med en sked och ett ägg … nej förresten, bara skeden. 🥄', end: 'Lämna tillbaka skeden! (Ägget slapp ni.)' },
  { start: 'Den äldsta i laget hittar på en hemlig visselsignal för laget. 😗', end: 'Använd signalen resten av spelet!' },
  { start: 'Är det mörkt? Ta med en ficklampa – eller använd mobilens. 🔦', end: 'Släck lampan, agenter. Uppdraget är klart.' },
  { start: 'Gå baklänges de första tio stegen. Försiktigt! 🔙', end: 'Bra balans!' },
  { start: 'Bär något på huvudet hela vägen – en mössa, en bok eller en kastrull! 🍲', end: 'Ni kan ta ner det från huvudet nu. Lämna tillbaka kastrullen!' },
  { start: 'Snöar det? Gör en snöboll på vägen – men kasta den inte på någon! ❄️', end: 'Snöbollen kan släppas nu. 😇' },
  { start: 'Ta med en tom toarulle som kikare. 🔭', end: 'Spaningskikaren var mest för syns skull. Släng den i återvinningen!' },
];

// Ordrar som ibland dyker upp på vanliga uppdrag
export const OTHER_QUIRKS = [
  { start: 'Agentorder: lös uppdraget med en hatt eller mössa på huvudet. 🎩', end: 'Hatten kan åka av nu.' },
  { start: 'Agentorder: den som svarar måste prata med en annan dialekt. 🗣️', end: 'Tack för underhållningen!' },
  { start: 'Agentorder: hämta en diskborste innan ni börjar. 🪥', end: 'Diskborsten behövdes inte. Lämna tillbaka den! 😄' },
  { start: 'Agentorder: alla ska stå på ett ben medan ni löser det här. 🦩', end: 'Ni får sätta ner foten nu.' },
  { start: 'Agentorder: säg "hemligt, hemligt" innan ni svarar. 🤐', end: 'Hemligt avklarat.' },
  { start: 'Agentorder: hämta en frukt eller grönsak och använd den som mikrofon. 🥕🎤', end: 'Lämna tillbaka mikrofonen till kylen!' },
  { start: 'Agentorder: den yngsta har sista ordet om svaret. 🧒', end: 'Bra lyssnat!' },
  { start: 'Agentorder: den äldsta får inte säga något – bara peka. 🤐', end: 'Nu får alla prata igen.' },
  { start: 'Agentorder: ta med en gaffel till nästa uppdrag. 🍴', end: 'Gaffeln behövdes inte. Tillbaka till kökslådan med den!' },
];
