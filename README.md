# Unplugged Board

La bacheca di Unplugged: **Jobs**, **Rooms** (e presto **Marketplace**) per la community di Perth.
Mobile-first, in inglese per gli utenti, gratis da far girare.

- **Visitor** (non loggato): vede gli annunci e i filtri, ma non i contatti.
- **Member**: login con Google + Community Access Code → vede contatti e link originali.
- **Staff**: carica, modifica, archivia, rinnova gli annunci; gestisce le richieste di rimozione.
- **Admin**: come lo staff, più cambiare il codice di accesso e aggiungere/togliere staff.

---

## Cosa possono fare i membri

1. **Login con Google** (bottone in alto a destra o tab **Me**).
2. **Me → Job profile**: 5 passaggi brevi (dati, visto e obiettivi, patente e ticket, esperienze,
   inglese e punti di forza). Si compila **una volta sola** e si aggiorna quando si vuole.
3. **Me → My CVs**: fino a 3 CV (PDF, max 2 MB), ognuno con le categorie per cui va bene
   (es. "Hospitality CV"). Sono privati: li vede solo il proprietario.
4. Su un annuncio di lavoro: **Apply with Unplugged** →
   - sceglie il CV (il sito propone quello adatto alla categoria del lavoro);
   - **Write it for me**: l'AI scrive email (o messaggio breve) usando solo i dati del profilo;
   - **Send from my Gmail**: l'email parte **dalla Gmail del membro** con il CV allegato in automatico
     (la prima volta Google chiede il permesso di *solo invio*); la ritrova nella sua cartella "Inviati" e
     le risposte arrivano a lui. In alternativa: **Open email app** (allega il CV a mano).
   - Se l'annuncio ha solo un telefono: messaggio pronto su **WhatsApp** o **SMS**, poi
     **Then send my CV** per mandare il PDF nella stessa chat.
   - Se c'è solo un link: copia della cover letter + apertura del sito dell'annuncio.
5. **Me → Applications**: lo storico delle candidature. **Saved**: gli annunci salvati col segnalibro.

Limiti: 15 bozze AI al giorno e 10 candidature via Gmail al giorno per membro; una sola email per
annuncio, e solo all'indirizzo di contatto dell'annuncio (nessuno può usare il sito per scrivere ad altri).

---

## Guida per lo staff

### Caricare annunci (Quick Add con screenshot)

1. Dal computer (consigliato) o dal telefono: **Staff** → **New listings — from screenshots**.
2. Aggiungi **fino a 24 immagini alla volta**, anche di annunci diversi (screenshot dei post Facebook,
   locandine, foto vere delle stanze):
   - **dal computer**: trascinale nel riquadro, oppure fai lo screenshot con **Win+Shift+S**
     (Mac: **Cmd+Ctrl+Shift+4**) e incollalo con **Ctrl+V** (Mac: **Cmd+V**) — uno dopo l'altro;
   - **dal telefono**: tocca il riquadro e scegli dalla galleria.
   **Mettile in ordine**: gli screenshot di un post, poi le sue foto, poi il post successivo. Puoi
   spostare un'immagine con le frecce ‹ › e toglierla con la ×.
3. **Read with AI** (fino a un minuto). L'AI capisce quanti annunci ci sono, unisce gli screenshot dello
   stesso post e attacca le foto alla stanza giusta.
4. Compare una **card per ogni annuncio trovato**, con per ognuna: Publish / Draft / Skip.
   - Quelli con ⚠️ (possibile truffa) o **Possible duplicate** sono impostati su **Draft**.
   - **Edit now** apre l'annuncio nel form completo per correggerlo prima di pubblicare.
5. **Publish N · draft N** crea tutto. Le bozze le trovi in **Staff → Drafts** (con **Publish all**).
6. Se l'AI trova un solo annuncio, si apre direttamente il form compilato da controllare.

A ogni pubblicazione il sito crea l'**immagine di anteprima** dell'annuncio per WhatsApp (titolo, paga,
zona, logo). Gli screenshot non vengono mai salvati: vanno solo all'AI.

