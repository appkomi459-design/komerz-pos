import { COUNTRIES } from '@/utils/formatters';

export const DIAL_CODES: Record<string, string> = {
  BO: '+591',
  BR: '+55',
  PY: '+595',
  UY: '+598',
  PE: '+51',
  EC: '+593',
  PA: '+507',
  SV: '+503',
  CO: '+57',
  MX: '+52',
  CL: '+56',
  AR: '+54',
  DO: '+1',
  GT: '+502',
  CR: '+506',
  HN: '+504',
  NI: '+505',
  US: '+1',
  ES: '+34',
  PT: '+351',
  FR: '+33',
  IT: '+39',
  DE: '+49',
  GB: '+44',
  CH: '+41',
  NL: '+31',
  BE: '+32',
  IE: '+353',
  AT: '+43',
  SE: '+46',
};

export interface PhoneCountry {
  code: string;
  name: string;
  dial: string;
  flag: string;
}

export const PHONE_COUNTRIES: PhoneCountry[] = COUNTRIES.filter((c) => DIAL_CODES[c.code]).map(
  (c) => ({
    code: c.code,
    name: c.name,
    dial: DIAL_CODES[c.code],
    flag: c.flag,
  })
);

export interface ParsedPhoneWithCountry {
  country: PhoneCountry | null;
  dial: string;
  localNumber: string;
}

export function parsePhoneWithCountry(
  phone?: string | null,
  fallbackCountryCode?: string | null
): ParsedPhoneWithCountry {
  const raw = (phone || '').trim();
  if (!raw) {
    return { country: null, dial: '', localNumber: '' };
  }

  const fallbackUpper = (fallbackCountryCode || '').trim().toUpperCase();
  const fallbackCountry =
    PHONE_COUNTRIES.find((c) => c.code === fallbackUpper) ||
    PHONE_COUNTRIES.find((c) => c.code === 'BO') ||
    null;

  // Ordenar por longitud de prefijo descendente para evitar colisiones (+591 antes que +5, +1 después)
  // y priorizar el país del negocio si varios comparten el mismo prefijo (ej. +1 US / DO).
  const sorted = [...PHONE_COUNTRIES].sort((a, b) => {
    if (b.dial.length !== a.dial.length) return b.dial.length - a.dial.length;
    if (a.code === fallbackUpper) return -1;
    if (b.code === fallbackUpper) return 1;
    return 0;
  });

  if (raw.startsWith('+')) {
    const rawDigits = raw.replace(/[^0-9]/g, '');
    const matched = sorted.find((c) => {
      const dialDigits = c.dial.slice(1);
      return raw.startsWith(c.dial) || rawDigits.startsWith(dialDigits);
    });
    if (matched) {
      const escapedDial = matched.dial.replace('+', '\\+');
      const localNumber = raw.replace(new RegExp(`^${escapedDial}[\\s-]*`), '').trim();
      return {
        country: matched,
        dial: matched.dial,
        localNumber: localNumber || raw,
      };
    }
  } else {
    const rawDigits = raw.replace(/[^0-9]/g, '');
    const matchedNoPlus = sorted.find((c) => {
      const dialDigits = c.dial.slice(1);
      return rawDigits.startsWith(dialDigits) && rawDigits.length >= dialDigits.length + 7;
    });
    if (matchedNoPlus) {
      const dialDigits = matchedNoPlus.dial.slice(1);
      const localNumber = rawDigits.slice(dialDigits.length);
      return {
        country: matchedNoPlus,
        dial: matchedNoPlus.dial,
        localNumber,
      };
    }
  }

  return {
    country: fallbackCountry,
    dial: fallbackCountry?.dial || '',
    localNumber: raw,
  };
}
