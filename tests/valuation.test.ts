import { describe, it, expect } from 'vitest';
import { computeValuation, calcolaPianoCoeff, coeffClasseEnergetica, type ValuationInput } from '@/lib/valuation';
import { defaultConfig, mergeWithDefaults, validaLimiteCoefficienteTotale, getLimiteCoefficienteTotale } from '@/lib/config';

const c = defaultConfig.coefficienti;

const input: ValuationInput = {
  squareMeters: 100,
  tipologia: 'appartamento',
  piano: 'piano1',
  locali: 'locali3',
  bagni: 'bagno1',
  stato: 'buono',
  classeEnergetica: 'D',
  annoCostruzione: 'dal1981al2000',
  ascensore: 'no',
  terrazzo: 'nessuno',
  giardino: 'nessuno',
  garage: 'nessuno',
  cantina: 'no',
  riscaldamento: 'centralizzatoContabilizzato',
};

/** Opzioni con il coefficiente più alto in ogni tabella dei default */
const inputMigliore: ValuationInput = {
  ...input,
  tipologia: 'villa',
  piano: 'piano10Plus',
  locali: 'locali7Plus',
  bagni: 'bagni5Plus',
  stato: 'nuovo',
  classeEnergetica: 'A4',
  annoCostruzione: 'dal2021inPoi',
  ascensore: 'si',
  terrazzo: 'terrazzoPanoramico',
  giardino: 'importante',
  garage: 'boxDoppio',
  cantina: 'si',
  riscaldamento: 'impiantoRadiante',
};

/** Opzioni con il coefficiente più basso in ogni tabella dei default */
const inputPeggiore: ValuationInput = {
  ...input,
  tipologia: 'rusticoCasale',
  piano: 'interrato',
  locali: 'locale1',
  stato: 'daRistrutturare',
  classeEnergetica: 'G',
  annoCostruzione: 'prima1945',
  riscaldamento: 'assente',
};

describe('calcolaPianoCoeff', () => {
  it('usa la tabella con ascensore quando presente', () => {
    expect(calcolaPianoCoeff('piano3', 'si', c)).toBe(c.pianoConAscensore.piano3);
  });

  it('usa la tabella senza ascensore per interrato anche se ascensore = si', () => {
    expect(calcolaPianoCoeff('interrato', 'si', c)).toBe(c.pianoSenzaAscensore.interrato);
  });

  it('senza ascensore i piani 6-9 confluiscono in piano6Plus', () => {
    for (const p of ['piano6', 'piano7', 'piano8', 'piano9']) {
      expect(calcolaPianoCoeff(p, 'no', c)).toBe(c.pianoSenzaAscensore.piano6Plus);
    }
  });

  it('chiave sconosciuta → 1.00', () => {
    expect(calcolaPianoCoeff('piano99', 'si', c)).toBe(1);
  });
});

describe('computeValuation', () => {
  it('valore base = prezzo €/mq × superficie', () => {
    expect(computeValuation(input, 2000, c).baseValue).toBe(200000);
  });

  it('valore finale = base × prodotto dei 13 coefficienti (dentro il limite)', () => {
    const r = computeValuation(input, 2000, c);
    const product = r.coefficients.reduce((acc, d) => acc * d.coefficiente, 1);
    expect(r.coefficients).toHaveLength(13);
    expect(r.coeffCalcolato).toBeCloseTo(product, 10);
    expect(r.coeffTotale).toBe(r.coeffCalcolato);
    expect(r.limitato).toBe(false);
    expect(r.finalValue).toBe(Math.round(200000 * product));
    expect(r.totalAdjustment).toBe(r.finalValue - r.baseValue);
  });

  it('con tutte le opzioni migliori il coefficiente si ferma al massimo di default (1,40)', () => {
    const r = computeValuation(inputMigliore, 2000, c);
    expect(r.coeffCalcolato).toBeGreaterThan(1.4);
    expect(r.coeffTotale).toBe(1.4);
    expect(r.limitato).toBe(true);
    expect(r.finalValue).toBe(Math.round(200000 * 1.4));
  });

  it('con tutte le opzioni peggiori il coefficiente si ferma al minimo di default (0,70)', () => {
    const r = computeValuation(inputPeggiore, 2000, c);
    expect(r.coeffCalcolato).toBeLessThan(0.7);
    expect(r.coeffTotale).toBe(0.7);
    expect(r.limitato).toBe(true);
    expect(r.finalValue).toBe(Math.round(200000 * 0.7));
  });

  it('usa il limite passato come parametro', () => {
    const r = computeValuation(inputMigliore, 2000, c, { min: 0.9, max: 1.1 });
    expect(r.coeffTotale).toBe(1.1);
    expect(r.limite).toEqual({ min: 0.9, max: 1.1 });
    expect(computeValuation(inputPeggiore, 2000, c, { min: 0.9, max: 1.1 }).coeffTotale).toBe(0.9);
  });

  it('la riga "Coefficiente calcolato" compare in details solo se il limite interviene', () => {
    expect(computeValuation(input, 2000, c).details.some((d) => d.label === 'Coefficiente calcolato')).toBe(false);
    const r = computeValuation(inputMigliore, 2000, c);
    expect(r.details.at(-2)).toEqual({ label: 'Coefficiente calcolato', coefficiente: r.coeffCalcolato });
    expect(r.details.at(-1)).toEqual({ label: 'Coefficiente totale', coefficiente: 1.4 });
  });

  it('con coefficienti tutti a 1 il valore finale coincide con il base', () => {
    const ones = JSON.parse(JSON.stringify(c), (_k, v) => (typeof v === 'number' ? 1 : v));
    const r = computeValuation(input, 2500, ones);
    expect(r.finalValue).toBe(250000);
    expect(r.totalAdjustment).toBe(0);
  });

  it('classe energetica "non verificato" → coefficiente neutro 1,00', () => {
    const r = computeValuation({ ...input, classeEnergetica: 'nonVerificato' }, 2000, c);
    expect(r.coefficients[2]).toEqual({ factor: 'Classe energetica', value: 'Non verificato', coefficiente: 1 });
  });

  it('"non verificato" resta 1,00 anche se la config contiene quella chiave', () => {
    const tampered = { ...c, classeEnergetica: { ...c.classeEnergetica, nonVerificato: 1.5 } };
    expect(coeffClasseEnergetica('nonVerificato', tampered)).toBe(1);
  });

  it('details termina con il coefficiente totale e ha label leggibili', () => {
    const r = computeValuation(input, 2000, c);
    expect(r.details.at(-1)).toEqual({ label: 'Coefficiente totale', coefficiente: r.coeffTotale });
    expect(r.details[1].label).toBe('Stato: Buono');
  });
});

