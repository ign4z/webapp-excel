# Changelog

Tutte le modifiche rilevanti del progetto sono documentate in questo file.
Formato ispirato a [Keep a Changelog](https://keepachangelog.com/it/1.1.0/), versioni secondo [Semantic Versioning](https://semver.org/lang/it/).

## [0.10.1] — 2026-12-14

> I dati del titolare in `lib/legal.ts` sono ancora segnaposto, come nella 0.10.0.

### Aggiunto
- Card **Limite coefficiente totale** in `/admin/config`: minimo (0,10–1,00) e massimo (1,00–5,00), salvati in `limiteCoefficienteTotale` e validati dall'API admin.

### Modificato
- Il prodotto dei 13 coefficienti della valutazione viene contenuto tra minimo e massimo, con default 0,70–1,40: con i default delle tabelle prima poteva andare da circa ×0,28 a ×6,0 sul valore base. Una config su Blob senza la chiave usa i default.
- Nel report Excel la riga "Coefficiente calcolato (prodotto)" e, quando il limite interviene, la nota "Limitato a …" accanto al coefficiente totale.

## [0.10.0] — 2026-12-13

> I dati del titolare in `lib/legal.ts` (ragione sociale, P.IVA) sono ancora segnaposto e compaiono così nel footer e nell'informativa: vanno completati prima di considerare la conformità privacy chiusa.

### Aggiunto
- Classe energetica **Non verificato** nello Step 2: non applica alcun moltiplicatore (coefficiente fisso 1,00) e non compare tra le tabelle modificabili dall'admin, che restano G → A4.
- Informativa privacy (`/privacy`) e cookie policy (`/cookie`), con dati del titolare, conservazione e fornitori centralizzati in `lib/legal.ts`.
- Footer con ragione sociale, P.IVA e link a privacy e cookie su tutte le pagine pubbliche; avviso sul ricontatto e link all'informativa accanto ai pulsanti di invio.
- Cancellazione automatica dei report Excel più vecchi di 24 mesi: Cron Vercel giornaliero `/api/cron/purge-reports` protetto da `CRON_SECRET`.
- Link all'informativa privacy in fondo alle email al cliente.
- Pagina admin **Impostazioni** (`/admin/settings`): destinatari della notifica di nuova valutazione (fino a 5), salvati su Blob; `ADMIN_EMAIL` resta come riserva.
- Header di sicurezza su tutte le pagine (`next.config.ts`): Content-Security-Policy (solo il sito e Cloudflare Turnstile; in admin anche Google Maps), HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.

### Modificato
- Pagine pubbliche con tema chiaro basato sui colori del logo: sfondo bianco caldo, rosso del marchio per accenti e pulsanti, testi nero e grigio; anche il widget Turnstile è in tema chiaro.
- Logo in testa ai form mostrato grande, come fascia ritagliata sul marchio, invece del cerchio da 80 px in cui la scritta non si leggeva.
- In sviluppo (`npm run dev`) la verifica anti-bot è disattivata, anche con le chiavi configurate (`lib/captcha-config.ts`); in produzione, nelle anteprime Vercel e nei test resta attiva.
- Verifica anti-bot passata da Google reCAPTCHA a Cloudflare Turnstile (`lib/captcha.ts`, variabili `NEXT_PUBLIC_TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY`): nessun cookie di terze parti, quindi nessun banner cookie.
- Font dei form serviti dal sito con `next/font` invece che da Google Fonts a ogni visita.
- Il report Excel non viene più allegato alle email (né al cliente né all'admin): resta solo nel pannello admin, così viene cancellato insieme agli altri dati alla scadenza della conservazione.
- La schermata finale dello Step 2 e la risposta di `/api/form-2` mostrano solo il valore stimato: valore base e coefficienti restano nel report admin.
- Il prezzo €/mq della via non viene più restituito da `/api/form-1` né mostrato nell'email preliminare: solo la stima.

### Corretto
- Nessun errore in console per la Content-Security-Policy: zod gira in modalità `jitless` (`lib/schema.ts`) invece di generare codice con `new Function()`, e la toolbar di Vercel (`vercel.live`) è ammessa solo nelle anteprime.
- Gli errori di invio dei form (rate limit, verifica anti-bot, sessione scaduta, errori server) ora compaiono sopra il pulsante: prima passavano da toast mai mostrati e l'utente non vedeva nulla. Lo stesso per gli errori del pannello Report admin, ora con `StatusMessage`.
- Oggetto della notifica admin: nome, cognome e comune ripuliti da a-capo e caratteri di controllo.

### Rimosso
- Indirizzo email del cliente dai log di invio.
- Route pubblica `GET /api/config`, non usata dall'app, che esponeva prezzi e coefficienti a chiunque.
- Google reCAPTCHA (`react-google-recaptcha`) e il sistema di toast inutilizzato (`hooks/use-toast.ts`).

## [0.9.2] — 2026-09-27

### Aggiunto
- Store Vercel Blob di sviluppo separato dalla produzione: Development e Preview usano `webapp-excel-dev` via OIDC (`BLOB_STORE_ID` + `VERCEL_OIDC_TOKEN`, rinnovato in automatico in locale con il login della Vercel CLI), Production resta su `BLOB_READ_WRITE_TOKEN`.
- Guardia `assertBlobWritable()` (`lib/blob-env.ts`): con `BLOB_PRODUCTION_STORE_ID` in `.env.local`, fuori dalla produzione ogni scrittura o cancellazione sullo store di produzione viene rifiutata.
- Script `scripts/copy-blob-to-dev.mjs`: copia config e prezzi strade dalla produzione allo store di sviluppo (sola lettura sulla produzione, report esclusi).
- Pannello admin: layout comune (`AdminPage`) con navigazione tra Report, Configurazione e Prezzi per via, pagina attiva evidenziata e blocco "Accesso negato" unico.

### Modificato
- Passaggio da Step 1 a Step 2 immediato (rimossa l'attesa di 2,5 s), pagina Step 2 precaricata e spinner nei pulsanti di invio; il pulsante resta bloccato fino al cambio pagina.
- Versione mobile curata: campo via dello Step 1 a tutta pagina sugli schermi stretti, input a 16px (niente zoom su iOS), spaziature ridotte, pulsanti dello Step 2 impilati, reCAPTCHA scalato, etichette più leggibili.
- Pannello admin con componenti shadcn e token del tema, icone al posto delle emoji, barra Salva fissa, tabelle leggibili su mobile.
- `@vercel/blob` aggiornato da 2.3.0 a 2.8.0 (supporto OIDC).
- Layout: `lang="it"`, viewport con `themeColor`, titolo e descrizione reali.

### Corretto
- Schermata del risultato: le etichette del valore finale erano invisibili (rosso su rosso).
- Font mai caricati (Outfit, Cormorant Garamond, DM Mono) sostituiti con quelli importati.

## [0.9.1] — 2026-09-26

### Aggiunto
- Editor strade: "+ Aggiungi via" con autocomplete Google Maps limitato al comune, così la via viene salvata con il nome ufficiale che Google restituisce anche all'utente in Step 1.
- Editor strade: "🔎 Verifica con Google" confronta le vie in lista con i nomi Google e propone le rinomine (applicabili una per una o tutte insieme, civici inclusi, senza sovrascrivere vie esistenti).
- Log `Street not in price list, using city default` quando la via dell'utente non è in lista.
- Vie e civici ufficiali ANNCSU per Opera, Locate di Triulzi, Pieve Emanuele, Siziano e Carpiano (`lib/streets/anncsu/`, aggiornabili con `npm run anncsu:update`).
- Editor strade: "📥 Importa tutte le vie" (vie ufficiali con nomi Google, anteprima prima di applicare) e "🏠 Espandi civici" (tutti i civici ufficiali con il prezzo della via).
- Editor strade: filtro per nome via e civici raggruppati per via.
- Script `scripts/official-streets.ts` per import o svuotamento delle liste vie da terminale.

### Modificato
- Step 1: il campo indirizzo non usa più Google. La via si sceglie dall'elenco del comune (suggerimenti mentre si scrive, solo vie di quel comune, nome sempre uguale alla lista prezzi) e il civico ha un campo separato e facoltativo, con i civici ufficiali come suggerimento. Sotto compare il riepilogo "via civico, comune". Nuova route pubblica `GET /api/streets` (solo nomi e civici).
- Caricamento di Google Maps e lettura dei componenti indirizzo spostati in `lib/google-maps.ts` e `lib/address.ts` (usati solo dall'admin).
- "Verifica con Google" ora gira lato server con `GOOGLE_MAPS_SERVER_KEY` (`lib/google-geocode.ts`).
- Limite chiavi per comune (vie + civici) portato da 1000 a 10000.
- Svuotate le liste vie di Pieve Emanuele, Fizzonasco, Tolcinasco, Siziano e Carpiano (i comuni usano il prezzo di default).

## [0.9.0] — 2026-09-26

### Aggiunto
- Formula di valutazione moltiplicativa a 13 coefficienti (tipologia, stato, classe energetica, anno di costruzione, piano con/senza ascensore, locali, bagni, ascensore, terrazzo, giardino, garage, cantina, riscaldamento).
- Nuovi campi nei form: tipologia, piano, locali e bagni in Step 1; stato, classe energetica, anno, dotazioni e riscaldamento in Step 2.
- Editing delle 14 tabelle coefficienti dal pannello admin (`/admin/config`).
- 7 comuni della zona sud di Milano (Locate di Triulzi, Opera, Pieve Emanuele, Fizzonasco, Tolcinasco, Siziano, Carpiano) con seed dei prezzi per via.
- Prezzo €/mq per numero civico, con priorità civico → via → default comune.
- Pannello admin "Prezzi per Via" con download del template Excel e import massivo.
- Report Excel della valutazione con dettaglio dei coefficienti applicati.
- Versione dell'app mostrata nel pannello admin.
- Test Vitest su valutazione, lookup strade, sicurezza, rate limit, API form-1/form-2, import strade e report Excel.

### Modificato
- Componenti admin separati in View (solo props) e Controller (stato e fetch).
- Schemi zod ed enum centralizzati in `lib/schema.ts`, condivisi tra client e API.
- Email inviate con `after()` dopo la risposta.

### Sicurezza
- Token di sessione HMAC tra Step 1 e Step 2: prezzo e valore stimato calcolati solo lato server.
- Rate limit per IP sui form pubblici (Upstash o in memoria) e verifica reCAPTCHA.
- Store Vercel Blob privato: report scaricabili solo tramite route admin autenticata.
- Token admin solo nell'header `Authorization: Bearer`, mai in query string per le API.
- Escape dei dati utente nelle email HTML.

### Corretto
- Autocomplete indirizzi: salvataggio della via canonica Google + civico, rimossi listener duplicati.
- Email di conferma inviata dopo lo Step 1.

## [0.2.0] — 2026-06-07

### Aggiunto
- Prima versione dei coefficienti immobiliari e dei nuovi comuni della zona sud di Milano.
- Gestione prezzi per via dal pannello admin.

## [0.1.0] — 2026-02-22

### Aggiunto
- Valutazione immobiliare in due step con stima preliminare e valutazione definitiva.
- Report Excel inviato via email al cliente e all'admin.
- Pannello admin per configurazione e gestione file.
