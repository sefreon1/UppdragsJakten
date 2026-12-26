// Innehåll för uppdragstyperna Lyssna, Uppskatta, Läs och minns, Bildgåta och Räkna.
// Lägg gärna till fler rader – generatorerna i missions.js plockar slumpvis.

// ---- Bildgåtor: emoji med svenskt namn och kategori (distraktorer tas ur samma kategori)
export const PICS = [
  ['🐘', 'elefant', 'djur'], ['🦒', 'giraff', 'djur'], ['🦓', 'zebra', 'djur'], ['🦁', 'lejon', 'djur'], ['🐯', 'tiger', 'djur'], ['🐻', 'björn', 'djur'],
  ['🐼', 'panda', 'djur'], ['🐨', 'koala', 'djur'], ['🦘', 'känguru', 'djur'], ['🐒', 'apa', 'djur'], ['🦊', 'räv', 'djur'], ['🐺', 'varg', 'djur'],
  ['🦔', 'igelkott', 'djur'], ['🐿️', 'ekorre', 'djur'], ['🦉', 'uggla', 'djur'], ['🐧', 'pingvin', 'djur'], ['🦩', 'flamingo', 'djur'], ['🦜', 'papegoja', 'djur'],
  ['🐢', 'sköldpadda', 'djur'], ['🐊', 'krokodil', 'djur'], ['🐍', 'orm', 'djur'], ['🐙', 'bläckfisk', 'djur'], ['🦀', 'krabba', 'djur'], ['🐳', 'val', 'djur'],
  ['🐬', 'delfin', 'djur'], ['🦈', 'haj', 'djur'], ['🐌', 'snigel', 'djur'], ['🦋', 'fjäril', 'djur'], ['🐝', 'bi', 'djur'], ['🐞', 'nyckelpiga', 'djur'],
  ['🐄', 'ko', 'djur'], ['🐖', 'gris', 'djur'], ['🐑', 'får', 'djur'], ['🐓', 'tupp', 'djur'], ['🐎', 'häst', 'djur'], ['🦌', 'hjort', 'djur'],
  ['🍎', 'äpple', 'mat'], ['🍌', 'banan', 'mat'], ['🍇', 'vindruvor', 'mat'], ['🍓', 'jordgubbe', 'mat'], ['🍉', 'vattenmelon', 'mat'], ['🍍', 'ananas', 'mat'],
  ['🥕', 'morot', 'mat'], ['🌽', 'majs', 'mat'], ['🥦', 'broccoli', 'mat'], ['🍄', 'svamp', 'mat'], ['🥐', 'croissant', 'mat'], ['🧀', 'ost', 'mat'],
  ['🍕', 'pizza', 'mat'], ['🍔', 'hamburgare', 'mat'], ['🌭', 'korv', 'mat'], ['🍦', 'glass', 'mat'], ['🍩', 'munk', 'mat'], ['🎂', 'tårta', 'mat'],
  ['🥨', 'kringla', 'mat'], ['🍋', 'citron', 'mat'], ['🥑', 'avokado', 'mat'], ['🥥', 'kokosnöt', 'mat'], ['🍒', 'körsbär', 'mat'], ['🥚', 'ägg', 'mat'],
  ['🚲', 'cykel', 'saker'], ['🚗', 'bil', 'saker'], ['🚂', 'tåg', 'saker'], ['✈️', 'flygplan', 'saker'], ['🚁', 'helikopter', 'saker'], ['⛵', 'segelbåt', 'saker'],
  ['🚀', 'raket', 'saker'], ['🎸', 'gitarr', 'saker'], ['🎺', 'trumpet', 'saker'], ['🥁', 'trumma', 'saker'], ['🎈', 'ballong', 'saker'], ['⚽', 'fotboll', 'saker'],
  ['🔑', 'nyckel', 'saker'], ['✂️', 'sax', 'saker'], ['🔨', 'hammare', 'saker'], ['💡', 'glödlampa', 'saker'], ['⏰', 'väckarklocka', 'saker'], ['☂️', 'paraply', 'saker'],
  ['👓', 'glasögon', 'saker'], ['🎩', 'hatt', 'saker'], ['👟', 'sko', 'saker'], ['🧦', 'strumpor', 'saker'], ['📚', 'böcker', 'saker'], ['🕯️', 'ljus', 'saker'],
  ['🌵', 'kaktus', 'natur'], ['🌻', 'solros', 'natur'], ['🌲', 'gran', 'natur'], ['🍁', 'lönnlöv', 'natur'], ['🌈', 'regnbåge', 'natur'], ['⛄', 'snögubbe', 'natur'],
  ['🌙', 'måne', 'natur'], ['⭐', 'stjärna', 'natur'], ['🔥', 'eld', 'natur'], ['🌋', 'vulkan', 'natur'], ['🏔️', 'berg', 'natur'], ['🌊', 'våg', 'natur'],
];