**Piano B — Claude Project:** su claude.ai crea un Project "Unplugged Board" e incolla nelle
*Project instructions* il contenuto di [`extraction-prompt.md`](extraction-prompt.md). Poi incolli lì
gli screenshot, copi il JSON che risponde e lo incolli in **Paste JSON** → **Fill the form**.

### Pubblicare su WhatsApp

Su ogni scheda (e nella lista Staff) c'è **Copy for WhatsApp**: copia un messaggio già pronto
(titolo, paga/prezzo, data, requisiti + un solo link). Incollalo nel sottogruppo giusto:

| Sottogruppo | Cosa |
|---|---|
| Jobs Board | Jobs, tutte le categorie tranne Farm & Regional |
| Farm Jobs | Jobs Farm & Regional o "417 likely eligible" |
| Rooms | Rooms |

**Share** apre direttamente la condivisione del telefono (WhatsApp compreso).

### Riepilogo giornaliero per WhatsApp

**Staff → WhatsApp daily digest**: un messaggio pronto per ogni gruppo (Jobs Board, Farm Jobs, Rooms) con
tutto quello pubblicato nelle ultime 24 ore. **Copy** o **Share** → incolla nel gruppo.

### Segnalazioni dei membri

Sotto ogni annuncio i membri loggati possono segnalare **"already taken"** o **"looks like a scam"**.
- Con **2 segnalazioni "taken"** da persone diverse l'annuncio viene **nascosto** in automatico.
- In **Staff → Reports** decidi: **Keep live** (torna visibile) o **Take down** (archiviato).

### Pulizia automatica

Quando lo staff apre la pagina Staff, il sito archivia gli annunci scaduti da più di 3 giorni e cancella
le foto di quelli archiviati da più di 30 giorni (per restare nei limiti gratuiti).

### Moderare

Nella pagina **Staff**:

- **Live / Expired / Drafts / Archived**: le liste degli annunci.
- **Renew**: l'annuncio torna valido per altri 10 (jobs) o 14 (rooms) giorni da oggi.
- **Archive**: lo toglie dalla bacheca senza cancellarlo.
- **Delete**: lo cancella per sempre.
- **Edit**: modifica qualsiasi campo.
- **Removal requests**: in alto compaiono le richieste di rimozione (anche da non membri).
  Controlla, archivia/cancella l'annuncio se serve e premi **Done**.

**Scadenze automatiche** (contate dalla **data del post Facebook**; se manca, dalla pubblicazione):
Jobs 10 giorni · Rooms 14 giorni · Marketplace 30 giorni. Gli annunci scaduti spariscono da soli
dalla bacheca. Se metti una data troppo vecchia il form ti avvisa che l'annuncio sarebbe già scaduto.

### Community Access Code (solo Admin)

All'inizio il codice è **spento**: chiunque faccia login con Google vede i contatti (i visitatori
non loggati no).

- **Attivarlo o cambiarlo:** **Staff → Admin → Community Access Code** → scrivi il codice →
  **Set code** / **Change**. Da quel momento **tutti i membri** (non lo staff) devono inserire il
  codice: condividilo nei gruppi WhatsApp. Non distingue maiuscole/minuscole.
- **Spegnerlo di nuovo:** **Turn the code off**.

### Aggiungere o togliere staff (solo Admin)

**Staff → Admin → Staff** → scrivi l'email **Google** della persona → *Staff* o *Admin* → **Add**.
Se non ha mai fatto login, diventa staff al primo login. **Remove** la riporta a membro normale.

### Zone e suburb

La zona viene assegnata automaticamente dal suburb usando la tabella `suburb_zones`
(circa 370 suburb di Perth e città del WA). Per aggiungere o correggere un suburb:
Supabase → **Table Editor** → `suburb_zones` → *Insert row* (suburb in minuscolo, es. `osborne park`;
zone = uno di `cbd`, `north`, `south`, `east`, `freo`, `south-west`, `wheatbelt`, `great-southern`,
`pilbara-kimberley`, `goldfields`, `rest-wa`, `nsw`, `vic`, `qld`, `sa`, `tas`, `nt`, `act`).

