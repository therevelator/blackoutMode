export type Ice = { name: string; phone: string };
export type Medical = {
  name: string;
  birth: string;
  blood: string;
  allergies: string;
  conditions: string;
  meds: string;
  notes: string;
  ice: Ice[];
};
export const EMPTY_MEDICAL: Medical = { name: '', birth: '', blood: '', allergies: '', conditions: '', meds: '', notes: '', ice: [] };