// Par av lika emoji för "Hitta felet" (originalet och en nästan likadan)
export const LOOKPAIRS = [
  ['🐶', '🐱'], ['🍎', '🍅'], ['🌕', '🌝'], ['😀', '😃'], ['🍊', '🍑'], ['⚽', '🏀'], ['🐸', '🐢'], ['🌸', '🌺'], ['🚗', '🚕'], ['🐟', '🐠'],
  ['⭐', '🌟'], ['🍋', '🍌'], ['🐔', '🐤'], ['🎃', '🍊'], ['☀️', '🌞'], ['🍇', '🫐'], ['🐻', '🐼'], ['🔵', '🟣'], ['🟢', '🟩'], ['❤️', '🧡'],
  ['🌲', '🌳'], ['🐝', '🐞'], ['🦆', '🐥'], ['🍪', '🍩'], ['🎈', '🎀'], ['🐭', '🐹'], ['🌙', '🌛'], ['🧁', '🎂'], ['🐳', '🐋'], ['🦊', '🐯'],
];

// ---- Läs och minns
export const NAMES = ['Alva', 'Bosse', 'Cleo', 'Doris', 'Elis', 'Frida', 'Gunnar', 'Hedda', 'Ivar', 'Juno', 'Kalle', 'Lisa', 'Malte', 'Nora', 'Otto', 'Pia', 'Rut', 'Sixten', 'Tilde', 'Ulf', 'Vera', 'Wilmer', 'Ylva', 'Åke', 'Ebba', 'Majken'];
export const PLACES = ['bageriet', 'biblioteket', 'stranden', 'zoo', 'tågstationen', 'marknaden', 'simhallen', 'museet', 'parken', 'loppisen', 'fyren', 'hamnen', 'glasskiosken', 'skogen', 'cirkusen'];
// [en-form, ett-form, plural/bestämd] för att få rätt böjning
export const COLORS3 = [['röd', 'rött', 'röda'], ['blå', 'blått', 'blå'], ['grön', 'grönt', 'gröna'], ['gul', 'gult', 'gula'], ['svart', 'svart', 'svarta'], ['vit', 'vitt', 'vita'], ['rosa', 'rosa', 'rosa'], ['lila', 'lila', 'lila'], ['orange', 'orange', 'orange'], ['brun', 'brunt', 'bruna']];
// [ord, genus 'en'/'ett']
export const BAGITEMS = [['ryggsäck', 'en'], ['paraply', 'ett'], ['halsduk', 'en'], ['mössa', 'en'], ['cykelhjälm', 'en'], ['tröja', 'en'], ['väska', 'en'], ['armband', 'ett'], ['pennskrin', 'ett'], ['regnställ', 'ett'], ['keps', 'en'], ['skärp', 'ett']];
export const SNACKS = ['äpplen', 'bananer', 'kanelbullar', 'morötter', 'smörgåsar', 'päron', 'russinpaket', 'kakor', 'apelsiner', 'mackor'];
export const PETS = [['hund', 'Pricken'], ['katt', 'Morris'], ['papegoja', 'Kapten'], ['kanin', 'Hoppsan'], ['igelkott', 'Taggen'], ['get', 'Bettan'], ['häst', 'Blixten'], ['anka', 'Kvacke'], ['sköldpadda', 'Turbo'], ['marsvin', 'Pipan']];
export const VEHICLES = ['buss', 'cykel', 'spårvagn', 'båt', 'tåg', 'sparkcykel', 'traktor', 'taxi'];
export const MEMOWORDS = ['ficklampa', 'kompass', 'banan', 'paraply', 'nyckel', 'trumpet', 'pingvin', 'ost', 'raket', 'sax', 'gitarr', 'tomat', 'ballong', 'hammare', 'kaktus', 'giraff', 'glass', 'spegel', 'stövel', 'kudde',
  'fotboll', 'pizza', 'anka', 'måne', 'klocka', 'tröja', 'kamera', 'bok', 'sked', 'ljus', 'fjäder', 'snigel', 'karta', 'hjälm', 'flöjt', 'tårta', 'kotte', 'sjöstjärna', 'mössa', 'drake'];
