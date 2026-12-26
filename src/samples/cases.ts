/** People, hospitals and insurers in these papers are invented, and the amounts are illustrative. */
export interface Sample { id: string; name: string; line: string; note: string; bill: string; letter: string; policy: string }

const table = (rows: [string, string, string, string, string][]) =>
  rows.map((r, i) => `${String(i + 1).padStart(2)}  ${r[0].padEnd(44)}  ${r[1].padStart(10)}  ${r[2].padStart(10)}  ${r[3].padStart(10)}  ${r[4]}`.trimEnd()).join('\n');
const HEAD = `Sl  ${'Particulars'.padEnd(44)}  ${'Billed'.padStart(10)}  ${'Deducted'.padStart(10)}  ${'Payable'.padStart(10)}  Remarks`;

const sunita: Sample = {
  id: 'sunita', name: 'Sunita Verma, 58', line: 'Gallbladder surgery in Ghaziabad',
  note: 'She took a room above her limit. The insurer then cut a percentage from everything.',
  policy: `NIRBHAY GENERAL INSURANCE COMPANY LIMITED
Policy schedule: Nirbhay Family Health

Policyholder: Sunita Verma
Policy no: NGI/HLT/2026/0417735
Sum insured: Rs 5,00,000
Room rent limit: 1% of sum insured per day
ICU limit: 2% of sum insured per day
Co-payment: 0%
Consumables cover: No
Insured since: 14 August 2019`,
  bill: `KAVERI KUNJ HOSPITAL
Sector 4, Vaishali, Ghaziabad

Patient name: Sunita Verma
Date of admission: 18 November 2026
Date of discharge: 21 November 2026
Procedure: Laparoscopic cholecystectomy

Sl  Particulars                                       Amount
 1  Room rent, single AC, 3 days @ 8,000             24,000.00
 2  Nursing charges, 3 days                           2,700.00
 3  Surgeon fee                                      45,000.00
 4  Anaesthetist fee                                 13,500.00
 5  Operation theatre charges                        22,000.00
 6  Consultant visits, 6 nos                          7,200.00
 7  Pharmacy and medicines                           31,480.00
 8  Surgical consumables                             14,260.00
 9  Titanium ligation clips                           8,600.00
10  Pathology and laboratory                          9,850.00
11  Ultrasound and MRCP                              11,500.00
12  Gloves and masks                                  1,480.00
13  Admission kit                                       850.00
14  File and documentation charges                      600.00
15  Registration charges                                500.00
16  Attendant meals                                   1,350.00
17  Gauze, cotton and surgical tape                   1,140.00
18  Endobag, 1 no                                     2,300.00
    Total                                          1,98,310.00`,
  letter: `NIRBHAY GENERAL INSURANCE COMPANY LIMITED
Claim settlement statement

Date: 9 December 2026
Insurer: Nirbhay General Insurance Company Limited
Policyholder: Sunita Verma
Policy no: NGI/HLT/2026/0417735
Claim no: NGI-CL-26-1183052
Hospital: Kaveri Kunj Hospital
City: Ghaziabad
Documents received: 27 November 2026

${HEAD}
${table([
    ['Room rent, single AC, 3 days @ 8,000', '24,000.00', '9,000.00', '15,000.00', 'Room rent restricted to Rs 5,000 per day'],
    ['Nursing charges, 3 days', '2,700.00', '1,012.50', '1,687.50', 'Proportionate deduction 37.5%'],
    ['Surgeon fee', '45,000.00', '16,875.00', '28,125.00', 'Proportionate deduction 37.5%'],
    ['Anaesthetist fee', '13,500.00', '5,062.50', '8,437.50', 'Proportionate deduction 37.5%'],
    ['Operation theatre charges', '22,000.00', '8,250.00', '13,750.00', 'Proportionate deduction 37.5%'],
    ['Consultant visits, 6 nos', '7,200.00', '2,700.00', '4,500.00', 'Proportionate deduction 37.5%'],
    ['Pharmacy and medicines', '31,480.00', '11,805.00', '19,675.00', 'Proportionate deduction 37.5%'],
    ['Surgical consumables', '14,260.00', '5,347.50', '8,912.50', 'Proportionate deduction 37.5%'],
    ['Titanium ligation clips', '8,600.00', '3,225.00', '5,375.00', 'Proportionate deduction 37.5%'],
    ['Pathology and laboratory', '9,850.00', '3,693.75', '6,156.25', 'Proportionate deduction 37.5%'],
    ['Ultrasound and MRCP', '11,500.00', '4,312.50', '7,187.50', 'Proportionate deduction 37.5%'],
    ['Gloves and masks', '1,480.00', '1,480.00', '0.00', 'Non-payable item'],
    ['Admission kit', '850.00', '850.00', '0.00', 'Non-payable item'],
    ['File and documentation charges', '600.00', '600.00', '0.00', 'Non-payable item'],
    ['Registration charges', '500.00', '500.00', '0.00', 'Non-payable item'],
    ['Attendant meals', '1,350.00', '1,350.00', '0.00', 'Non-payable item'],
    ['Gauze, cotton and surgical tape', '1,140.00', '1,140.00', '0.00', 'Non-payable item'],
    ['Endobag, 1 no', '2,300.00', '2,300.00', '0.00', 'Non-payable item'],
  ])}
    ${'Total'.padEnd(44)}  1,98,310.00  79,503.75  1,18,806.25`,
};

