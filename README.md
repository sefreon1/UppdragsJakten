# 🕵️ UppdragsJakten

Ett lagspel i mobilen för alla åldrar (10–70 år). Lagen löser gåtor, knäcker koder, fotar saker, letar upp hemliga GPS-punkter inom 100 meter, söker fakta på nätet och klarar agentprov. Högst poäng när alla uppdrag är klara vinner, inte det snabbaste laget.

**Spela:** https://sefreon1.github.io/UppdragsJakten/

---

## Så går ett spel till

1. **Spelledaren** (Högkvarteret) öppnar sidan och trycker **Skapa nytt spel**.
2. Spelledaren skapar lagen och väljer:
   - utomhus, inomhus eller båda
   - antal uppdrag (12 ≈ 1 timme)
   - om fotobidrag ska godkännas automatiskt
3. Varje lag har en **QR-kod för lagledaren**. Spelledaren visar den eller delar länken.
4. **Lagledaren** skannar koden och visar sin egen QR-kod, så att **deltagarna** kan gå med.
5. Spelledaren trycker **STARTA SPELET**.
6. Spelledaren godkänner foton och teckningar live och kan visa topplistan på storbild (📺).
7. När lagen är klara trycker spelledaren **Avsluta spelet**, och pallen visas.

> 💡 Spara adminlänken (🔑-knappen). Med den kan du öppna Högkvarteret igen från en annan enhet.

## Poäng

| Händelse | Poäng |
|---|---|
| Klarat uppdrag | **3** |
| Snabbhet (inom normaltid / 2× / 3×) | **+3 / +2 / +1** |
| Varje fel försök | **−1** (minst 1 poäng om man klarar det) |
| **Max per uppdrag** | **6** |
| 3 fel försök | 0 poäng, **15 sekunders straff**, sedan ett nytt liknande uppdrag |
| Bonuskuvert (lagkamrater) | +2 om det går snabbt, annars +1 |

**Vinnare:** lag som klarat alla uppdrag rankas först. Bland dem vinner det med högst poäng.

Alla lag får **samma typer av uppdrag i samma ordning, men med olika innehåll**. Det blir rättvist utan att man kan fuska genom att titta på grannlaget.

## Uppdragstyper

| Typ | Exempel |
|---|---|
| 🧩 Gåta | "Vad blir blötare ju mer det torkar?" |
| 🎬 Emoji-rebus | 🦁👑 → Lejonkungen, 🍎⬇️🌳 → ordspråk |
| 🧠 Snabbquiz | Flervalsfrågor som blandar generationer |
| 🔎 Nätjakt | "Vilket år invigdes Eiffeltornet?" (får googla) |
| 🔐 Knäck koden | Caesarchiffer, morse, A=1, spegelalfabet, anagram, baklänges |
| ⚙️ Hjärngympa | Talserier, emoji-matte, klockgåtor, åldersgåtor, "udda ut" |
| 📸 Fotojakt | "Fota laget som en mänsklig pyramid", "Fota något rött med siffror på" |
| 🎨 Rita | Rita en drake på skärmen, och Högkvarteret bedömer |
| 📍 Spaning ute | Gå till hemlig punkt (pil och karta), varmt/kallt, kompassuppdrag, triangelrutt (allt inom 30–90 m) |
| 🎮 Agentprov | Stoppa klockan på exakt 7,00 s, minnessekvens, hitta dubbelagenten, fånga spioner, huvudräkning |
| 🤸 Rörelse | Skaka telefonen, balansera den platt, hoppa (med tryckvariant om sensor saknas) |

Många uppdrag skapas med slump ur mallar, så det blir tusentals varianter och olika uppdrag varje gång.

---

## 🔧 Installation (en gång, ca 10 minuter)

Sidan ligger på **GitHub Pages**. För att flera telefoner ska kunna spela tillsammans behövs en gratis **Firebase**-databas. Utan Firebase körs spelet i **demoläge**, där allt bara sparas i den egna webbläsaren. Det är bra för att prova, men det går inte att spela från olika telefoner.

