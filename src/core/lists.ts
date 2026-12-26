import type { ListNo } from './types';

/**
 * Annexure I to IRDAI/HLT/REG/CIR/176/09/2019 (27 September 2019).
 * I   optional items, payable only if the policy covers them
 * II  part of the room charge
 * III part of the procedure charge
 * IV  part of the cost of treatment
 */
const RAW: Record<ListNo, string> = {
  I: `Baby food|Baby utilities charges|Beauty services|Belts / braces|Buds|Cold pack / hot pack|Carry bags|Email / internet charges|Food charges (other than patient's diet provided by hospital)|Leggings|Laundry charges|Mineral water|Sanitary pad|Telephone charges|Guest services|Crepe bandage|Diaper of any type|Eyelet collar|Slings|Blood grouping and cross matching of donors samples|Service charges where nursing charge also charged|Television charges|Surcharges|Attendant charges|Extra diet of patient (other than that which forms part of bed charge)|Birth certificate|Certificate charges|Courier charges|Conveyance charges|Medical certificate|Medical records|Photocopies charges|Mortuary charges|Walking aids charges|Oxygen cylinder (for usage outside the hospital)|Spacer|Spirometer|Nebulizer kit|Steam inhaler|Armsling|Thermometer|Cervical collar|Splint|Diabetic foot wear|Knee braces (long / short / hinged)|Knee immobilizer / shoulder immobilizer|Lumbo sacral belt|Nimbus bed or water or air bed charges|Ambulance collar|Ambulance equipment|Abdominal binder|Private nurses charges - special nursing charges|Sugar free tablets|Creams, powders, lotions (toiletries)|ECG electrodes|Gloves|Nebulisation kit|Any kit with no details mentioned (delivery kit, orthokit, recovery kit, etc.)|Kidney tray|Mask|Ounce glass|Oxygen mask|Pelvic traction belt|Pan can|Trolley cover|Urometer, urine jug|Ambulance|Vasofix safety`,
  II: `Baby charges (unless specified / indicated)|Hand wash|Shoe cover|Caps|Cradle charges|Comb|Eau-de-cologne / room fresheners|Foot cover|Gown|Slippers|Tissue paper|Tooth paste|Tooth brush|Bed pan|Face mask|Flexi mask|Hand holder|Sputum cup|Disinfectant lotions|Luxury tax|HVAC|Housekeeping charges|Air conditioner charges|IM IV injection charges|Clean sheet|Blanket / warmer blanket|Admission kit|Diabetic chart charges|Documentation charges / administrative expenses|Discharge procedure charges|Daily chart charges|Entrance pass / visitors pass charges|Expenses related to prescription on discharge|File opening charges|Incidental expenses / misc. charges (not explained)|Patient identification band / name tag|Pulse oximeter charges`,
  III: `Hair removal cream|Disposable razor charges (for site preparations)|Eye pad|Eye shield|Camera cover|DVD, CD charges|Gauze soft|Gauze|Ward and theatre booking charges|Arthroscopy and endoscopy instruments|Microscope cover|Surgical blades, harmonic scalpel, shaver|Surgical drill|Eye kit|Eye drape|X-ray film|Boyles apparatus charges|Cotton|Cotton bandage|Surgical tape|Apron|Tourniquet|Orthobundle, gynaec bundle`,
  IV: `Admission / registration charges|Hospitalisation for evaluation / diagnostic purpose|Urine container|Blood reservation charges and ante natal booking charges|BIPAP machine|CPAP / CAPD equipment|Infusion pump - cost|Hydrogen peroxide / spirit / disinfectants etc.|Nutrition planning charges - dietician charges - diet charges|HIV kit|Antiseptic mouthwash|Lozenges|Mouth paint|Vaccination charges|Alcohol swabs|Scrub solution / sterillium|Glucometer and strips|Urine bag`,
};