describe('mergeWithDefaults', () => {
  it('una tabella parziale non cancella le altre chiavi della stessa tabella', () => {
    const merged = mergeWithDefaults({ coefficienti: { stato: { nuovo: 1.5 } } } as never);
    expect(merged.coefficienti.stato.nuovo).toBe(1.5);
    expect(merged.coefficienti.stato.buono).toBe(c.stato.buono);
    expect(merged.coefficienti.garage).toEqual(c.garage);
  });

  it('un limite parziale conserva l\'altro estremo di default', () => {
    const merged = mergeWithDefaults({ limiteCoefficienteTotale: { min: 0.8 } } as never);
    expect(merged.limiteCoefficienteTotale).toEqual({ min: 0.8, max: defaultConfig.limiteCoefficienteTotale.max });
  });

  it('una config salvata senza limite prende i default', () => {
    const merged = mergeWithDefaults({ pricePerSqmDefault: 2000 } as never);
    expect(merged.limiteCoefficienteTotale).toEqual({ min: 0.7, max: 1.4 });
  });

  it('non modifica defaultConfig', () => {
    const before = JSON.stringify(defaultConfig);
    mergeWithDefaults({ coefficienti: { stato: { nuovo: 9 } } } as never);
    expect(JSON.stringify(defaultConfig)).toBe(before);
  });
});

describe('validaLimiteCoefficienteTotale', () => {
  it('accetta i default e gli estremi', () => {
    expect(validaLimiteCoefficienteTotale({ min: 0.7, max: 1.4 })).toBeNull();
    expect(validaLimiteCoefficienteTotale({ min: 0.1, max: 5 })).toBeNull();
    expect(validaLimiteCoefficienteTotale({ min: 1, max: 1 })).toBeNull();
  });

  it.each([
    ['min sopra 1', { min: 1.2, max: 1.4 }],
    ['max sotto 1', { min: 0.7, max: 0.9 }],
    ['min troppo basso', { min: 0.05, max: 1.4 }],
    ['max troppo alto', { min: 0.7, max: 6 }],
    ['valore non numerico', { min: '0.7', max: 1.4 }],
    ['NaN', { min: NaN, max: 1.4 }],
    ['estremo mancante', { min: 0.7 }],
    ['chiave extra', { min: 0.7, max: 1.4, extra: 1 }],
    ['non oggetto', 1.4],
    ['null', null],
  ])('rifiuta %s', (_nome, value) => {
    expect(validaLimiteCoefficienteTotale(value)).toEqual(expect.any(String));
  });

  it('getLimiteCoefficienteTotale torna ai default se il limite salvato non è valido', () => {
    const cfg = { ...defaultConfig, limiteCoefficienteTotale: { min: 2, max: 3 } };
    expect(getLimiteCoefficienteTotale(cfg)).toEqual(defaultConfig.limiteCoefficienteTotale);
  });
});
