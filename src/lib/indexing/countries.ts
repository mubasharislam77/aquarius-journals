const COUNTRIES =
  "Afghanistan|Albania|Algeria|Argentina|Armenia|Australia|Austria|Azerbaijan|Bahrain|Bangladesh|Belarus|Belgium|Bhutan|Bolivia|Bosnia and Herzegovina|Botswana|Brazil|Brunei|Bulgaria|Cambodia|Cameroon|Canada|Chile|China|Colombia|Croatia|Cuba|Cyprus|Czech Republic|Denmark|Ecuador|Egypt|Estonia|Ethiopia|Finland|France|Georgia|Germany|Ghana|Greece|Hong Kong|Hungary|Iceland|India|Indonesia|Iran|Iraq|Ireland|Israel|Italy|Japan|Jordan|Kazakhstan|Kenya|Kuwait|Kyrgyzstan|Latvia|Lebanon|Libya|Lithuania|Luxembourg|Malaysia|Maldives|Malta|Mexico|Morocco|Nepal|Netherlands|New Zealand|Nigeria|North Macedonia|Norway|Oman|Pakistan|Palestine|Peru|Philippines|Poland|Portugal|Qatar|Romania|Russia|Rwanda|Saudi Arabia|Serbia|Singapore|Slovakia|Slovenia|Somalia|South Africa|South Korea|Spain|Sri Lanka|Sudan|Sweden|Switzerland|Syria|Taiwan|Tajikistan|Tanzania|Thailand|Tunisia|Turkey|Turkmenistan|Uganda|Ukraine|United Arab Emirates|United Kingdom|United States|Uruguay|Uzbekistan|Venezuela|Vietnam|Yemen|Zambia|Zimbabwe".split(
    "|",
  );

const ALIASES: Record<string, string> = {
  usa: "United States",
  "u.s.a": "United States",
  "united states of america": "United States",
  uk: "United Kingdom",
  "u.k": "United Kingdom",
  england: "United Kingdom",
  scotland: "United Kingdom",
  wales: "United Kingdom",
  "great britain": "United Kingdom",
  uae: "United Arab Emirates",
  "u.a.e": "United Arab Emirates",
  dubai: "United Arab Emirates",
  "abu dhabi": "United Arab Emirates",
  korea: "South Korea",
  "republic of korea": "South Korea",
  "russian federation": "Russia",
  "türkiye": "Turkey",
  turkiye: "Turkey",
  "viet nam": "Vietnam",
  ksa: "Saudi Arabia",
  riyadh: "Saudi Arabia",
  jeddah: "Saudi Arabia",
  "kingdom of saudi arabia": "Saudi Arabia",
  prc: "China",
  beijing: "China",
  shanghai: "China",
  "kuala lumpur": "Malaysia",
  doha: "Qatar",
  muscat: "Oman",
  tehran: "Iran",
  "new delhi": "India",
  dhaka: "Bangladesh",
  ankara: "Turkey",
  istanbul: "Turkey",
  london: "United Kingdom",
  "ajk": "Pakistan",
  "azad kashmir": "Pakistan",
  "gilgit-baltistan": "Pakistan",
};

const PK_PLACES =
  "Lahore|Karachi|Islamabad|Rawalpindi|Peshawar|Quetta|Faisalabad|Multan|Hyderabad|Sialkot|Gujranwala|Gujrat|Bahawalpur|Sargodha|Abbottabad|Mardan|Sukkur|Jamshoro|Larkana|Muzaffarabad|Mirpur|Dera Ismail Khan|Kohat|Swat|Sahiwal|Okara|Sheikhupura|Jhelum|Mansehra|Gilgit|Haripur|Taxila|Wah Cantt|Nawabshah|Khairpur|Rahim Yar Khan|Dera Ghazi Khan|Vehari|Khanewal|Kasur|Chakwal|Mianwali|Bannu|Turbat|Gwadar|Punjab, Pakistan|Sindh|Khyber Pakhtunkhwa|Balochistan".split(
    "|",
  );

const PK_INSTITUTIONS = /\b(UMT|LUMS|NUST|COMSATS|FAST|NUML|IIUI|PIEAS|GCU|UET|UAF|BZU|QAU|UoP|UoL|UCP|IBA|AKU|KEMU|UVAS|PU)\b/;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const countryRe = new RegExp(`\\b(${COUNTRIES.map(escape).join("|")})\\b`, "i");
const aliasRe = new RegExp(`(?:^|[\\s,;(])(${Object.keys(ALIASES).map(escape).join("|")})\\.?(?=$|[\\s,;)])`, "i");
const pkRe = new RegExp(`\\b(${PK_PLACES.map(escape).join("|")})\\b`, "i");

export function detectCountry(affiliation: string): string {
  const text = affiliation.trim();
  if (!text) return "";
  const tail = text.split(/[,;]/).map((s) => s.trim()).filter(Boolean).reverse();
  for (const part of tail) {
    const direct = part.match(countryRe);
    if (direct) return COUNTRIES.find((c) => c.toLowerCase() === direct[1].toLowerCase()) ?? direct[1];
    const alias = ` ${part}`.match(aliasRe);
    if (alias) return ALIASES[alias[1].toLowerCase()];
  }
  if (pkRe.test(text) || PK_INSTITUTIONS.test(text)) return "Pakistan";
  return "";
}

export function normalizeCountry(value: string) {
  const v = value.trim();
  if (!v) return "";
  return ALIASES[v.toLowerCase().replace(/\.$/, "")] ?? COUNTRIES.find((c) => c.toLowerCase() === v.toLowerCase()) ?? v;
}

export function institutionOf(affiliation: string) {
  const parts = affiliation.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  const named =
    parts.find((p) => /universit|institute of|college|academy|hospital/i.test(p)) ??
    parts.find((p) => /institut|centre|center|council|laborator|ministry|company|bank|ltd|inc\b|corporation|foundation/i.test(p));
  return (named ?? parts[0] ?? "").replace(/\s+/g, " ");
}

export const COUNTRY_LIST = COUNTRIES;