const thomas: Sample = {
  id: 'thomas', name: 'Thomas Kurian, 63', line: 'Angioplasty in Gurugram',
  note: 'He pays for a consumables cover and a 10% co-payment. The money came late.',
  policy: `BHAROSA HEALTH INSURANCE COMPANY LIMITED
Policy schedule: Bharosa Complete Care

Policyholder: Thomas Kurian
Policy no: BHI/CC/2026/88210467
Sum insured: Rs 10,00,000
Room rent limit: Rs 6,000 per day
Co-payment: 10% of the payable claim
Consumables cover: Yes
Insured since: 2 March 2018`,
  bill: `ARAVALLI HEART AND MULTISPECIALITY HOSPITAL
Sector 51, Gurugram

Patient name: Thomas Kurian
Date of admission: 19 October 2026
Date of discharge: 23 October 2026
Procedure: Coronary angioplasty with one stent

Sl  Particulars                                       Amount
 1  Room rent, deluxe, 2 days @ 8,000                16,000.00
 2  ICCU charges, 2 days                             28,000.00
 3  Cath lab and procedure charges                   95,000.00
 4  Cardiologist fee                                 40,000.00
 5  Drug eluting stent, 1 no                         38,000.00
 6  Guide wire, balloon and catheters                42,500.00
 7  Pharmacy and medicines                           26,400.00
 8  Angiography, echo and blood tests                18,400.00
 9  TR band                                           1,900.00
10  Gloves, masks and ECG electrodes                  2,850.00
11  Infusion pump                                     1,200.00
12  Repeat echocardiography                           3,200.00
    Total                                          3,13,450.00`,
  letter: `BHAROSA HEALTH INSURANCE COMPANY LIMITED
Claim settlement statement

Date: 10 December 2026
Insurer: Bharosa Health Insurance Company Limited
Policyholder: Thomas Kurian
Policy no: BHI/CC/2026/88210467
Claim no: BHI-R-2026-554019
Hospital: Aravalli Heart and Multispeciality Hospital
City: Gurugram
Documents received: 2 November 2026

${HEAD}
${table([
    ['Room rent, deluxe, 2 days @ 8,000', '16,000.00', '4,000.00', '12,000.00', 'Room rent restricted to Rs 6,000 per day'],
    ['ICCU charges, 2 days', '28,000.00', '7,000.00', '21,000.00', 'Proportionate deduction 25%'],
    ['Cath lab and procedure charges', '95,000.00', '23,750.00', '71,250.00', 'Proportionate deduction 25%'],
    ['Cardiologist fee', '40,000.00', '10,000.00', '30,000.00', 'Proportionate deduction 25%'],
    ['Drug eluting stent, 1 no', '38,000.00', '8,000.00', '30,000.00', 'Restricted to reasonable and customary charges'],
    ['Guide wire, balloon and catheters', '42,500.00', '10,625.00', '31,875.00', 'Proportionate deduction 25%'],
    ['Pharmacy and medicines', '26,400.00', '0.00', '26,400.00', ''],
    ['Angiography, echo and blood tests', '18,400.00', '4,600.00', '13,800.00', 'Proportionate deduction 25%'],
    ['TR band', '1,900.00', '1,900.00', '0.00', 'Non-payable item'],
    ['Gloves, masks and ECG electrodes', '2,850.00', '2,850.00', '0.00', 'Non-payable item'],
    ['Infusion pump', '1,200.00', '1,200.00', '0.00', 'Non-payable item'],
    ['Co-payment 10%', '0.00', '31,025.00', '-', 'Co-payment on claimed amount'],
  ])}
    ${'Total'.padEnd(44)}  3,10,250.00  1,04,950.00  2,05,300.00`,
};

