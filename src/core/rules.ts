import type { RuleId } from './types';

export interface Source { title: string; ref: string; date: string; url: string | null }

export const SOURCES = {
  policy: { title: 'Your own policy schedule', ref: 'policy schedule', date: 'current policy year', url: null },
  proportionate: {
    title: 'IRDAI guidelines on product filing, norms on proportionate deductions',
    ref: 'IRDAI/HLT/REG/CIR/151/06/2020', date: '11 June 2020', url: 'https://taxguru.in/?p=725992',
  },
  lists: {
    title: 'IRDAI modification guidelines on standardization in health insurance, Annexure I',
    ref: 'IRDAI/HLT/REG/CIR/176/09/2019', date: '27 September 2019',
    url: 'https://taxguru.in/corporate-law/modification-guidelines-standardization-health-insurance.html',
  },
  health2024: {
    title: 'IRDAI Master Circular on Health Insurance Business, para 17', ref: 'Master Circular 2024', date: '29 May 2024',
    url: 'https://taxguru.in/corporate-law/master-circular-irdai-insurance-productsregulations-2024health-insurance.html',
  },
  ppi2024: {
    title: "IRDAI Master Circular on Protection of Policyholders' Interests", ref: 'Master Circular 2024', date: '5 September 2024',
    url: 'https://www.mondaq.com/india/insurance-laws-and-products/1536672/irdais-update-on-turnaround-times-for-insurance-companies',
  },
  grievance: {
    title: 'IRDAI policyholder site, grievance cell', ref: 'policyholder.gov.in', date: 'read December 2026',
    url: 'https://policyholder.gov.in/web/guest/grievance-cell-cad',
  },
  ombudsman: {
    title: 'Council for Insurance Ombudsmen, FAQs', ref: 'cioins.co.in', date: 'read December 2026', url: 'https://cioins.co.in/Faqs',
  },
} satisfies Record<string, Source>;

export interface Rule { id: RuleId; name: string; text: string; source: Source }

const R = (id: RuleId, name: string, text: string, source: Source): [RuleId, Rule] => [id, { id, name, text, source }];

export const RULES = Object.fromEntries([
  R('pd-excluded', 'Medicines, implants and tests are outside the room-rent percentage',
    'An insurer may reduce only "associated medical expenses" in proportion to the room rent. The cost of pharmacy and consumables, implants and medical devices, and diagnostics may not be part of that definition.', SOURCES.proportionate),
  R('pd-icu', 'ICU charges are never cut in proportion',
    "Insurers are not permitted to apply proportionate deduction to ICU charges, because there are no different categories of ICU.", SOURCES.proportionate),
  R('pd-flat', 'No percentage cut where the hospital charges every room the same',
    'Proportionate deductions are not applied for hospitals that do not follow differential billing, or for expenses that do not change with the room category.', SOURCES.proportionate),
  R('pd-allowed', 'Room-linked fees can be cut in proportion',
    'Where the hospital charges more for a higher room, the insurer may reduce associated medical expenses such as surgeon, theatre and visit fees in the ratio of the eligible room rent to the actual one.', SOURCES.proportionate),
  R('pd-prove', 'The insurer has to show that the hospital bills by room category',
    'A percentage cut on room-linked fees is allowed only if the hospital follows differential billing. The insurer applied it, so the insurer can be asked for the tariff that proves it.', SOURCES.proportionate),
  R('room-limit', 'Room rent above your limit is yours',
    "Your policy pays room rent up to a daily limit. The part above it is your share. Anything cut beyond that part is not.", SOURCES.policy),
  R('list-1', 'Optional items are yours unless your policy covers them',
    "IRDAI's List I names 68 items that a policy need not pay for. Without a consumables cover they are the patient's cost.", SOURCES.lists),
  R('list-1-cover', 'Your consumables cover pays for these',
    "List I items are optional: they become payable when the policy includes cover for them. Your policy schedule shows that cover.", SOURCES.lists),
  R('list-2', 'This belongs inside the room charge',
    'List II items are part of the room charge. Insurers must see to it that hospitals do not bill them to the patient separately.', SOURCES.lists),
  R('list-3', 'This belongs inside the procedure charge',
    'List III items are part of the procedure charge. Insurers must see to it that hospitals do not bill them to the patient separately.', SOURCES.lists),
  R('list-4', 'This belongs inside the cost of treatment',
    'List IV items are part of the cost of treatment. Insurers must see to it that hospitals do not bill them to the patient separately.', SOURCES.lists),
  R('cite-clause', 'Every partial refusal must name the policy clause',
    'When a claim is partly disallowed, the insurer must give full details with reference to the specific terms and conditions of the policy document.', SOURCES.health2024),
  R('copay', 'Your agreed share', 'A co-payment is the percentage of the payable claim that the policy leaves with you. It is worked out on what is payable, not on what was billed.', SOURCES.policy),
  R('left-out', 'A bill item that the settlement never mentions',
    'The insurer has to account for each part of the claim it does not pay, with the clause. An item missing from the settlement has no reason given at all.', SOURCES.health2024),
  R('late', 'Interest is due on a late settlement',
    'A reimbursement claim is to be settled within 15 days of submission. After that the insurer owes interest at the bank rate plus 2 percent, without being asked.', SOURCES.ppi2024),
  R('grievance', 'The insurer has two weeks to resolve a complaint',
    "Write to the insurer's Grievance Redressal Officer first. If it is not resolved in two weeks, take it to IRDAI's Bima Bharosa portal or call 155255.", SOURCES.grievance),
  R('ombudsman', 'The Insurance Ombudsman is free',
    "If the insurer refuses, or does not answer within a month, you can go to the Insurance Ombudsman within one year. There is no fee, and the limit is ₹50 lakh.", SOURCES.ombudsman),
]) as Record<RuleId, Rule>;