---

## Setup tecnico (una volta sola)

Tutto gratuito, nessuna carta di credito necessaria (tranne il dominio).

### 1. Supabase (database + login)

1. Crea un account su [supabase.com](https://supabase.com) → **New project**
   - Name: `unplugged-board` · Region: **Sydney (ap-southeast-2)** · salva la password del database.
2. **SQL Editor** → incolla `supabase/migrations/0001_init.sql` → **Run**.
   Poi, uno alla volta, `0002_suburb_zones.sql`, `0003_optional_access_code.sql`,
   `0004_profiles_applications.sql`, `0005_listing_photos.sql` e `0006_reports.sql` → **Run**.
3. Sempre nel SQL Editor, rendi te stesso admin (metti la tua email Google):
   ```sql
   insert into staff_invites (email, role) values ('tua.email@gmail.com', 'admin');
   ```
4. **Project Settings → API Keys**: copia **Project URL** e **Publishable key**.

### 2. Google login

1. [console.cloud.google.com](https://console.cloud.google.com) → crea un progetto "Unplugged Board".
2. **APIs & Services → OAuth consent screen**: External · nome app "Unplugged Board" · la tua email.
   Poi **Publish app** (con i soli permessi email/profilo non serve la verifica di Google).
3. **Credentials → Create credentials → OAuth client ID** → *Web application*
   - Authorized redirect URI: `https://<il-tuo-progetto>.supabase.co/auth/v1/callback`
4. Copia **Client ID** e **Client secret** → Supabase → **Authentication → Sign In / Providers →
   Google** → abilita e incolla.
5. Supabase → **Authentication → URL Configuration**:
   - Site URL: l'indirizzo del sito (es. `https://unplugged-au.com`)
   - Redirect URLs: `https://unplugged-au.com/auth/callback`, l'indirizzo `*.workers.dev` del sito
     seguito da `/auth/callback`, e `http://localhost:5173/auth/callback`.

### 3. Cloudflare (hosting)

1. Crea un account su [cloudflare.com](https://dash.cloudflare.com).
2. Metti **Project URL** e **Publishable key** di Supabase in `wrangler.jsonc` (sezione `vars`):
   sono valori pubblici, possono stare nel codice.
3. **Workers & Pages → Create → Import a repository** → collega GitHub → scegli questo repository.
   - Build command: `npm run build` · Deploy command: `npx wrangler deploy`
4. Ogni modifica su GitHub (branch `main`) viene pubblicata da sola.

### 4. AI e invio email (chiavi segrete)

Le chiavi segrete **non vanno mai nel codice**: si mettono in Cloudflare → **Workers & Pages →
unplugged-board → Settings → Variables and Secrets → Add** (tipo *Secret*).

| Nome | Da dove | A cosa serve |
|---|---|---|
| `GEMINI_API_KEY` | [aistudio.google.com](https://aistudio.google.com) → *Get API key* (progetto **senza** fatturazione) | Bozze delle candidature (e in Fase 1b la lettura degli screenshot) |
| `GEMINI_MODEL` | facoltativo, default `gemini-3.5-flash-lite` | Cambiare modello senza toccare il codice |
| `GOOGLE_CLIENT_ID` | Google Cloud → Google Auth Platform → **Clients** → il client "Unplugged Board" | "Send from my Gmail" |
| `GOOGLE_CLIENT_SECRET` | stesso client (lo stesso che avete incollato in Supabase) | "Send from my Gmail" |

Senza queste chiavi il sito funziona lo stesso: la bozza viene creata con un modello semplice (senza AI)
e l'invio avviene dall'app email del membro.

**Invio dalla Gmail — configurazione Google (una volta):**
1. Google Cloud → **APIs & Services → Library** → cerca **Gmail API** → **Enable**.
2. **Google Auth Platform → Clients** → client "Unplugged Board" → **Authorized redirect URIs** → aggiungi
   `https://unplugged-au.com/auth/gmail/callback` (e, per le prove, l'indirizzo `*.workers.dev` + `/auth/gmail/callback`).
3. **Google Auth Platform → Data Access → Add or remove scopes** → aggiungi `.../auth/gmail.send`.
4. **Branding**: home page `https://unplugged-au.com/about`, privacy `https://unplugged-au.com/privacy`,
   authorized domain `unplugged-au.com`. Poi **Audience → Publish app** e **Verification Center → verifica**
   (testi pronti in [`docs/google-verification.md`](docs/google-verification.md)).
5. Finché Google non approva: il permesso Gmail funziona per i primi 100 utenti (con l'avviso "app non
   verificata"); gli altri usano "Open email app". Login e resto del sito funzionano per tutti.

**Attenzione (free tier Gemini):** Google può usare i dati inviati per migliorare i suoi prodotti e
farli leggere a revisori umani. Per questo all'AI non mandiamo mai telefono, email né il file del CV.

### 5. Dominio

Cloudflare → **Domain Registration → Register domains** (prezzo di costo, ~US$11/anno per un `.com`).
Poi **Workers & Pages → unplugged-board → Settings → Domains & Routes → Add → Custom domain**.

### Sviluppo locale

```bash
npm install
cp .env.example .env   # e metti URL e publishable key di Supabase
npm run dev            # http://localhost:5173
npm run check          # controllo errori
```

## Struttura

| Cartella | Cosa c'è |
|---|---|
| `src/routes/` | Le pagine (`jobs`, `rooms`, `j/[id]`, `r/[id]`, `staff`, `admin`, `login`, `join`, `privacy`) |
| `src/lib/constants.ts` | Zone, categorie, durate |
| `src/lib/fields.ts` | Tutti i campi degli annunci (form, Paste JSON, AI) |
| `src/lib/format.ts` | Formattazione prezzi/date e messaggio WhatsApp |
| `src/lib/profile.ts` | Campi del profilo lavoro dei membri |
| `src/lib/server/ai.ts` | Unico punto che parla con l'AI (Gemini): per cambiare provider si tocca solo questo |
| `src/lib/server/application.ts` | Prompt e logica delle email di candidatura |
| `src/lib/server/gmail.ts` | Invio delle candidature dalla Gmail del membro (permesso `gmail.send`) |
| `src/lib/server/extract.ts` | Lettura degli screenshot con l'AI (più annunci per volta) |
| `supabase/migrations/` | Database, regole di accesso, tabella zone |
| `extraction-prompt.md` | Il prompt di estrazione per l'AI |
| `e2e/`, `tests/support/` | Test automatici del sito (vedi sotto) |

**Nota tecnica:** sul piano gratuito Cloudflare concede ~10 ms di calcolo per richiesta. Per questo il
lavoro pesante (ridimensionare e codificare immagini, costruire l'email con il CV) avviene nel browser;
il server controlla e inoltra i dati così come sono.

## Test automatici

Per lo staff non serve fare niente: è una sezione per chi sviluppa. I test aprono il sito in un browser
vero e lo usano come farebbero un visitatore, un membro, lo staff e l'admin (43 prove). Girano **solo in
locale**, con un database finto: non toccano mai il sito vero, Supabase, Gmail o Gemini.

Servono PostgreSQL (14 o più) e il programma [PostgREST](https://github.com/PostgREST/postgrest/releases)
(v12). Poi:

```bash
POSTGREST_BIN=/percorso/di/postgrest npm run test:e2e
```

Il piano dei test è in `docs/qa/test-plan.md`, i bug trovati e corretti in `docs/qa/bugs.md`.

## Sicurezza

- I contatti stanno nella tabella `listing_private`, che il database consegna **solo** ai membri con il
  codice valido e allo staff (Row Level Security). Non sono semplicemente "nascosti" nella pagina.
- Il codice di accesso è salvato cifrato (bcrypt), con un limite di 8 tentativi sbagliati all'ora.
- Il form "Request removal" ha una protezione anti-bot.
