import { norm, similar } from './classify';

export interface Office { city: string; email: string; phone: string; covers: string }

/** Insurance Ombudsman offices, from the list insurers publish (August 2026 edition). */
export const OFFICES: Office[] = [
  { city: 'Ahmedabad', email: 'oio.ahmedabad@cioins.co.in', phone: '079 25501201', covers: 'Gujarat, Dadra and Nagar Haveli, Daman and Diu' },
  { city: 'Bengaluru', email: 'oio.bengaluru@cioins.co.in', phone: '080 26652048', covers: 'Karnataka' },
  { city: 'Bhopal', email: 'oio.bhopal@cioins.co.in', phone: '0755 2769201', covers: 'Madhya Pradesh, Chhattisgarh' },
  { city: 'Bhubaneswar', email: 'oio.bhubaneswar@cioins.co.in', phone: '0674 2596461', covers: 'Odisha' },
  { city: 'Chandigarh', email: 'oio.chandigarh@cioins.co.in', phone: '0172 2706468', covers: 'Punjab, most of Haryana, Himachal Pradesh, Jammu and Kashmir, Ladakh, Chandigarh' },
  { city: 'Chennai', email: 'oio.chennai@cioins.co.in', phone: '044 24333668', covers: 'Tamil Nadu, Puducherry, Karaikal' },
  { city: 'Delhi', email: 'oio.delhi@cioins.co.in', phone: '011 46013992', covers: 'Delhi, Gurugram, Faridabad, Sonepat, Bahadurgarh' },
  { city: 'Guwahati', email: 'oio.guwahati@cioins.co.in', phone: '0361 2632204', covers: 'Assam, Meghalaya, Manipur, Mizoram, Arunachal Pradesh, Nagaland, Tripura' },
  { city: 'Hyderabad', email: 'oio.hyderabad@cioins.co.in', phone: '040 23312122', covers: 'Telangana, Andhra Pradesh, Yanam' },
  { city: 'Jaipur', email: 'oio.jaipur@cioins.co.in', phone: '0141 2740363', covers: 'Rajasthan' },
  { city: 'Kochi', email: 'oio.ernakulam@cioins.co.in', phone: '0484 2358759', covers: 'Kerala, Lakshadweep, Mahe' },
  { city: 'Kolkata', email: 'oio.kolkata@cioins.co.in', phone: '033 22124339', covers: 'West Bengal, Sikkim, Andaman and Nicobar Islands' },
  { city: 'Lucknow', email: 'oio.lucknow@cioins.co.in', phone: '0522 4002082', covers: 'Central and eastern Uttar Pradesh' },
  { city: 'Mumbai', email: 'oio.mumbai@cioins.co.in', phone: '022 69038800', covers: 'Mumbai, except the wards that Thane covers' },
  { city: 'Noida', email: 'oio.noida@cioins.co.in', phone: '0120 2514252', covers: 'Western Uttar Pradesh, Uttarakhand' },
  { city: 'Patna', email: 'oio.patna@cioins.co.in', phone: '0612 2547068', covers: 'Bihar, Jharkhand' },
  { city: 'Pune', email: 'oio.pune@cioins.co.in', phone: '020 24471175', covers: 'Goa and most of Maharashtra' },
  { city: 'Thane', email: 'oio.thane@cioins.co.in', phone: '022 20812868', covers: 'Thane, Navi Mumbai, Raigad, Palghar and some Mumbai wards' },
];

