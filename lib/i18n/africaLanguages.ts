/** JOBLY's 54-country scope. Product discovery suggestions, not legal official-language status or a complete census.
 * Reference: Unicode CLDR territory-language information; AU language policy.
 * Native and regional language catalog is extensible; provider quality remains unverified.
 */
export const AFRICA_LANGUAGES={
  "fr": "Français",
  "en": "English",
  "ar": "العربية",
  "pt": "Português",
  "es": "Español",
  "sw": "Kiswahili",
  "kab": "Taqbaylit",
  "umb": "Umbundu",
  "kmb": "Kimbundu",
  "fon": "Fon",
  "yo": "Yorùbá",
  "tn": "Setswana",
  "mos": "Mooré",
  "dyu": "Jula",
  "ff": "Fulfulde",
  "rn": "Kirundi",
  "kea": "Kriolu",
  "bas": "Basaa",
  "dua": "Duala",
  "ewo": "Ewondo",
  "sg": "Sängö",
  "shu": "Arabe tchadien",
  "swb": "Shikomori",
  "ln": "Lingála",
  "kg": "Kikongo",
  "lua": "Tshiluba",
  "so": "Soomaali",
  "aa": "Qafar af",
  "arz": "Arabe égyptien",
  "fan": "Fang",
  "ti": "ትግርኛ",
  "tig": "Tigre",
  "ss": "SiSwati",
  "am": "አማርኛ",
  "om": "Afaan Oromoo",
  "wo": "Wolof",
  "mnk": "Mandinka",
  "ak": "Akan",
  "ee": "Eʋegbe",
  "dag": "Dagbanli",
  "man": "Maninka",
  "sus": "Sosoxui",
  "pov": "Kriol (Guinée-Bissau)",
  "bci": "Baoulé",
  "ki": "Gĩkũyũ",
  "luo": "Dholuo",
  "st": "Sesotho",
  "kpe": "Kpelle",
  "vai": "Vai",
  "mg": "Malagasy",
  "ny": "Chichewa",
  "bm": "Bamanankan",
  "son": "Songhay (groupe)",
  "taq": "Tamasheq",
  "snk": "Soninké",
  "mfe": "Kreol Morisien",
  "zgh": "Tamaziɣt",
  "vmw": "Emakhuwa",
  "ts": "itsonga",
  "af": "Afrikaans",
  "naq": "Khoekhoegowab",
  "hz": "Otjiherero",
  "ha": "Hausa",
  "dje": "Zarma",
  "ig": "Igbo",
  "pcm": "Naijá / Nigerian Pidgin",
  "rw": "Ikinyarwanda",
  "cri": "Forro",
  "crs": "Kreol Seselwa",
  "kri": "Krio",
  "men": "Mende",
  "tem": "Temne",
  "zu": "isiZulu",
  "xh": "isiXhosa",
  "nso": "Sepedi",
  "ve": "Tshivenḓa",
  "nr": "isiNdebele",
  "din": "Dinka (groupe)",
  "nus": "Nuer",
  "kbp": "Kabiyè",
  "lg": "Luganda",
  "bem": "Bemba",
  "toi": "Tonga (Zambie)",
  "loz": "Silozi",
  "sn": "ChiShona",
  "nd": "isiNdebele (Zimbabwe)"
} as const;
export type AfricanLanguage=keyof typeof AFRICA_LANGUAGES;
export const AFRICA_COUNTRY_LANGUAGES={
  "DZ": [
    "ar",
    "kab",
    "fr"
  ],
  "AO": [
    "pt",
    "umb",
    "kmb"
  ],
  "BJ": [
    "fr",
    "fon",
    "yo"
  ],
  "BW": [
    "en",
    "tn"
  ],
  "BF": [
    "mos",
    "dyu",
    "fr",
    "ff"
  ],
  "BI": [
    "rn",
    "fr",
    "en",
    "sw"
  ],
  "CV": [
    "pt",
    "kea"
  ],
  "CM": [
    "fr",
    "en",
    "ff",
    "bas",
    "dua",
    "ewo"
  ],
  "CF": [
    "sg",
    "fr"
  ],
  "TD": [
    "ar",
    "fr",
    "shu"
  ],
  "KM": [
    "swb",
    "ar",
    "fr"
  ],
  "CG": [
    "fr",
    "ln",
    "kg"
  ],
  "CD": [
    "fr",
    "ln",
    "sw",
    "lua",
    "kg"
  ],
  "DJ": [
    "ar",
    "fr",
    "so",
    "aa"
  ],
  "EG": [
    "ar",
    "arz"
  ],
  "GQ": [
    "es",
    "fr",
    "pt",
    "fan"
  ],
  "ER": [
    "ti",
    "ar",
    "en",
    "tig"
  ],
  "SZ": [
    "ss",
    "en"
  ],
  "ET": [
    "am",
    "om",
    "ti",
    "so",
    "aa"
  ],
  "GA": [
    "fr",
    "fan"
  ],
  "GM": [
    "en",
    "wo",
    "mnk",
    "ff"
  ],
  "GH": [
    "en",
    "ak",
    "ee",
    "dag"
  ],
  "GN": [
    "fr",
    "ff",
    "man",
    "sus"
  ],
  "GW": [
    "pt",
    "pov",
    "ff"
  ],
  "CI": [
    "fr",
    "dyu",
    "bci"
  ],
  "KE": [
    "sw",
    "en",
    "ki",
    "luo"
  ],
  "LS": [
    "st",
    "en"
  ],
  "LR": [
    "en",
    "kpe",
    "vai"
  ],
  "LY": [
    "ar"
  ],
  "MG": [
    "mg",
    "fr"
  ],
  "MW": [
    "ny",
    "en"
  ],
  "ML": [
    "bm",
    "ff",
    "son",
    "taq",
    "fr"
  ],
  "MR": [
    "ar",
    "ff",
    "wo",
    "snk"
  ],
  "MU": [
    "mfe",
    "en",
    "fr"
  ],
  "MA": [
    "ar",
    "zgh",
    "fr"
  ],
  "MZ": [
    "pt",
    "vmw",
    "ts"
  ],
  "NA": [
    "en",
    "af",
    "naq",
    "hz"
  ],
  "NE": [
    "ha",
    "dje",
    "fr"
  ],
  "NG": [
    "en",
    "ha",
    "yo",
    "ig",
    "pcm",
    "ff"
  ],
  "RW": [
    "rw",
    "en",
    "fr",
    "sw"
  ],
  "ST": [
    "pt",
    "cri"
  ],
  "SN": [
    "fr",
    "wo",
    "ff",
    "snk"
  ],
  "SC": [
    "crs",
    "en",
    "fr"
  ],
  "SL": [
    "en",
    "kri",
    "men",
    "tem"
  ],
  "SO": [
    "so",
    "ar"
  ],
  "ZA": [
    "zu",
    "xh",
    "af",
    "en",
    "nso",
    "tn",
    "st",
    "ts",
    "ss",
    "ve",
    "nr"
  ],
  "SS": [
    "en",
    "din",
    "nus"
  ],
  "SD": [
    "ar",
    "en"
  ],
  "TZ": [
    "sw",
    "en"
  ],
  "TG": [
    "fr",
    "ee",
    "kbp"
  ],
  "TN": [
    "ar",
    "fr"
  ],
  "UG": [
    "en",
    "sw",
    "lg"
  ],
  "ZM": [
    "en",
    "bem",
    "ny",
    "toi",
    "loz"
  ],
  "ZW": [
    "en",
    "sn",
    "nd",
    "ny"
  ]
} as const satisfies Record<string,readonly AfricanLanguage[]>;
export type AfricanCountry=keyof typeof AFRICA_COUNTRY_LANGUAGES;
export const CORE_LANGUAGES=["fr","en","ar","pt","es","sw"] as const;
export type CoreLanguage=typeof CORE_LANGUAGES[number];
export function isAfricanLanguage(value:unknown):value is AfricanLanguage{return typeof value==="string"&&Object.prototype.hasOwnProperty.call(AFRICA_LANGUAGES,value);}
export function isCoreLanguage(value:unknown):value is CoreLanguage{return typeof value==="string"&&(CORE_LANGUAGES as readonly string[]).includes(value);}
export function countryLanguages(country:unknown):readonly AfricanLanguage[]{return typeof country==="string"&&Object.prototype.hasOwnProperty.call(AFRICA_COUNTRY_LANGUAGES,country)?AFRICA_COUNTRY_LANGUAGES[country as AfricanCountry]:[];}
export function languageDirection(lang:AfricanLanguage){return ["ar","arz","shu"].includes(lang)?"rtl":"ltr";}
export function voiceSupport(lang:AfricanLanguage){return lang==="fr"||lang==="en"?"TIMED_PROFILE_IMPLEMENTED":"TEXT_ONLY_UNQUALIFIED_VOICE";}
