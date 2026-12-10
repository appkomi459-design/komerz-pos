import React, { useState } from 'react';
import { parsePhoneWithCountry } from '@/utils/phoneCountries';

interface PhoneWithFlagProps {
  phone?: string | null;
  fallbackCountryCode?: string | null;
  className?: string;
  flagClassName?: string;
  dialClassName?: string;
  numberClassName?: string;
}

export const PhoneWithFlag: React.FC<PhoneWithFlagProps> = ({
  phone,
  fallbackCountryCode,
  className = '',
  flagClassName = 'w-4 h-3',
  dialClassName = 'text-slate-500 dark:text-zinc-400 font-semibold',
  numberClassName = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const { country, dial, localNumber } = parsePhoneWithCountry(phone, fallbackCountryCode);

  if (!phone) return null;

  return (
    <span className={`inline-flex items-center gap-1.5 font-mono ${className}`}>
      {country && !imgError ? (
        <img
          src={`https://flagcdn.com/w40/${country.code.toLowerCase()}.png`}
          alt={country.name}
          title={country.name}
          onError={() => setImgError(true)}
          className={`${flagClassName} rounded-[2px] object-cover flex-shrink-0 border border-slate-200/70 dark:border-zinc-700/70`}
          loading="lazy"
        />
      ) : country?.flag ? (
        <span className="text-xs leading-none flex-shrink-0" title={country.name}>
          {country.flag}
        </span>
      ) : null}
      {dial && <span className={dialClassName}>{dial}</span>}
      <span className={numberClassName}>{localNumber}</span>
    </span>
  );
};
