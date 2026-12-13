# Mit budget – sådan sætter du det op

Appen består af nogle få filer:

| Fil | Hvad den gør |
|---|---|
| `index.html` | Hele appen |
| `functions/api/backup/[id].js` | Den lille Cloudflare-funktion til automatisk backup |
| `sw.js`, `manifest.webmanifest`, ikonerne | Gør, at appen kan lægges på hjemmeskærmen og virker uden net |
| `_headers` | Sørger for, at nye versioner slår igennem med det samme |

Vigtigt: Behold mappestrukturen præcis, som den er, også mappen `functions/api/backup/` med filen `[id].js` (med firkantede parenteser i navnet).

---

## 1. Læg filerne på GitHub

1. Opret et nyt repository på GitHub, f.eks. `vibeke-budget`. Det må gerne være privat.
2. Upload alle filerne fra zip-filen (Add file → Upload files), og behold mapperne.

Der kommer aldrig nogen data i GitHub. Den indeholder kun koden.

## 2. Opret Pages-projektet i Cloudflare

1. Gå til Cloudflare-dashboardet → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Vælg repoet `vibeke-budget`.
3. Byggeindstillinger:
   - Framework preset: **None**
   - Build command: *(tom)*
   - Build output directory: **/**
4. Tryk **Save and Deploy**. Du får en adresse, f.eks. `vibeke-budget.pages.dev`.

## 3. Slå backup til (KV)

1. I dashboardet: **Storage & Databases → KV → Create** og kald den `mitbudget-backup`.
2. Gå til Pages-projektet → **Settings → Bindings → Add → KV namespace**.
   - Variable name: **`BUDGET_KV`** (præcis sådan)
   - KV namespace: `mitbudget-backup`
3. Gå til **Deployments** og lav en ny udrulning (Retry deployment), så bindingen bliver aktiv.

Menunavnene i Cloudflare ændrer sig en gang imellem, men det er de tre ting, der skal ske: et Pages-projekt fra Git, et KV-lager og en binding, der hedder `BUDGET_KV`.

*Alternativ uden GitHub:* fra mappen kan du køre `npx wrangler pages deploy .`. Det tager også funktionen med.

## 4. Test det selv først

1. Åbn adressen i Safari på din egen iPhone, og gå guiden igennem med opdigtede tal.
2. Prøv **Mere → Backup og ny telefon → Slå automatisk backup til**. Der skal stå "Slået til · Senest gemt …".
   - Står der "Backup-tjenesten svarer ikke", mangler KV-bindingen eller den nye udrulning (trin 3).
3. Når du er tilfreds: **Mere → Start forfra**, så appen er tom til Vibeke.

## 5. Sådan kommer den på Vibekes iPhone

1. Åbn adressen i **Safari** (ikke Chrome).
2. Tryk på del-ikonet → **Føj til hjemmeskærm**.
3. Åbn appen fra ikonet på hjemmeskærmen, og gå guiden igennem sammen.
4. Slå automatisk backup til, og gem gendannelseskoden i appen **Adgangskoder** (eller på papir).

## Ny telefon

Åbn adressen i Safari på den nye telefon, føj til hjemmeskærm, og tryk på **"Har du en gendannelseskode?"** på velkomstskærmen. Skriv koden, så er alt tilbage.

## Opdateringer

Ret filerne i GitHub, så udruller Cloudflare automatisk. Vibekes data bliver liggende, for de ligger på hendes telefon og (krypteret) i KV, ikke i koden. Så længe adressen er den samme, sker der ikke noget med dem.

## Privatliv

- Tallene bliver krypteret på telefonen med gendannelseskoden, før de sendes til Cloudflare. I KV kan du kun se uforståelige data, og du kan ikke læse Vibekes økonomi.
- Mister hun koden, kan backuppen ikke åbnes, heller ikke af dig. Så det er vigtigt, at koden bliver gemt.
- Cloudflares gratis-niveau er rigeligt. Appen gemmer kun backup et par sekunder efter, at der er tastet noget.

## Daglig påmindelse (valgfrit)

Appen kan ikke selv sende notifikationer stabilt på iPhone, men det kan appen **Genveje**:

1. Genveje → **Automatisering** → **+** → **Tidspunkt på dagen**.
2. Kl. 20:00, **Dagligt**, **Kør med det samme** → Næste.
3. **Ny tom automatisering** → **Tilføj handling** → søg "notifikation" → **Vis notifikation**.
4. Tekst: "Har du købt noget i dag? Skriv det i Mit budget 🌱".

Lav gerne en mere om søndagen: "Tid til at tjekke med banken". Vejledningen findes også i appen under **Mere → Daglig påmindelse**.
