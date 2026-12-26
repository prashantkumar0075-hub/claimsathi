import { showDate } from './dates';
import type { Msg, Category, Owner, RuleId } from './types';

export type Lang = 'en' | 'hi';
type Pair = [en: string, hi: string];

/** Sentences built from facts. {name} is filled from the message. */
const T: Record<string, Pair> = {
  'w.zero': ['Allowed cut ₹0, actual cut {cut}', 'जायज़ कटौती ₹0, असल कटौती {cut}'],
  'w.room': ['({rate} − {limit}) × {days} days = {due}', '({rate} − {limit}) × {days} दिन = {due}'],
  'w.roomUnknown': ['Room limit or daily rate not found', 'कमरे की सीमा या रोज़ का किराया नहीं मिला'],
  'w.ratio': ['{billed} × {pct} = {due}', '{billed} × {pct} = {due}'],
  'w.copayPct': ['Your policy sets a {pct} share', 'आपकी पॉलिसी में {pct} हिस्सा तय है'],
  'w.copay': ['{base} payable × {pct} = {due}', '{base} देय × {pct} = {due}'],
  'w.list': ['IRDAI List {no}, item {item}: {name}', 'IRDAI सूची {no}, क्रम {item}: {name}'],
  'w.youSaid': ['You told me this was a personal item', 'आपने बताया कि यह निजी सामान था'],
  'w.noClause': ['{cut} cut from {billed}, no clause named', '{billed} में से {cut} काटे, कोई शर्त नहीं बताई'],
  'w.notListed': ['No match in IRDAI Lists I to IV', 'IRDAI की सूची I से IV में नहीं है'],
  'w.remark': ['The insurer wrote: {remark}', 'बीमा कंपनी ने लिखा: {remark}'],
  'w.leftOut': ['{amount} on the bill, nothing in the settlement', 'बिल में {amount}, सेटलमेंट में कुछ नहीं'],

  'why.noLimit': ['Your policy has no room rent limit, so there was nothing to cut.', 'आपकी पॉलिसी में कमरे के किराए की कोई सीमा नहीं है, इसलिए कटौती का कोई आधार नहीं।'],
  'why.room': ['Your room cost more per day than your policy allows. This part is yours.', 'आपका कमरा पॉलिसी की सीमा से महँगा था। यह हिस्सा आपका है।'],
  'why.roomOver': ['Only {fair} is above your room limit. The insurer cut {over} too much.', 'सीमा से ऊपर सिर्फ़ {fair} है। कंपनी ने {over} ज़्यादा काटे।'],
  'why.roomUnknown': ['I could not find your room limit, so the insurer should show how it worked this out.', 'मुझे कमरे की सीमा नहीं मिली, इसलिए कंपनी को हिसाब दिखाना चाहिए।'],
  'why.icu': ['ICU charges may not be cut in proportion to room rent.', 'ICU के खर्च में कमरे के किराए के हिसाब से कटौती नहीं हो सकती।'],
  'why.pd.pharmacy': ['The room-rent percentage was applied to medicines. The rule leaves medicines out.', 'कमरे वाला प्रतिशत दवाइयों पर लगा दिया गया। नियम में दवाइयाँ इससे बाहर हैं।'],
  'why.pd.consumable': ['The room-rent percentage was applied to surgical supplies. The rule leaves them out.', 'कमरे वाला प्रतिशत सर्जरी के सामान पर लगा दिया गया। नियम में यह इससे बाहर है।'],
  'why.pd.implant': ['The room-rent percentage was applied to an implant or device. The rule leaves them out.', 'कमरे वाला प्रतिशत इम्प्लांट या उपकरण पर लगा दिया गया। नियम में यह इससे बाहर है।'],
  'why.pd.diagnostics': ['The room-rent percentage was applied to tests. The rule leaves tests out.', 'कमरे वाला प्रतिशत जाँचों पर लगा दिया गया। नियम में जाँचें इससे बाहर हैं।'],
  'why.flat': ['This hospital charges the same fee in every room, so no percentage cut is allowed.', 'यह अस्पताल हर कमरे में एक ही फ़ीस लेता है, इसलिए प्रतिशत कटौती नहीं हो सकती।'],
  'why.pdOver': ['The right percentage is {pct}. The insurer cut {over} too much.', 'सही प्रतिशत {pct} है। कंपनी ने {over} ज़्यादा काटे।'],
  'why.pdFair': ['The hospital charges more for a higher room, so this percentage cut is allowed.', 'महँगे कमरे में अस्पताल ज़्यादा फ़ीस लेता है, इसलिए यह कटौती सही है।'],
  'why.pdProve': ['Allowed only if the hospital charges more for a higher room. The insurer should show the tariff.', 'यह तभी सही है जब महँगे कमरे में फ़ीस ज़्यादा हो। कंपनी अस्पताल की रेट सूची दिखाए।'],
  'why.copay': ['This is the share your policy leaves with you.', 'यह वह हिस्सा है जो पॉलिसी के मुताबिक़ आप देते हैं।'],
  'why.copayOver': ['Your {pct} share is worked out on the payable claim, not on the bill. The insurer took {over} too much.', 'आपका {pct} हिस्सा देय रकम पर लगता है, पूरे बिल पर नहीं। कंपनी ने {over} ज़्यादा लिए।'],
  'why.copayMore': ['Your {pct} share also applies to the money won back, so {extra} comes off the claim.', 'वापस मिली रकम पर भी आपका {pct} हिस्सा लगेगा, इसलिए {extra} कम किए।'],
  'why.cover': ['Your policy includes a consumables cover, so the insurer should pay for this.', 'आपकी पॉलिसी में कंज़्यूमेबल कवर है, इसलिए यह कंपनी को देना चाहिए।'],
  'why.optional': ['This is an optional item and your policy has no cover for it.', 'यह वैकल्पिक सामान है और आपकी पॉलिसी में इसका कवर नहीं है।'],
  'why.comfort': ['A personal item, and your policy has no cover for those.', 'यह निजी सामान है और पॉलिसी में इसका कवर नहीं है।'],
  'why.listII': ['The hospital should not bill this separately. It is part of the room charge.', 'अस्पताल इसे अलग से नहीं जोड़ सकता। यह कमरे के किराए में शामिल है।'],
  'why.listIII': ['The hospital should not bill this separately. It is part of the procedure charge.', 'अस्पताल इसे अलग से नहीं जोड़ सकता। यह ऑपरेशन के खर्च में शामिल है।'],
  'why.listIV': ['The hospital should not bill this separately. It is part of the cost of treatment.', 'अस्पताल इसे अलग से नहीं जोड़ सकता। यह इलाज के खर्च में शामिल है।'],
  'why.customary': ['The insurer called the price unreasonable but named no clause and no comparison.', 'कंपनी ने दाम ज़्यादा बताया, पर न शर्त बताई, न कोई तुलना।'],
  'why.notListed': ["The insurer called this non-payable, but it is not on IRDAI's lists. It has to name the clause.", 'कंपनी ने इसे नॉन-पेएबल कहा, पर यह IRDAI की सूची में नहीं है। उसे शर्त बतानी होगी।'],
  'why.cited': ['The insurer names a clause. Compare it with your policy wording before you accept it.', 'कंपनी ने शर्त बताई है। मानने से पहले पॉलिसी के शब्दों से मिलाइए।'],
  'why.noClause': ['The insurer named no clause for this cut.', 'कंपनी ने इस कटौती की कोई शर्त नहीं बताई।'],
  'why.leftOut': ['This is on the hospital bill, but the settlement never mentions it.', 'यह अस्पताल के बिल में है, पर सेटलमेंट में इसका ज़िक्र ही नहीं।'],

  'L.why.noLimit': ['My policy has no room rent limit.', ''],
  'L.why.roomOver': ['Only {fair} is above my room rent limit. You deducted {over} more than that.', ''],
  'L.why.roomUnknown': ['Please show the limit and the daily rate you used.', ''],
  'L.why.icu': ['You applied the room-rent percentage to ICU charges.', ''],
  'L.why.pd.pharmacy': ['You applied the room-rent percentage to medicines.', ''],
  'L.why.pd.consumable': ['You applied the room-rent percentage to surgical consumables.', ''],
  'L.why.pd.implant': ['You applied the room-rent percentage to an implant or medical device.', ''],
  'L.why.pd.diagnostics': ['You applied the room-rent percentage to diagnostics.', ''],
  'L.why.flat': ['This hospital charges the same fee in every room category.', ''],
  'L.why.pdOver': ['The correct percentage is {pct}. You deducted {over} more than that.', ''],
  'L.why.pdProve': ['Please send the hospital tariff that shows a different fee for each room category.', ''],
  'L.why.copayOver': ['My {pct} co-payment applies to the payable claim, not to the billed amount.', ''],
  'L.why.copayMore': ['My {pct} co-payment on the corrected claim.', ''],
  'L.why.cover': ['My policy schedule includes a consumables cover.', ''],
  'L.why.customary': ['You called the price unreasonable but gave no clause and no comparison.', ''],
  'L.why.notListed': ["You marked it non-payable, but it is not in IRDAI's Lists I to IV. Please name the clause.", ''],
  'L.why.noClause': ['You named no policy clause for this.', ''],
  'L.why.leftOut': ['This is on the hospital bill, but your statement does not mention it.', ''],

  'odd.noHead': ['The table has no headings, so I took the first amount as billed and worked out the rest.', 'तालिका में शीर्षक नहीं थे, इसलिए पहली रकम को बिल माना और बाक़ी निकाला।'],
  'odd.row': ['{item}: billed minus deducted does not equal paid. Please compare this line with your letter.', '{item}: बिल में से कटौती घटाने पर मिली रकम नहीं बैठती। यह पंक्ति चिट्ठी से मिलाइए।'],
  'chk.split': ['{split} shared out of {cut} not paid', '{cut} की कटौती में से {split} का हिसाब मिला'],
  'chk.cap': ['{n} lines compared, none pays back more than was cut', '{n} पंक्तियाँ जाँचीं, कहीं कटौती से ज़्यादा वापसी नहीं'],
  'chk.letter': ['{billed} billed less {cut} cut is {net}. The letter says {stated}', '{billed} में से {cut} घटाकर {net}। चिट्ठी में {stated} है'],

  'do.read': ['I need the facts from your papers first.', 'पहले मुझे आपके काग़ज़ों से जानकारी चाहिए।'],
  'saw.read': ['{cuts} settlement lines and {bill} bill lines. {cut} was cut in all.', 'सेटलमेंट की {cuts} और बिल की {bill} पंक्तियाँ। कुल कटौती {cut}।'],
  'do.sort': ['Each kind of expense has its own rule, so I sort the lines before judging them.', 'हर तरह के खर्च का अलग नियम है, इसलिए पहले पंक्तियाँ छाँटता हूँ।'],
  'saw.sort': ['{known} of {n} cut lines recognised.', 'कटौती की {n} में से {known} पंक्तियाँ पहचानीं।'],
  'do.model': ['The dictionary does not know {items}. I compare the meaning with every listed item.', 'शब्दकोश में {items} नहीं है। मैं इसका अर्थ सूची की हर चीज़ से मिलाता हूँ।'],
  'saw.modelYes': ['{items} means the same as "{near}".', '{items} का मतलब "{near}" है।'],
  'saw.modelNo': ['No match I would trust. Closest was "{near}", and that is only a guess.', 'भरोसे लायक मेल नहीं मिला। सबसे पास "{near}" था, पर वह सिर्फ़ अंदाज़ा है।'],
  'saw.modelOff': ['The language model is not loaded, so I leave this open.', 'भाषा मॉडल लोड नहीं है, इसलिए इसे खुला छोड़ता हूँ।'],
  'do.check': ['Now I test each cut against the rule for its kind.', 'अब हर कटौती को उसके नियम से जाँचता हूँ।'],
  'do.recheck': ['Your answer changes the result, so I work it out again.', 'आपके जवाब से नतीजा बदलता है, इसलिए दोबारा हिसाब करता हूँ।'],
  'saw.check': ['Sample buckets: insurer {insurer}, hospital {hospital}, patient {you}.', 'नमूना श्रेणियाँ: बीमा कंपनी {insurer}, अस्पताल {hospital}, रोगी {you}।'],
  'do.weigh': ['Some facts are missing. I ask only if the answer can move money.', 'कुछ बातें पता नहीं। मैं तभी पूछूँगा जब जवाब से पैसा बदले।'],
  'saw.weigh': ['{ask} worth asking, {skip} not.', '{ask} पूछने लायक, {skip} नहीं।'],
  'saw.weighSkip': ['{item}: I will not ask. Either answer leaves it with the insurer.', '{item}: नहीं पूछूँगा। दोनों जवाबों में यह कंपनी के ज़िम्मे ही रहता है।'],
  'do.ask': ['Your answer decides who pays {swing}.', 'आपके जवाब से तय होगा कि {swing} कौन देगा।'],
  'do.askLimit': ['Without your room limit I cannot check the room and percentage cuts.', 'कमरे की सीमा के बिना कमरे और प्रतिशत वाली कटौती नहीं जाँच सकता।'],
  'saw.ask': ['You said: {answer}', 'आपने कहा: {answer}'],
  'do.audit': ['Before I write to anyone, I check my own sums.', 'किसी को लिखने से पहले मैं अपना हिसाब जाँचता हूँ।'],
  'saw.auditOk': ['{n} of {n} checks passed.', '{n} में से {n} जाँच सही।'],
  'saw.auditBad': ["The letter's own total does not add up. I will say so in the complaint.", 'चिट्ठी का अपना जोड़ ग़लत है। शिकायत में यह लिखूँगा।'],
  'do.office': ['If the insurer refuses, you need the right ombudsman for {city}.', 'अगर कंपनी मना करे तो {city} के लिए सही लोकपाल चाहिए।'],
  'saw.office': ['{office} office, for {place}.', '{office} कार्यालय, {place} के लिए।'],
  'saw.officeNo': ['No office matches that place. The full list is at cioins.co.in.', 'इस जगह का कार्यालय नहीं मिला। पूरी सूची cioins.co.in पर है।'],
  'do.dates': ['I calculate illustrative review checkpoints, not filing deadlines.', 'मैं उदाहरणात्मक समीक्षा बिंदु निकालता हूँ, आवेदन की अंतिम तारीखें नहीं।'],
  'saw.dates': ['Illustrative checkpoints: IRDAI {portal}; Ombudsman {omb}; verify eligibility.', 'उदाहरणात्मक बिंदु: IRDAI {portal}; लोकपाल {omb}; पात्रता जाँचें।'],
  'do.write.both': ['Both sample buckets merit review, so I prepare training drafts.', 'दोनों नमूना श्रेणियों की समीक्षा चाहिए, इसलिए प्रशिक्षण मसौदे बनाता हूँ।'],
  'do.write.insurer': ['The insurer sample bucket merits review, so I prepare a training draft.', 'बीमा कंपनी की नमूना श्रेणी की समीक्षा के लिए प्रशिक्षण मसौदा बनाता हूँ।'],
  'do.write.hospital': ['The hospital sample bucket merits review, so I prepare a training draft.', 'अस्पताल की नमूना श्रेणी की समीक्षा के लिए प्रशिक्षण मसौदा बनाता हूँ।'],
  'saw.write1': ['1 training draft ready for review, not for sending.', '1 प्रशिक्षण मसौदा समीक्षा के लिए, भेजने के लिए नहीं।'],
  'saw.write2': ['2 training drafts ready for review, not for sending.', '2 प्रशिक्षण मसौदे समीक्षा के लिए, भेजने के लिए नहीं।'],
  'do.proof': ['A wrong amount would sink the complaint. I trace every figure back to your papers.', 'एक ग़लत रकम शिकायत डुबो देगी। हर आँकड़े को आपके काग़ज़ों से मिलाता हूँ।'],
  'saw.proofOk': ['{n} amounts, all traced.', '{n} रकमें, सब मिल गईं।'],
  'saw.proofBad': ['{bad} could not be traced. Do not send this letter.', '{bad} का स्रोत नहीं मिला। यह चिट्ठी मत भेजिए।'],
  'do.end': ['Everything is checked, so my part is finished.', 'सब कुछ जाँच लिया, मेरा काम पूरा हुआ।'],
  'saw.end': ['Read the training drafts; no real claim or refund decision was made.', 'प्रशिक्षण मसौदे पढ़ें; वास्तविक दावा या वापसी का निर्णय नहीं हुआ।'],
  'do.stop': ['The insurer has nothing to answer for, so there is no complaint to write to it.', 'कंपनी की कोई ग़लती नहीं निकली, इसलिए उसे शिकायत लिखने की ज़रूरत नहीं।'],
  'saw.stop': ['No complaint to the insurer. That saves you weeks.', 'कंपनी को शिकायत नहीं। आपके कई हफ़्ते बचे।'],
};