export const MEMOEMOJI = ['🍎', '🚲', '🐸', '⚽', '🎈', '🔑', '🌵', '🍕', '🐧', '🚀', '🎸', '☂️', '🦊', '🍩', '⏰', '🌻', '🐢', '🎩', '🍌', '🦋', '🧀', '⛵', '🐙', '🍓'];

// ---- Uppskatta: [fråga, svar, enhet]. Poäng efter hur nära man kommer.
export const ESTIMATES = [
  ['Hur högt är Eiffeltornet?', 330, 'meter'], ['Hur många ben har en vuxen människa?', 206, 'ben'], ['Hur många invånare har Sverige?', 10.6, 'miljoner'],
  ['Hur lång är en fullvuxen giraff (inklusive huvudet)?', 5.5, 'meter'], ['Hur många tänder har en vuxen människa (med visdomständer)?', 32, 'tänder'],
  ['Hur många kilometer är det mellan Malmö och Kiruna (fågelvägen)?', 1240, 'km'], ['Hur många dagar är en elefant dräktig?', 660, 'dagar'],
  ['Hur många sjöar finns det i Sverige (större än en tennisbana)?', 97000, 'sjöar'], ['Hur gammal blev den äldsta människan någonsin?', 122, 'år'],
  ['Hur många gånger slår ett vuxet hjärta per minut i vila?', 70, 'slag'], ['Hur högt är Kebnekaise?', 2097, 'meter'], ['Hur många länder finns det i världen?', 195, 'länder'],
  ['Hur många tangenter har ett vanligt piano?', 88, 'tangenter'], ['Hur många kilo väger en vuxen afrikansk elefant?', 6000, 'kg'], ['Hur lång är Kinesiska muren (huvudmuren)?', 6300, 'km'],
  ['Hur många meter djupt är Vättern som djupast?', 128, 'meter'], ['Hur många mil är jordens omkrets?', 4000, 'mil'], ['Hur varmt är det på solens yta?', 5500, 'grader'],
  ['Hur många ägg lägger en värphöna per år?', 300, 'ägg'], ['Hur många hårstrån har en människa på huvudet?', 100000, 'hårstrån'], ['Hur många år gammal är jorden?', 4.5, 'miljarder år'],
  ['Hur fort kan en gepard springa?', 110, 'km/h'], ['Hur många liter blod har en vuxen människa?', 5, 'liter'], ['Hur många broar finns det i Stockholm?', 57, 'broar'],
  ['Hur många kilometer är det till månen?', 384000, 'km'], ['Hur många minuter tar det för solljuset att nå jorden?', 8, 'minuter'], ['Hur högt är Turning Torso i Malmö?', 190, 'meter'],
  ['Hur många rutor finns det på ett schackbräde?', 64, 'rutor'], ['Hur många ord finns det ungefär i Svenska Akademiens ordlista?', 126000, 'ord'], ['Hur många liter vatten dricker en elefant per dag?', 150, 'liter'],
  ['Hur många ben har en tusenfoting oftast (vanlig svensk art)?', 30, 'ben'], ['Hur långt kan en känguru hoppa i ett skutt?', 8, 'meter'], ['Hur många kilometer är Göta kanal?', 190, 'km'],
  ['Hur många ton väger en blåval?', 150, 'ton'], ['Hur långt är ett maratonlopp?', 42, 'km'], ['Hur många öar finns det i Stockholms skärgård?', 30000, 'öar'],
  ['Hur många procent av jordens yta täcks av vatten?', 71, 'procent'], ['Hur många sekunder går det på en timme?', 3600, 'sekunder'], ['Hur många människor bor på jorden?', 8.1, 'miljarder'],
  ['Hur lång är en vuxen blåval?', 28, 'meter'], ['Hur många år kan en sköldpadda (jättesköldpadda) bli?', 150, 'år'], ['Hur hög är Globen (Avicii Arena)?', 85, 'meter'],
  ['Hur många kilo kan en myra lyfta i förhållande till sin egen vikt? (gånger sin vikt)', 50, 'gånger'], ['Hur många fönster har Empire State Building?', 6500, 'fönster'], ['Hur många pinnar finns det i en vanlig tändsticksask?', 40, 'stickor'],
];