/** Places by office: official districts, states and the larger cities in them. */
const PLACES: Record<string, string> = {
  Ahmedabad: 'gujarat|ahmedabad|surat|vadodara|rajkot|gandhinagar|bhavnagar|jamnagar|daman|diu|dadra|nagar haveli|silvassa',
  Bengaluru: 'karnataka|bengaluru|bangalore|mysuru|mysore|mangaluru|mangalore|hubballi|hubli|belagavi|belgaum',
  Bhopal: 'madhya pradesh|bhopal|indore|gwalior|jabalpur|ujjain|chhattisgarh|raipur|bhilai|bilaspur',
  Bhubaneswar: 'odisha|orissa|bhubaneswar|cuttack|rourkela|puri',
  Chandigarh: 'chandigarh|punjab|ludhiana|amritsar|jalandhar|patiala|mohali|haryana|ambala|panipat|karnal|hisar|rohtak|panchkula|himachal pradesh|shimla|jammu|kashmir|srinagar|ladakh|leh',
  Chennai: 'tamil nadu|chennai|coimbatore|madurai|salem|tiruchirappalli|trichy|vellore|puducherry|pondicherry|karaikal',
  Delhi: 'delhi|new delhi|gurugram|gurgaon|faridabad|sonepat|sonipat|bahadurgarh',
  Guwahati: 'assam|guwahati|meghalaya|shillong|manipur|imphal|mizoram|aizawl|arunachal pradesh|itanagar|nagaland|kohima|dimapur|tripura|agartala',
  Hyderabad: 'telangana|hyderabad|secunderabad|warangal|andhra pradesh|visakhapatnam|vizag|vijayawada|guntur|tirupati|nellore|yanam',
  Jaipur: 'rajasthan|jaipur|jodhpur|udaipur|kota|ajmer|bikaner|alwar',
  Kochi: 'kerala|kochi|ernakulam|thiruvananthapuram|trivandrum|kozhikode|calicut|thrissur|lakshadweep|mahe',
  Kolkata: 'west bengal|kolkata|howrah|durgapur|siliguri|asansol|sikkim|gangtok|andaman|nicobar|port blair',
  Lucknow: 'lucknow|kanpur|varanasi|gorakhpur|prayagraj|allahabad|ayodhya|faizabad|jhansi',
  Mumbai: 'mumbai|bombay|andheri|bandra|dadar|borivali',
  Noida: 'uttarakhand|dehradun|haridwar|roorkee|haldwani|noida|greater noida|agra|aligarh|bagpat|baghpat|bareilly|bijnor|budaun|bulandshahr|bulandshehar|etah|kannauj|mainpuri|mathura|meerut|moradabad|muzaffarnagar|auraiya|oraiyya|pilibhit|etawah|farrukhabad|firozabad|firozbad|gautam buddh nagar|gautam buddha nagar|ghaziabad|indirapuram|vaishali|hardoi|shahjahanpur|hapur|shamli|rampur|kashganj|kanshiramnagar|sambhal|amroha|hathras|saharanpur',
  Patna: 'bihar|patna|gaya|bhagalpur|muzaffarpur|jharkhand|ranchi|jamshedpur|dhanbad|bokaro',
  Pune: 'pune|goa|panaji|margao|nagpur|nashik|aurangabad|chhatrapati sambhajinagar|kolhapur|solapur|maharashtra',
  Thane: 'thane|navi mumbai|raigad|palghar|kalyan|dombivli|vasai|virar|panvel',
};

/** Finds the office for any text that names a place. The longest name wins, so Navi Mumbai is not Mumbai. */
export function findOffice(text: string): { office: Office; place: string } | null {
  const t = ` ${norm(text)} `;
  let best: { city: string; place: string } | null = null;
  for (const [city, names] of Object.entries(PLACES))
    for (const place of names.split('|')) if (t.includes(` ${place} `) && place.length > (best?.place.length ?? 0)) best = { city, place };
  if (!best) for (const w of t.trim().split(' ')) if (w.length > 5)
    for (const [city, names] of Object.entries(PLACES)) for (const place of names.split('|')) if (!best && similar(w, place) >= 0.8) best = { city, place };
  return best && { office: OFFICES.find((o) => o.city === best!.city)!, place: best.place.replace(/\b[a-z]/g, (c) => c.toUpperCase()) };
}
