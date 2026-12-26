/** All money is held in paise (integers), so nothing is lost to rounding. */
export type Paise = number;

export type Owner = 'insurer' | 'hospital' | 'you';
/** clear: the rule settles it. prove: the insurer has to show the clause or tariff first. */
export type Strength = 'clear' | 'prove';

export type Category =
  | 'room' | 'icu' | 'associate' | 'pharmacy' | 'consumable'
  | 'implant' | 'diagnostics' | 'listed' | 'copay' | 'comfort' | 'unknown';

export type ListNo = 'I' | 'II' | 'III' | 'IV';

export type Reason = 'room_limit' | 'proportionate' | 'non_payable' | 'customary' | 'copay' | 'other' | 'none';

export interface BillLine { id: string; desc: string; amount: Paise }

export interface CutLine {
  id: string;
  desc: string;
  billed: Paise;
  cut: Paise;
  remark: string;
}

export interface Policy {
  sumInsured: Paise | null;
  /** Room rent the policy allows for one day. null means no limit. undefined means not known yet. */
  roomLimit: Paise | null | undefined;
  copayPct: number;
  /** A rider that makes the items on IRDAI's optional list payable. */
  consumablesCover: boolean;
}

export type YesNo = 'yes' | 'no' | 'unknown';

export interface Stay {
  hospital: string;
  city: string;
  admitted: string | null;
  discharged: string | null;
  roomRate: Paise | null;
  roomDays: number | null;
  /** Does the hospital charge different fees by room category? */
  differentialBilling: YesNo;
}

export interface ClaimCase {
  id: string;
  patient: string;
  policyholder: string;
  insurer: string;
  policyNo: string;
  claimNo: string;
  treatment: string;
  submittedOn: string | null;
  letterOn: string | null;
  policy: Policy;
  stay: Stay;
  bill: BillLine[];
  cuts: CutLine[];
  statedPaid: Paise | null;
}

export interface Classification {
  category: Category;
  list?: { no: ListNo; item: number; name: string };
  confidence: number;
  via: 'dictionary' | 'spelling' | 'model' | 'you' | 'none';
}

export interface Finding {
  lineId: string;
  desc: string;
  billed: Paise;
  cut: Paise;
  category: Category;
  reason: Reason;
  /** How the cut splits between the three owners. Always adds up to the cut. */
  split: Record<Owner, Paise>;
  strength: Strength;
  ruleId: RuleId;
  why: Msg;
  working: Msg;
}

/** A sentence by key, so it can be shown in English or Hindi. */
export interface Msg { k: string; v?: Record<string, string> }

export type RuleId =
  | 'pd-excluded' | 'pd-icu' | 'pd-flat' | 'pd-allowed' | 'pd-prove'
  | 'room-limit' | 'list-1' | 'list-1-cover' | 'list-2' | 'list-3' | 'list-4'
  | 'cite-clause' | 'copay' | 'left-out' | 'late' | 'grievance' | 'ombudsman';
