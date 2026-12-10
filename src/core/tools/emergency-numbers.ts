/** Emergency numbers by ISO country code. 112 works across the EU and on most GSM phones worldwide. */
type Numbers = { general: string; police?: string; ambulance?: string; fire?: string; note?: string };

const EU112: Numbers = { general: '112' };

export const EMERGENCY: Record<string, Numbers> = {
  RO: { general: '112', note: 'DSU / ISU; Salvamont 0SALVAMONT (0725 826 668)' },
  MD: { general: '112' },
  BG: EU112, HU: EU112, AT: { general: '112', police: '133', ambulance: '144', fire: '122' },
  DE: { general: '112', police: '110' }, FR: { general: '112', police: '17', ambulance: '15', fire: '18' },
  IT: { general: '112', police: '113', ambulance: '118', fire: '115' }, ES: { general: '112', police: '091', ambulance: '061', fire: '080' },
  PT: EU112, NL: EU112, BE: { general: '112', police: '101' }, LU: EU112, IE: { general: '112', note: '999' },
  GB: { general: '999', note: '112 also works' }, DK: EU112, SE: EU112, NO: { general: '112', ambulance: '113', fire: '110' },
  FI: EU112, PL: { general: '112', police: '997', ambulance: '999', fire: '998' }, CZ: { general: '112', police: '158', ambulance: '155', fire: '150' },
  SK: { general: '112', police: '158', ambulance: '155', fire: '150' }, SI: { general: '112', police: '113' }, HR: { general: '112', police: '192', ambulance: '194', fire: '193' },
  RS: { general: '112', police: '192', ambulance: '194', fire: '193' }, GR: { general: '112', police: '100', ambulance: '166', fire: '199' },
  CY: EU112, MT: EU112, EE: EU112, LV: EU112, LT: EU112, UA: { general: '112', police: '102', ambulance: '103', fire: '101' },
  TR: { general: '112' }, CH: { general: '112', police: '117', ambulance: '144', fire: '118' },
  US: { general: '911' }, CA: { general: '911' }, MX: { general: '911' }, AU: { general: '000', note: '112 from mobiles' },
  NZ: { general: '111' }, JP: { general: '110', ambulance: '119', fire: '119', police: '110' }, KR: { general: '112', ambulance: '119', fire: '119' },
  CN: { general: '110', ambulance: '120', fire: '119' }, IN: { general: '112' }, IL: { general: '100', ambulance: '101', fire: '102' },
  ZA: { general: '112', police: '10111', ambulance: '10177' }, BR: { general: '190', ambulance: '192', fire: '193' },
  AR: { general: '911' }, AE: { general: '999', ambulance: '998', fire: '997' },
};

export function emergencyFor(country: string | null): Numbers {
  return (country && EMERGENCY[country.toUpperCase()]) || EU112;
}