export function say(msg: Msg, lang: Lang): string {
  const p = T[msg.k];
  if (!p) throw new Error(`No text for ${msg.k}`);
  return (lang === 'hi' ? p[1] : p[0]).replace(/\{(\w+)\}/g, (_, n: string) => {
    const v = msg.v?.[n];
    if (v === undefined) throw new Error(`${msg.k} is missing ${n}`);
    return /^\d{4}-\d{2}-\d{2}$/.test(v) ? showDate(v, lang) : v;
  });
}
export const TEXT_KEYS = Object.keys(T);
export const textPair = (k: string): Pair => T[k];

export const OWNER_NAME: Record<Owner, Pair> = {
  insurer: ['The insurer should pay', 'बीमा कंपनी को देना चाहिए'],
  hospital: ['The hospital should take back', 'अस्पताल को हटाना चाहिए'],
  you: ['Rightly yours', 'आपका अपना हिस्सा'],
};
export const CATEGORY_NAME: Record<Category, Pair> = {
  room: ['Room rent', 'कमरे का किराया'], icu: ['ICU', 'ICU'], associate: ['Room-linked fee', 'कमरे से जुड़ी फ़ीस'],
  pharmacy: ['Medicines', 'दवाइयाँ'], consumable: ['Surgical supplies', 'सर्जरी का सामान'], implant: ['Implant or device', 'इम्प्लांट या उपकरण'],
  diagnostics: ['Tests', 'जाँच'], listed: ['Listed item', 'सूची का सामान'], copay: ['Co-payment', 'को-पेमेंट'],
  comfort: ['Personal item', 'निजी सामान'], unknown: ['Not recognised', 'पहचाना नहीं'],
};