/** Words hospitals really print, mapped to the official item. "list:number" => spellings. */
const ALIASES: Record<string, string[]> = {
  'I:4': ['belt', 'brace'], 'I:5': ['ear buds', 'johnson buds'], 'I:6': ['ice pack', 'hot water bag', 'cold pack'],
  'I:7': ['carry bag', 'polythene bag'], 'I:8': ['wifi charges', 'internet'],
  'I:9': ['attendant food', 'attendant meals', 'attendant meal', 'visitor food', 'food for attendant', 'cafeteria', 'food and beverages', 'canteen charges'],
  'I:12': ['bottled water', 'water bottle'], 'I:11': ['laundry', 'linen washing'], 'I:14': ['telephone', 'phone charges'],
  'I:16': ['crepe bandage', 'creep bandage', 'crape bandage'], 'I:17': ['diaper', 'adult diaper', 'diapers', 'underpad'],
  'I:18': ['eyelet collar'], 'I:19': ['sling'], 'I:20': ['donor screening', 'donor sample', 'donor grouping'],
  'I:21': ['service charge'], 'I:22': ['tv charges', 'television'], 'I:23': ['surcharge'],
  'I:24': ['attendant charges', 'attendant bed', 'attendant stay', 'companion charges', 'extra bed for attendant'],
  'I:28': ['courier'], 'I:30': ['medical certificate', 'fitness certificate'], 'I:31': ['medical record', 'mrd charges', 'records charges'],
  'I:32': ['photocopy', 'xerox'], 'I:34': ['walker', 'walking stick', 'crutches', 'crutch'], 'I:36': ['spacer', 'zerostat'],
  'I:37': ['spirometer', 'spirometre', 'incentive spirometer', 'respirometer'], 'I:38': ['nebulizer kit', 'nebuliser kit', 'nebulizer mask'],
  'I:39': ['steam inhaler', 'vaporizer', 'vaporiser'], 'I:40': ['arm sling', 'armsling'], 'I:41': ['thermometer', 'digital thermometer'],
  'I:42': ['cervical collar', 'neck collar'], 'I:43': ['splint'], 'I:45': ['knee brace', 'knee cap'], 'I:46': ['knee immobilizer', 'knee immobiliser', 'shoulder immobilizer', 'shoulder immobiliser'],
  'I:47': ['ls belt', 'lumbar belt', 'lumbo sacral belt'], 'I:48': ['air bed', 'water bed', 'alpha bed', 'air mattress'],
  'I:51': ['abdominal binder', 'abdominal belt'], 'I:52': ['private nurse', 'special nurse', 'special nursing'],
  'I:53': ['sugar free'], 'I:54': ['toiletries', 'toiletry kit', 'body lotion', 'baby powder', 'moisturiser'],
  'I:55': ['ecg electrode', 'ecg electrodes', 'ecg leads', 'chest leads', 'ecg dots'],
  'I:56': ['gloves', 'glove', 'examination gloves', 'surgical gloves', 'sterile gloves'], 'I:57': ['nebulisation kit', 'nebulization kit'],
  'I:58': ['delivery kit', 'ortho kit', 'recovery kit', 'procedure kit', 'disposable kit', 'surgical kit', 'opd kit'],
  'I:59': ['kidney tray', 'k tray'], 'I:60': ['mask', 'masks', 'n95 mask', 'surgical mask', '3 ply mask'], 'I:61': ['ounce glass', 'medicine cup'],
  'I:62': ['oxygen mask', 'o2 mask', 'venturi mask'], 'I:64': ['pan can'], 'I:65': ['trolley cover', 'trolly cover'],
  'I:66': ['urometer', 'urine jug', 'uro meter'], 'I:67': ['ambulance', 'ambulance charges'], 'I:68': ['vasofix', 'vasofix safety'],
  'II:2': ['hand wash', 'handwash', 'hand sanitizer', 'hand sanitiser'], 'II:3': ['shoe cover', 'shoe covers'], 'II:4': ['cap', 'caps', 'surgeon cap', 'bouffant cap', 'head cap'],
  'II:7': ['room freshener', 'eau de cologne'], 'II:8': ['foot cover'], 'II:9': ['gown', 'patient gown', 'ot gown', 'surgical gown', 'patient dress'],
  'II:10': ['slippers', 'slipper'], 'II:11': ['tissue paper', 'tissue roll', 'tissue box', 'wet wipes'], 'II:12': ['toothpaste', 'tooth paste'], 'II:13': ['toothbrush', 'tooth brush'],
  'II:14': ['bed pan', 'bedpan', 'urinal'], 'II:15': ['face mask'], 'II:18': ['sputum cup', 'sputum container', 'sputum mug'], 'II:19': ['disinfectant lotion', 'dettol', 'savlon'],
  'II:20': ['luxury tax'], 'II:21': ['hvac'], 'II:22': ['house keeping', 'housekeeping', 'cleaning charges'], 'II:23': ['ac charges', 'air conditioner', 'air conditioning'],
  'II:24': ['injection charges', 'injection administration', 'iv administration'], 'II:25': ['clean sheet', 'bed sheet', 'bedsheet', 'linen charges', 'draw sheet'],
  'II:26': ['blanket', 'warmer blanket'], 'II:27': ['admission kit', 'welcome kit', 'patient kit'], 'II:28': ['diabetic chart'],
  'II:29': ['documentation', 'documentation charges', 'admin charges', 'administrative charges', 'administration charges', 'processing charges', 'tpa charges', 'insurance processing', 'tpa processing'],
  'II:30': ['discharge procedure', 'discharge charges', 'discharge summary charges'], 'II:31': ['daily chart', 'chart charges'], 'II:32': ['visitor pass', 'visitors pass', 'entrance pass', 'attendant pass', 'gate pass'],
  'II:34': ['file charges', 'file opening', 'file charge', 'folder charges', 'file and documentation'], 'II:35': ['misc charges', 'miscellaneous', 'incidental', 'sundry', 'other charges'],
  'II:36': ['id band', 'identification band', 'name tag', 'wrist band', 'patient band'], 'II:37': ['pulse oximeter', 'pulseoxymeter', 'spo2 charges', 'spo2 monitoring'],
  'III:1': ['hair removal', 'veet'], 'III:2': ['razor', 'razors', 'prep razor', 'shaving kit'], 'III:3': ['eye pad'], 'III:4': ['eye shield'], 'III:5': ['camera cover'],
  'III:6': ['cd charges', 'dvd', 'angio cd', 'cd dvd'], 'III:8': ['gauze', 'gauze swab', 'gauze piece', 'gamjee', 'gauze cotton'], 'III:9': ['theatre booking', 'ot booking'],
  'III:10': ['endoscopy instruments', 'arthroscopy instruments', 'instrument charges'], 'III:12': ['surgical blade', 'surgical blades', 'harmonic scalpel', 'bp blade', 'shaver blade'],
  'III:13': ['surgical drill', 'drill bit'], 'III:16': ['x ray film', 'xray film', 'film charges'], 'III:17': ['boyles apparatus', 'anaesthesia machine charges'],
  'III:18': ['cotton', 'cotton roll'], 'III:19': ['cotton bandage', 'roller bandage'], 'III:20': ['surgical tape', 'micropore', 'dynaplast', 'adhesive tape', 'leucoplast', 'transpore'],
  'III:21': ['apron', 'plastic apron'], 'III:22': ['tourniquet', 'torniquet'],
  'IV:1': ['registration', 'registration charges', 'admission charges', 'admission fee', 'registration fee'], 'IV:3': ['urine container', 'urine culture bottle'],
  'IV:4': ['blood reservation'], 'IV:5': ['bipap', 'bipap machine'], 'IV:6': ['cpap', 'capd'], 'IV:7': ['infusion pump', 'syringe pump'],
  'IV:8': ['hydrogen peroxide', 'spirit', 'betadine solution', 'surgical spirit'], 'IV:9': ['dietician', 'dietitian', 'diet charges', 'nutrition planning', 'diet counselling', 'nutritionist'],
  'IV:10': ['hiv kit'], 'IV:11': ['mouthwash', 'mouth wash', 'chlorhexidine mouth'], 'IV:12': ['lozenges'], 'IV:14': ['vaccination'],
  'IV:15': ['alcohol swab', 'alcohol swabs', 'spirit swab'], 'IV:16': ['sterillium', 'scrub solution', 'hand rub'], 'IV:17': ['glucometer', 'glucometer strips', 'glucose strips', 'sugar strips'],
  'IV:18': ['urine bag', 'urobag', 'uro bag', 'urosac'],
};

export interface ListItem { no: ListNo; item: number; name: string; names: string[] }

export const LIST_ITEMS: ListItem[] = (Object.keys(RAW) as ListNo[]).flatMap((no) =>
  RAW[no].split('|').map((name, i) => ({ no, item: i + 1, name, names: [name, ...(ALIASES[`${no}:${i + 1}`] ?? [])] })),
);

export const LIST_TITLES: Record<ListNo, string> = {
  I: 'Optional items',
  II: 'Part of the room charge',
  III: 'Part of the procedure charge',
  IV: 'Part of the cost of treatment',
};
