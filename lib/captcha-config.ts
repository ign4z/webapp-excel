// lib/captcha-config.ts
// Interruttore unico del captcha (Turnstile), condiviso da client (widget nei form) e server (verifica nelle API).

/**
 * In sviluppo (`next dev`) il captcha è disattivato: widget nascosto e verifica saltata, anche con le chiavi
 * configurate. In produzione (deploy Vercel compresi) e nei test resta attivo.
 * Letto a ogni chiamata (non a import) così i test possono cambiare NODE_ENV; nel bundle client
 * NODE_ENV è sostituito a build time.
 */
export function isCaptchaEnabled(): boolean {
  return process.env.NODE_ENV !== 'development';
}

/** Site key Turnstile da usare nel browser, o null se il widget non va mostrato. */
export function captchaSiteKey(): string | null {
  return isCaptchaEnabled() ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null : null;
}