### 1. Skapa Firebase-projekt
1. Gå till <https://console.firebase.google.com> och logga in med ett Google-konto.
2. Välj **Skapa ett projekt** och ge det ett namn, till exempel `uppdragsjakten`. Google Analytics behövs inte.
3. Välj **Build → Firestore Database → Create database**.
   - Välj en plats nära dig, till exempel `europe-north1` (Finland) eller `eur3`.
   - Välj **Production mode**.
4. Gå till fliken **Regler (Rules)**, ersätt innehållet med det som står i filen [`firestore.rules`](firestore.rules) och tryck **Publish**.

### 2. Koppla spelet till Firebase
1. Gå till **Projektinställningar ⚙️ → Allmänt → Dina appar** och klicka på webbikonen **`</>`**.
2. Ge appen ett namn. Firebase Hosting behövs inte. Klicka på **Registrera**.
3. Kopiera värdena i `firebaseConfig` (apiKey, authDomain, projectId …).
4. Öppna [`js/config.js`](js/config.js) här på GitHub, klicka på pennan ✏️, klistra in värdena och spara med **Commit changes**.

> Firebase-nyckeln för webbappar är inte hemlig. Den får synas i koden, och skyddet sköts av reglerna.

### 3. Slå på GitHub Pages
**Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)` → Save.**
Efter någon minut ligger spelet på `https://sefreon1.github.io/UppdragsJakten/`.

### Gratisnivån räcker
Firebase gratisnivå (Spark) ger 50 000 läsningar och 20 000 skrivningar per dygn. Det räcker gott för flera spel om dagen med 5–10 lag. Foton komprimeras (cirka 50 kB) och sparas direkt i databasen, så **Firebase Storage behövs inte**.

---

## ✍️ Lägg till egna uppdrag

All text finns i [`js/bank.js`](js/bank.js). Öppna filen på GitHub, klicka på ✏️ och lägg till rader:

```js
// Gåta: [fråga, [godkända svar], ledtråd]
['Vad har ett öga men kan inte se?', ['nål', 'synål'], 'Man syr med den.'],

// Quiz: [fråga, [RÄTT svar först, fel, fel, fel]]  (ordningen blandas i spelet)
['Vilken planet är störst?', ['Jupiter', 'Saturnus', 'Jorden', 'Mars']],

// Nätjakt med siffersvar: [fråga, [svar], { num: värde, tol: tillåten avvikelse }]
['Vilket år sjönk Titanic?', ['1912'], { num: 1912, tol: 0 }],

// Emoji: [emojis, kategori, [svar]]  eller  { kw: [nyckelord som alla måste finnas med] }
['🦁👑', 'Film', ['lejonkungen']],
```

Svarskontrollen tål små stavfel, stor/liten bokstav och å/ä/ö skrivet som a/o.

## Testa lokalt

```bash
python3 -m http.server 8000
# öppna http://localhost:8000/?demo  (tvingar demoläge även om Firebase är inställt)
```

## Teknik

- Ren HTML, CSS och JavaScript (ES-moduler). Inget byggsteg, så det fungerar direkt på GitHub Pages.
- Firebase Firestore för realtidsdata. Biblioteken ligger i `vendor/`, tillsammans med Leaflet (karta) och qrcode-generator.
- Kartbilder från © OpenStreetMap.
- GPS, kompass och rörelsesensorer via webbläsarens egna API:er. iPhone frågar om lov första gången.

| Fil | Innehåll |
|---|---|
| `js/app.js` | Vyer: start, Högkvarteret, anslut, spela, storbild |
| `js/engine.js` | Poängregler, försök, straff, rangordning |
| `js/missions.js` | Uppdragsgenerator och planering |
| `js/bank.js` | Uppdragsbanken (frågor, gåtor, fotouppdrag …) |
| `js/play.js` | Visning av uppdrag och svarsinmatning |
| `js/geo.js` | GPS-uppdragen |
| `js/games.js` | Minispel och rörelseprov |
| `js/art.js` | SVG-grafik |
| `js/db.js` | Datalager (Firebase eller demoläge) |

**Säkerhet:** spelet saknar inloggning. Den som har en spellänk kan i teorin ändra i det spelet. Det räcker för ett sällskapsspel, men spara inga känsliga uppgifter i det.