export const RULE_HI: Record<RuleId, string> = {
  'pd-excluded': 'कमरे के किराए के अनुपात में सिर्फ़ "एसोसिएटेड मेडिकल एक्सपेंसेज़" घट सकते हैं। दवाइयाँ, इम्प्लांट, उपकरण और जाँचें इसमें नहीं आतीं।',
  'pd-icu': 'ICU के खर्च में अनुपात वाली कटौती की इजाज़त नहीं है, क्योंकि ICU की अलग-अलग श्रेणियाँ नहीं होतीं।',
  'pd-flat': 'जिस अस्पताल में हर कमरे की फ़ीस एक जैसी है, वहाँ अनुपात वाली कटौती नहीं लगती।',
  'pd-allowed': 'जहाँ महँगे कमरे में फ़ीस ज़्यादा है, वहाँ सर्जन, थिएटर और विज़िट जैसी फ़ीस उसी अनुपात में घट सकती है।',
  'pd-prove': 'यह कटौती तभी जायज़ है जब अस्पताल कमरे के हिसाब से फ़ीस लेता हो। कटौती कंपनी ने की है, इसलिए सबूत भी वही दे।',
  'room-limit': 'पॉलिसी रोज़ एक सीमा तक ही कमरे का किराया देती है। उससे ऊपर का हिस्सा आपका है।',
  'list-1': 'IRDAI की सूची I में 68 चीज़ें हैं जिनका पैसा देना पॉलिसी के लिए ज़रूरी नहीं।',
  'list-1-cover': 'सूची I की चीज़ें तब देय हो जाती हैं जब पॉलिसी में उनका कवर लिया गया हो।',
  'list-2': 'सूची II की चीज़ें कमरे के किराए में शामिल हैं। अस्पताल इन्हें मरीज़ से अलग नहीं ले सकता।',
  'list-3': 'सूची III की चीज़ें ऑपरेशन के खर्च में शामिल हैं। अस्पताल इन्हें मरीज़ से अलग नहीं ले सकता।',
  'list-4': 'सूची IV की चीज़ें इलाज के खर्च में शामिल हैं। अस्पताल इन्हें मरीज़ से अलग नहीं ले सकता।',
  'cite-clause': 'क्लेम का कोई हिस्सा रोकने पर कंपनी को पॉलिसी की वह शर्त बतानी होती है जिसके आधार पर पैसा रोका।',
  copay: 'को-पेमेंट देय रकम का वह प्रतिशत है जो आप देते हैं। यह पूरे बिल पर नहीं लगता।',
  'left-out': 'क्लेम का जो हिस्सा नहीं दिया, कंपनी को उसका हिसाब देना होता है।',
  late: 'क्लेम जमा होने के 15 दिन में निपटना चाहिए। उसके बाद बैंक दर से 2 प्रतिशत ज़्यादा ब्याज बनता है, बिना माँगे।',
  grievance: 'पहले कंपनी के शिकायत अधिकारी को लिखिए। दो हफ़्ते में हल न हो तो IRDAI के बीमा भरोसा पोर्टल पर जाइए या 155255 पर फ़ोन कीजिए।',
  ombudsman: 'कंपनी मना करे या एक महीने तक जवाब न दे, तो एक साल के भीतर बीमा लोकपाल के पास जा सकते हैं। कोई फ़ीस नहीं, सीमा ₹50 लाख।',
};