// ---- Räkna i verkligheten: [text, env, kort namn för facit/granskning]
export const COUNTS = [
  ['Räkna fönstren på närmaste hus (den sida ni ser).', 'outdoor'], ['Räkna hur många trappsteg det är i närmaste trappa.', 'any'],
  ['Räkna alla dörrar ni kan se härifrån.', 'any'], ['Räkna hur många stolar som finns i rummet ni är i.', 'indoor'],
  ['Räkna lamporna i taket där ni står.', 'indoor'], ['Räkna hur många träd ni kan se härifrån (max 50).', 'outdoor'],
  ['Räkna alla eluttag i rummet.', 'indoor'], ['Räkna hur många parkerade bilar ni ser.', 'outdoor'],
  ['Räkna knapparna på era jackor/tröjor – hela laget tillsammans.', 'any'], ['Räkna hur många skor som står i närmaste hall.', 'indoor'],
  ['Räkna hur många fönsterrutor som finns i rummet.', 'indoor'], ['Räkna hur många skyltar ni kan se.', 'outdoor'],
  ['Räkna böckerna på en hylla (välj en).', 'indoor'], ['Räkna stenplattorna längs en rad på närmaste gång eller trottoar.', 'outdoor'],
  ['Räkna hur många kuddar som finns i rummet/huset.', 'indoor'], ['Räkna hur många blommor som finns i en rabatt (välj en).', 'outdoor'],
  ['Räkna hur många tavlor eller bilder som hänger på väggarna.', 'indoor'], ['Räkna alla hjul ni kan se (bilar, cyklar, barnvagnar …).', 'outdoor'],
];
export const TALLIES = [
  ['Räkna bilar som kör förbi på', 'outdoor'], ['Räkna fåglar ni ser på', 'outdoor'], ['Räkna människor som går förbi på', 'outdoor'],
  ['Räkna hur många gånger lagledaren blinkar på', 'any'], ['Räkna hur många ord som börjar på S ni säger tillsammans på', 'any'], ['Räkna cyklar som passerar på', 'outdoor'],
  ['Räkna hur många gånger någon i laget skrattar på', 'any'], ['Räkna hur många röda saker ni hittar i rummet på', 'indoor'],
];
export const COLLECTS = [
  ['stenar', 'outdoor'], ['löv', 'outdoor'], ['pinnar', 'outdoor'], ['kottar', 'outdoor'], ['pennor', 'indoor'], ['skedar', 'indoor'], ['strumpor', 'indoor'],
  ['böcker', 'indoor'], ['mynt', 'any'], ['saker som är gröna', 'any'], ['saker som börjar på B', 'any'], ['saker som är runda', 'any'], ['blad gräs', 'outdoor'], ['leksaker', 'indoor'],
];
export const PACES = [
  ['mellan två lyktstolpar', 'outdoor'], ['över rummet ni är i (vägg till vägg)', 'indoor'], ['till närmaste träd', 'outdoor'], ['längs närmaste korridor eller hall', 'indoor'],
  ['runt ett bord', 'indoor'], ['till närmaste soptunna', 'outdoor'], ['från ytterdörren till brevlådan', 'outdoor'], ['från kylskåpet till ytterdörren', 'indoor'],
];
export const COMPARES = [
  [['bilar', 'cyklar'], 'outdoor'], [['fönster', 'dörrar'], 'any'], [['stolar', 'bord'], 'indoor'], [['röda saker', 'blå saker'], 'any'], [['träd', 'lyktstolpar'], 'outdoor'],
  [['böcker', 'skor'], 'indoor'], [['lampor', 'fönster'], 'indoor'], [['vita bilar', 'svarta bilar'], 'outdoor'],
];
