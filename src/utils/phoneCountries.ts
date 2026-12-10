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
