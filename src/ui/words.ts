import type { ToolName } from '../agent/agent';
import type { Lang } from '../core/text';

type P = [string, string];
export const STEP: Record<ToolName, P> = {
  read_papers: ['Read the papers', 'काग़ज़ पढ़ना'], sort_lines: ['Sort the lines', 'पंक्तियाँ छाँटना'], compare_meaning: ['Look up by meaning', 'अर्थ से खोजना'],
  check_cuts: ['Check every cut', 'हर कटौती जाँचना'], weigh_questions: ['Decide what to ask', 'क्या पूछना है, यह तय करना'], ask_person: ['Ask you', 'आपसे पूछना'],
  check_sums: ['Check the sums', 'जोड़ जाँचना'], find_office: ['Find the ombudsman', 'लोकपाल ढूँढना'], set_dates: ['Set the dates', 'तारीख़ें तय करना'],
  write_letters: ['Write the letters', 'चिट्ठियाँ लिखना'], trace_amounts: ['Trace every amount', 'हर रकम मिलाना'], finish: ['Finish', 'काम पूरा'],
};

const W = {
  title: ['Find out which cuts in your health claim were wrong', 'जानिए आपके हेल्थ क्लेम में कौन सी कटौती ग़लत थी'],
  intro: ['The insurer paid less than the bill. ClaimSathi tests every deduction against IRDAI rules, tells you who should bear it, and writes the letters that ask for the money back.', 'बीमा कंपनी ने बिल से कम पैसा दिया। ClaimSathi हर कटौती को IRDAI के नियमों से जाँचता है, बताता है कि पैसा किसे देना चाहिए, और पैसा वापस माँगने की चिट्ठी लिखता है।'],
  private: ['It runs on your device. Your papers are never uploaded.', 'यह आपके फ़ोन या कंप्यूटर पर ही चलता है। काग़ज़ कहीं अपलोड नहीं होते।'],
  pick: ['Pick a claim to try', 'कोई क्लेम चुनिए'],
  check: ['Check this claim', 'यह क्लेम जाँचिए'], own: ['Use my own papers', 'मेरे अपने काग़ज़'], again: ['Check again', 'फिर से जाँचिए'], other: ['Try another claim', 'दूसरा क्लेम देखिए'],
  sample: ['Sample papers. The people, hospitals and insurers are invented.', 'नमूने के काग़ज़। लोग, अस्पताल और कंपनियाँ काल्पनिक हैं।'],
  sheet: ['Claim settlement statement', 'क्लेम सेटलमेंट स्टेटमेंट'], particulars: ['Particulars', 'विवरण'], billed: ['Billed', 'बिल'], cut: ['Deducted', 'कटौती'], bears: ['Illustrative category', 'उदाहरणात्मक श्रेणी'], total: ['Total', 'कुल'],
  insurer: ['Insurer', 'बीमा कंपनी'], hospital: ['Hospital', 'अस्पताल'], you: ['You', 'आप'], split: ['Shared', 'बँटा हुआ'], paid: ['Paid in full', 'पूरा मिला'], leftOut: ['Not in the settlement', 'सेटलमेंट में नहीं'],
  working: ['Checking the claim', 'क्लेम की जाँच हो रही है'], finished: ['Claim checked', 'क्लेम की जाँच पूरी'], waiting: ['Waiting for your answer', 'आपके जवाब का इंतज़ार'],
  'q.differential': ['Does this hospital charge a higher surgeon or theatre fee for a costlier room?', 'क्या यह अस्पताल महँगे कमरे में सर्जन या थिएटर की ज़्यादा फ़ीस लेता है?'],
  'q.differential.help': ['The billing desk or the tariff card can tell you.', 'बिलिंग डेस्क या रेट कार्ड से पता चल सकता है।'],
  'q.line': ['What was "{item}"?', '"{item}" क्या था?'], 'q.line.help': ['A nurse or the bill may say. If you do not know, the insurer has to explain it.', 'नर्स या बिल से पता चल सकता है। न पता हो तो कंपनी को बताना होगा।'],
  'q.roomLimit': ['What is the most your policy pays for a room per day?', 'आपकी पॉलिसी कमरे का रोज़ ज़्यादा से ज़्यादा कितना देती है?'], 'q.roomLimit.help': ['Look for "room rent limit" in the policy schedule.', 'पॉलिसी में "room rent limit" देखिए।'],
  'a.differential.yes': ['Yes, it charges more', 'हाँ, ज़्यादा लेता है'], 'a.differential.no': ['No, one rate for all', 'नहीं, सबका एक रेट'], 'a.differential.unsure': ["I don't know", 'पता नहीं'],
  'a.line.supply': ['Used to treat me', 'इलाज में लगा'], 'a.line.comfort': ['A personal item', 'निजी सामान'], 'a.line.unsure': ["I don't know", 'पता नहीं'],
  'a.roomLimit.unsure': ["I don't know", 'पता नहीं'], 'a.roomLimit.none': ['There is no limit', 'कोई सीमा नहीं'], save: ['Use this limit', 'यह सीमा लगाइए'],
  see: ['See the result', 'नतीजा देखिए'], mustProve: ['Insurer: evidence needed', 'बीमा कंपनी: प्रमाण चाहिए'],
  result: ['Who should bear each cut', 'हर कटौती किसके ज़िम्मे'],
  'slip.insurer': ['The insurer should pay', 'बीमा कंपनी दे'], 'slip.hospital': ['The hospital should take back', 'अस्पताल वापस ले'], 'slip.you': ['Rightly yours', 'आपका अपना हिस्सा'],
  clearPart: ['{x} is clear under the rules.', '{x} नियम से साफ़ है।'], provePart: ['{x} the insurer must pay or prove.', '{x} कंपनी दे या साबित करे।'],
  nothing: ['Nothing here.', 'यहाँ कुछ नहीं।'], nothingInsurer: ['Every cut the insurer made holds up. Do not spend weeks on a complaint.', 'कंपनी की हर कटौती सही निकली। शिकायत में हफ़्ते मत गँवाइए।'],
  yoursNote: ['These cuts follow your policy. Pushing back on them would weaken the rest of your case.', 'ये कटौतियाँ पॉलिसी के मुताबिक़ हैं। इन पर बहस से बाक़ी मामला कमज़ोर होगा।'],
  hospitalNote: ['These belong inside charges you already paid.', 'ये उन खर्चों में शामिल हैं जो आप दे चुके हैं।'],
  rule: ['The rule', 'नियम'], sum: ['The working', 'हिसाब'], source: ['Read the source', 'स्रोत पढ़िए'], prove: ['evidence needed', 'प्रमाण चाहिए'],
  letters: ['Review drafts — training only', 'समीक्षा मसौदे — केवल प्रशिक्षण'], lettersNote: ['Read them and change anything you like. Insurers and hospitals work in English, so the letters are in English.', 'पढ़ लीजिए और जो चाहें बदलिए। कंपनियाँ और अस्पताल अंग्रेज़ी में काम करते हैं, इसलिए चिट्ठियाँ अंग्रेज़ी में हैं।'],
  toInsurer: ['To the insurer', 'बीमा कंपनी को'], toHospital: ['To the hospital', 'अस्पताल को'], copy: ['Copy', 'कॉपी'], copied: ['Copied', 'कॉपी हो गया'], email: ['Open in email', 'ईमेल में खोलिए'], print: ['Print or save as PDF', 'प्रिंट या PDF'],
  dates: ['Dates to keep', 'याद रखने की तारीख़ें'], calendar: ['Add to calendar', 'कैलेंडर में जोड़िए'],
  'd.write': ['Review draft letters', 'मसौदा चिट्ठियों की समीक्षा'], 'd.write.t': ['Training only; do not send these drafts.', 'केवल प्रशिक्षण; ये मसौदे न भेजें।'],
  'd.portal': ['Check IRDAI eligibility', 'IRDAI पात्रता जाँचें'], 'd.portal.t': ['Illustrative checkpoint; independently verify receipt date and official eligibility.', 'उदाहरणात्मक जाँच बिंदु; प्राप्ति की तारीख और आधिकारिक पात्रता स्वतंत्र रूप से जाँचें।'],
  'd.ombudsman': ['Check Ombudsman eligibility', 'लोकपाल पात्रता जाँचें'], 'd.ombudsman.t': ['Official eligibility depends on the actual complaint and response dates.', 'आधिकारिक पात्रता वास्तविक शिकायत और जवाब की तारीखों पर निर्भर है।'],
  'd.last': ['Last day for the ombudsman', 'लोकपाल के लिए आख़िरी दिन'], 'd.last.t': ['If the insurer replies, count one year from that reply.', 'कंपनी जवाब दे तो उस दिन से एक साल गिनिए।'],
  late: ['This claim was settled {n} days late. The insurer letter asks for the interest that is due.', 'यह क्लेम {n} दिन देर से निपटा। चिट्ठी में बनता ब्याज भी माँगा गया है।'],
  ask: ['Ask about this claim', 'इस क्लेम के बारे में पूछिए'], askHint: ['Type in English, Hindi or Hinglish', 'हिंदी, अंग्रेज़ी या हिंग्लिश में लिखिए'], send: ['Ask', 'पूछिए'],
  's1': ['Why were the medicines cut?', 'दवाइयों का पैसा क्यों काटा?'], 's2': ['What if I had taken a cheaper room?', 'अगर सस्ता कमरा लेते तो?'], 's3': ['When must they reply?', 'जवाब कब तक देना होगा?'],
  goLetters: ['Show the letters', 'चिट्ठियाँ दिखाइए'], goDates: ['Show the dates', 'तारीख़ें दिखाइए'],
  'm.loading': ['Loading the language model, {n}%', 'भाषा मॉडल लोड हो रहा है, {n}%'], 'm.ready': ['Language model running on this device', 'भाषा मॉडल इसी डिवाइस पर चल रहा है'], 'm.off': ['Language model not available. The checks still work.', 'भाषा मॉडल नहीं मिला। जाँच फिर भी चलेगी।'],
  'own.title': ['Your papers', 'आपके काग़ज़'], 'own.intro': ['Add a PDF, a photo or text. Only the settlement letter is needed. The bill and the policy make the check sharper.', 'PDF, फ़ोटो या टेक्स्ट जोड़िए। सिर्फ़ सेटलमेंट चिट्ठी ज़रूरी है। बिल और पॉलिसी से जाँच और पक्की होती है।'],
  'own.letter': ['Settlement letter', 'सेटलमेंट चिट्ठी'], 'own.bill': ['Hospital bill', 'अस्पताल का बिल'], 'own.policy': ['Policy schedule', 'पॉलिसी शेड्यूल'],
  'own.add': ['Add a file', 'फ़ाइल जोड़िए'], 'own.paste': ['or paste the text here', 'या यहाँ टेक्स्ट पेस्ट कीजिए'], 'own.reading': ['Reading {name}', '{name} पढ़ा जा रहा है'], 'own.next': ['Read my papers', 'मेरे काग़ज़ पढ़िए'], 'own.back': ['Back', 'वापस'],
  'own.fail': ['I could not read a deduction table in that. Paste the lines as: item, billed, deducted, paid, reason. Or add the lines by hand below.', 'इसमें कटौती की तालिका नहीं मिली। पंक्तियाँ ऐसे पेस्ट कीजिए: सामान, बिल, कटौती, मिला, कारण। या नीचे हाथ से भरिए।'],
  'own.badfile': ['That file could not be read. Try a clearer photo, a PDF with text, or paste the text.', 'यह फ़ाइल नहीं पढ़ी जा सकी। साफ़ फ़ोटो या टेक्स्ट वाली PDF दीजिए, या टेक्स्ट पेस्ट कीजिए।'],
  'own.sample': ['No papers at hand? Load three sample PDFs', 'काग़ज़ पास नहीं? नमूने की तीन PDF खोलिए'],
  'own.confirm': ['Is this what your papers say?', 'क्या आपके काग़ज़ों में यही लिखा है?'], 'own.confirmNote': ['Correct anything I misread. The result is only as good as these numbers.', 'कुछ ग़लत पढ़ा हो तो ठीक कीजिए। नतीजा इन्हीं आँकड़ों पर टिका है।'],
  'own.reason': ['Reason given', 'बताया गया कारण'], 'own.addLine': ['Add a line', 'पंक्ति जोड़िए'], 'own.remove': ['Remove', 'हटाइए'], 'own.go': ['These are right, check them', 'सब सही है, जाँचिए'],
  'f.name': ['Policyholder', 'पॉलिसीधारक'], 'f.insurer': ['Insurer', 'बीमा कंपनी'], 'f.claimNo': ['Claim number', 'क्लेम नंबर'], 'f.hospital': ['Hospital', 'अस्पताल'], 'f.city': ['City', 'शहर'], 'f.limit': ['Room limit per day, ₹', 'कमरे की सीमा रोज़, ₹'], 'f.rate': ['Room rent per day, ₹', 'कमरे का किराया रोज़, ₹'], 'f.days': ['Days in the room', 'कमरे में दिन'], 'f.copay': ['Co-payment, %', 'को-पेमेंट, %'], 'f.cover': ['Policy covers consumables', 'पॉलिसी में कंज़्यूमेबल कवर है'],
  notLegal: ['ClaimSathi explains published rules and does the sums. It is not legal advice, and your policy wording has the last word.', 'ClaimSathi प्रकाशित नियम समझाता है और हिसाब करता है। यह क़ानूनी सलाह नहीं है। आख़िरी बात आपकी पॉलिसी के शब्दों की है।'],
  sources: ['Rules used', 'इस्तेमाल किए गए नियम'], code: ['Source code', 'सोर्स कोड'], error: ['Something went wrong while checking. Your papers are still here, so you can try again.', 'जाँच में गड़बड़ हुई। काग़ज़ यहीं हैं, फिर से कोशिश कीजिए।'],
} satisfies Record<string, P>;

export type Word = keyof typeof W;
export const word = (k: Word, lang: Lang, v: Record<string, string> = {}): string =>
  W[k][lang === 'hi' ? 1 : 0].replace(/\{(\w+)\}/g, (_, n: string) => v[n] ?? '');
export const step = (t: ToolName, lang: Lang): string => STEP[t][lang === 'hi' ? 1 : 0];
export const WORDS = W;
