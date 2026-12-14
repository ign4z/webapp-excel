# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Webapp di valutazione immobiliare (zona sud Milano) in due step, con pannello admin.
Next.js 16 (App Router, React Compiler) + TypeScript strict, Vercel Blob, Resend, ExcelJS, zod 4.
Codice, commenti, UI e messaggi di commit in **italiano**.

## Comandi

```bash
npm run dev         # http://localhost:3000
npm run lint        # ESLint (deve restare a 0 errori)
npm run typecheck   # tsc --noEmit
npm test            # Vitest, test in tests/
npx vitest run tests/valuation.test.ts        # singolo file
npx vitest run -t "nome del test"             # singolo test per nome
npm run build
```

Prima di considerare finito un lavoro: `npm run lint && npm run typecheck && npm test`.
Hook in `.claude/settings.json` (script in `scripts/hooks/`): dopo ogni modifica `lint-edited.mjs` lancia ESLint sul file e `test-related.mjs` i test Vitest collegati (solo `lib/`, `app/api/`, `proxy.ts`, `tests/`): errori e test rossi bloccano e vanno corretti subito. `protect-files.mjs` blocca le modifiche a `.env*` (tranne `.env.example`) e `package-lock.json`.
Skill: `/add-coefficient`, `/add-comune`, `/release`. Subagent `security-reviewer` per modifiche ad API, proxy, email, Blob e token.
Variabili d'ambiente: vedi `.env.example` / README. In locale Blob usa lo **store di sviluppo** via OIDC (`BLOB_STORE_ID` + `VERCEL_OIDC_TOKEN` in `.env.development.local`, da `vercel env pull`): mai il token di produzione in locale. Le scritture passano da `assertBlobWritable()` (`lib/blob-env.ts`).

## Flusso Step 1 → Step 2

1. `components/forms/Form1.tsx` → `POST /api/form-1`: rate limit per IP (`lib/rate-limit.ts`, Upstash o in memoria), Turnstile (`lib/captcha.ts`), whitelist comuni, prezzo €/mq da `getPriceForStreet`, email preliminare in `after()`. Risponde con `form1Data`, `result` e un `sessionToken` HMAC.
2. Il client salva i tre valori in `sessionStorage` e naviga su `/step-2`.
3. `Form2.tsx` → `POST /api/form-2` con `form1Data` + `sessionToken`: il server verifica il token, ricalcola il prezzo, applica `computeValuation`, genera l'Excel e lo salva su Blob (solo pannello admin, mai in allegato). Email al cliente con il solo valore finale e notifica ai destinatari di `getNotificationEmails()` (`lib/settings.ts`: `/admin/settings`, fallback `ADMIN_EMAIL`). La risposta contiene solo `finalValue`: base e coefficienti non escono mai verso il client.

Lookup prezzo €/mq: chiave civico (`via roma:15`) → chiave via (`via roma`) → default comune → fallback globale.
Il coefficiente piano ha due tabelle (con/senza ascensore): per questo l'admin mostra 14 tabelle per 13 coefficienti.

## Architettura

- `lib/schema.ts` — enum e schemi zod di Step 1/Step 2. **Unica fonte**: client (`components/forms/`) e API (`app/api/form-*`) li importano da qui. Non ridefinire `z.enum` altrove.
- `lib/valuation.ts` — formula moltiplicativa a 13 coefficienti con il prodotto contenuto in `limiteCoefficienteTotale` (default 0,70–1,40, modificabile dall'admin), funzioni pure. Coefficienti da `lib/config.ts` (default in `lib/config.defaults.json`, override admin su Blob).
- `lib/streets/` — prezzo €/mq per via/civico (blob `streets/<slug>.json`, seed JSON come fallback).
- `lib/excel/valuation-report.ts` — report Excel; `lib/reports-storage.ts` — dove viene salvato.
- `lib/email.ts` — email Resend; `lib/logger.ts` — `createLogger('ctx')`, log JSON.
- Admin: `components/admin/*View.tsx` sono View pure (solo props), `*.tsx` omonimi sono i Controller (stato + fetch). Ogni pagina `/admin/*` usa `AdminPage` (`components/admin/AdminShell.tsx`: header, navigazione, controllo token); UI con i componenti `components/ui/*` (shadcn) e i token del tema, esiti con `StatusMessage`.

## Regole di sicurezza (non negoziabili)

- Il prezzo €/mq e il valore stimato si calcolano **solo lato server**. form-2 accetta `form1Data` solo se il `sessionToken` HMAC (`lib/session-token.ts`) corrisponde, e ricalcola il prezzo.
- API admin: iniziare ogni handler con `requireAdmin(request)` (`lib/auth.ts`). Il token viaggia nell'header `Authorization: Bearer`; lato client usare `adminFetch`. Mai token in query string per le API.
- Pagine `/admin/*`: protette da `proxy.ts` (token in URL + Basic Auth).
- Dati utente interpolati in HTML email: sempre `esc()`.
- Lo store Vercel Blob è **privato**: mai `access: 'public'`, mai `fetch(blob.url)`. JSON (config, strade) con `readBlobJson()`/`writeBlobJson()` (`lib/blob-json-cache.ts`, cache invalidata da `uploadedAt` tra istanze); report Excel con `saveReport()`/`readReport()` (`lib/reports-storage.ts`), nomi file con UUID.
- Lavoro dopo la risposta (email): `after()` di `next/server`, non promise non attese.
- Unica eccezione a `requireAdmin`: `app/api/cron/*` (Cron Vercel in `vercel.json`) si autentica con `Authorization: Bearer ${CRON_SECRET}`, fail-closed.

## Privacy

- Titolare, conservazione (`RETENTION_MONTHS`) e fornitori sono in `lib/legal.ts`, usati da `/privacy`, `/cookie`, footer (`PageShell`) ed email. Nuovo fornitore che tratta dati utente → aggiungerlo a `RESPONSABILI`.
- Niente cookie non tecnici né richieste a terzi dalle pagine pubbliche (per questo non c'è banner): font con `next/font`, anti-bot con Turnstile. Analytics o pixel richiederebbero banner e consenso.
- Mai dati personali (email, nome, telefono) nei log.
- Header di sicurezza e CSP in `next.config.ts`: nuovo dominio esterno (script, iframe, fetch) → aggiungerlo lì, solo dove serve (pubblico vs `/admin`).

## Convenzioni

- Alias import `@/` = radice del progetto.
- React Compiler attivo: per leggere valori del form durante il render usare `useWatch({ control, name })`, **mai** `form.watch()` (il componente memoizzato non si aggiornerebbe). `getValues()` va bene solo negli handler.
- Nuovo comune: aggiungerlo in `lib/cities.ts` + seed `lib/streets/<slug>.json` + voce in `SEED_MAP`.
- Nuovo coefficiente: array in `lib/schema.ts`, tipo e tabella in `lib/config.ts` + `config.defaults.json`, label in `lib/labels.ts`, riga in `computeValuation`, test in `tests/valuation.test.ts`.