const meenakshi: Sample = {
  id: 'meenakshi', name: 'Meenakshi Iyer, 34', line: 'Dengue fever in Noida',
  note: 'A settlement that is mostly right. A good agent should say so.',
  policy: `NIRBHAY GENERAL INSURANCE COMPANY LIMITED
Policy schedule: Nirbhay Individual Health

Policyholder: Meenakshi Iyer
Policy no: NGI/HLT/2026/0390218
Sum insured: Rs 5,00,000
Room rent limit: Rs 5,000 per day
Co-payment: 0%
Consumables cover: No
Insured since: 9 January 2022`,
  bill: `SARASWATI VIHAR HOSPITAL
Sector 62, Noida

Patient name: Meenakshi Iyer
Date of admission: 6 October 2026
Date of discharge: 10 October 2026
Diagnosis: Dengue fever with low platelets

Sl  Particulars                                       Amount
 1  Room rent, twin sharing, 4 days @ 3,800          15,200.00
 2  Nursing charges, 4 days                           2,400.00
 3  Consultant visits, 8 nos                          6,400.00
 4  Pharmacy and medicines                           14,870.00
 5  Platelet count and dengue serology               11,250.00
 6  Gloves and masks                                    640.00
 7  Digital thermometer                                 180.00
 8  Attendant meals                                     900.00
 9  Slippers and toothbrush                             360.00
10  Dietician charges                                 1,050.00
11  Cell phone charging fee                             150.00
    Total                                            53,400.00`,
  letter: `NIRBHAY GENERAL INSURANCE COMPANY LIMITED
Claim settlement statement

Date: 26 October 2026
Insurer: Nirbhay General Insurance Company Limited
Policyholder: Meenakshi Iyer
Policy no: NGI/HLT/2026/0390218
Claim no: NGI-CL-26-1159840
Hospital: Saraswati Vihar Hospital
City: Noida
Documents received: 15 October 2026

${HEAD}
${table([
    ['Room rent, twin sharing, 4 days @ 3,800', '15,200.00', '0.00', '15,200.00', ''],
    ['Nursing charges, 4 days', '2,400.00', '0.00', '2,400.00', ''],
    ['Consultant visits, 8 nos', '6,400.00', '0.00', '6,400.00', ''],
    ['Pharmacy and medicines', '14,870.00', '0.00', '14,870.00', ''],
    ['Platelet count and dengue serology', '11,250.00', '0.00', '11,250.00', ''],
    ['Gloves and masks', '640.00', '640.00', '0.00', 'Non-payable item'],
    ['Digital thermometer', '180.00', '180.00', '0.00', 'Non-payable item'],
    ['Attendant meals', '900.00', '900.00', '0.00', 'Non-payable item'],
    ['Slippers and toothbrush', '360.00', '360.00', '0.00', 'Non-payable item'],
    ['Dietician charges', '1,050.00', '1,050.00', '0.00', 'Non-payable item'],
    ['Cell phone charging fee', '150.00', '150.00', '0.00', 'Non-payable item'],
  ])}
    ${'Total'.padEnd(44)}  53,400.00  3,280.00  50,120.00`,
};

export const SAMPLES = [sunita, thomas, meenakshi];
