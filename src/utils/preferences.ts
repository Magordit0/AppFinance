import { useColorScheme } from "react-native";
import {
    CurrencyInfo,
    LanguageCode,
    LanguagePreference,
    ThemePreference,
} from "../types/finance";
import { useFinanceStore } from "../store/useFinanceStore";
import es from "../locales/es.json";
import en from "../locales/en.json";
import pt from "../locales/pt.json";

export type TranslationKey = keyof typeof es;

// Catálogo completo de divisas ISO 4217
export const ALL_CURRENCIES: CurrencyInfo[] = [
    { code: "COP", name: "Peso colombiano", symbol: "$" },
    { code: "USD", name: "Dólar estadounidense", symbol: "$" },
    { code: "EUR", name: "Euro", symbol: "€" },
    { code: "MXN", name: "Peso mexicano", symbol: "$" },
    { code: "ARS", name: "Peso argentino", symbol: "$" },
    { code: "CLP", name: "Peso chileno", symbol: "$" },
    { code: "PEN", name: "Sol peruano", symbol: "S/" },
    { code: "BRL", name: "Real brasileño", symbol: "R$" },
    { code: "UYU", name: "Peso uruguayo", symbol: "$U" },
    { code: "PYG", name: "Guaraní paraguayo", symbol: "₲" },
    { code: "BOB", name: "Boliviano", symbol: "Bs." },
    { code: "VES", name: "Bolívar venezolano", symbol: "Bs." },
    { code: "CRC", name: "Colón costarricense", symbol: "₡" },
    { code: "GTQ", name: "Quetzal guatemalteco", symbol: "Q" },
    { code: "HNL", name: "Lempira hondureño", symbol: "L" },
    { code: "NIO", name: "Córdoba nicaragüense", symbol: "C$" },
    { code: "PAB", name: "Balboa panameño", symbol: "B/." },
    { code: "DOP", name: "Peso dominicano", symbol: "RD$" },
    { code: "CUP", name: "Peso cubano", symbol: "$" },
    { code: "GBP", name: "Libra esterlina", symbol: "£" },
    { code: "CAD", name: "Dólar canadiense", symbol: "CA$" },
    { code: "CHF", name: "Franco suizo", symbol: "CHF" },
    { code: "JPY", name: "Yen japonés", symbol: "¥" },
    { code: "CNY", name: "Yuan chino", symbol: "¥" },
    { code: "KRW", name: "Won surcoreano", symbol: "₩" },
    { code: "INR", name: "Rupia india", symbol: "₹" },
    { code: "AUD", name: "Dólar australiano", symbol: "A$" },
    { code: "NZD", name: "Dólar neozelandés", symbol: "NZ$" },
    { code: "SEK", name: "Corona sueca", symbol: "kr" },
    { code: "NOK", name: "Corona noruega", symbol: "kr" },
    { code: "DKK", name: "Corona danesa", symbol: "kr" },
    { code: "PLN", name: "Zloty polaco", symbol: "zł" },
    { code: "CZK", name: "Corona checa", symbol: "Kč" },
    { code: "HUF", name: "Forinto húngaro", symbol: "Ft" },
    { code: "RON", name: "Leu rumano", symbol: "lei" },
    { code: "TRY", name: "Lira turca", symbol: "₺" },
    { code: "RUB", name: "Rublo ruso", symbol: "₽" },
    { code: "UAH", name: "Grivna ucraniana", symbol: "₴" },
    { code: "ILS", name: "Nuevo séquel israelí", symbol: "₪" },
    { code: "AED", name: "Dírham de EAU", symbol: "د.إ" },
    { code: "SAR", name: "Riyal saudí", symbol: "﷼" },
    { code: "QAR", name: "Riyal catarí", symbol: "ر.ق" },
    { code: "KWD", name: "Dinar kuwaití", symbol: "د.ك" },
    { code: "EGP", name: "Libra egipcia", symbol: "E£" },
    { code: "MAD", name: "Dírham marroquí", symbol: "MAD" },
    { code: "ZAR", name: "Rand sudafricano", symbol: "R" },
    { code: "NGN", name: "Naira nigeriana", symbol: "₦" },
    { code: "KES", name: "Chelín keniano", symbol: "KSh" },
    { code: "SGD", name: "Dólar singapurense", symbol: "S$" },
    { code: "HKD", name: "Dólar de Hong Kong", symbol: "HK$" },
    { code: "TWD", name: "Nuevo dólar taiwanés", symbol: "NT$" },
    { code: "THB", name: "Baht tailandés", symbol: "฿" },
    { code: "MYR", name: "Ringgit malayo", symbol: "RM" },
    { code: "IDR", name: "Rupia indonesia", symbol: "Rp" },
    { code: "PHP", name: "Peso filipino", symbol: "₱" },
    { code: "VND", name: "Dong vietnamita", symbol: "₫" },
    { code: "PKR", name: "Rupia pakistaní", symbol: "₨" },
    { code: "BDT", name: "Taka bangladesí", symbol: "৳" },
    { code: "LKR", name: "Rupia de Sri Lanka", symbol: "Rs" },
    { code: "ISK", name: "Corona islandesa", symbol: "kr" },
    { code: "BGN", name: "Lev búlgaro", symbol: "лв" },
    { code: "RSD", name: "Dinar serbio", symbol: "din." },
    { code: "GEL", name: "Lari georgiano", symbol: "₾" },
    { code: "KZT", name: "Tenge kazajo", symbol: "₸" },
    { code: "JMD", name: "Dólar jamaiquino", symbol: "J$" },
    { code: "TTD", name: "Dólar de Trinidad y Tobago", symbol: "TT$" },
    { code: "BBD", name: "Dólar barbadense", symbol: "Bds$" },
    { code: "BSD", name: "Dólar bahameño", symbol: "B$" },
    { code: "BZD", name: "Dólar beliceño", symbol: "BZ$" },
    { code: "GYD", name: "Dólar guyanés", symbol: "G$" },
    { code: "SRD", name: "Dólar surinamés", symbol: "$" },
    { code: "HTG", name: "Gourde haitiano", symbol: "G" },
    { code: "XCD", name: "Dólar del Caribe Oriental", symbol: "EC$" },
    { code: "ANG", name: "Florín antillano", symbol: "ƒ" },
    { code: "AWG", name: "Florín arubeño", symbol: "ƒ" },
    { code: "BMD", name: "Dólar bermudeño", symbol: "$" },
    { code: "KYD", name: "Dólar de Islas Caimán", symbol: "$" },
    { code: "ALL", name: "Lek albanés", symbol: "L" },
    { code: "AMD", name: "Dram armenio", symbol: "֏" },
    { code: "AZN", name: "Manat azerbaiyano", symbol: "₼" },
    { code: "BAM", name: "Marco bosnio", symbol: "KM" },
    { code: "BYN", name: "Rublo bielorruso", symbol: "Br" },
    { code: "MDL", name: "Leu moldavo", symbol: "L" },
    { code: "MKD", name: "Denar macedonio", symbol: "ден" },
    { code: "BHD", name: "Dinar bareiní", symbol: ".د.ب" },
    { code: "IQD", name: "Dinar iraquí", symbol: "ع.د" },
    { code: "IRR", name: "Rial iraní", symbol: "﷼" },
    { code: "JOD", name: "Dinar jordano", symbol: "د.ا" },
    { code: "LBP", name: "Libra libanesa", symbol: "ل.ل" },
    { code: "OMR", name: "Rial omaní", symbol: "ر.ع." },
    { code: "SYP", name: "Libra siria", symbol: "£" },
    { code: "YER", name: "Rial yemení", symbol: "﷼" },
    { code: "AFN", name: "Afgani afgano", symbol: "؋" },
    { code: "UZS", name: "Som uzbeko", symbol: "so'm" },
    { code: "TJS", name: "Somoni tayiko", symbol: "SM" },
    { code: "KGS", name: "Som kirguís", symbol: "с" },
    { code: "TMT", name: "Manat turcomano", symbol: "m" },
    { code: "MNT", name: "Tugrik mongol", symbol: "₮" },
    { code: "KHR", name: "Riel camboyano", symbol: "៛" },
    { code: "LAK", name: "Kip laosiano", symbol: "₭" },
    { code: "MMK", name: "Kyat birmano", symbol: "K" },
    { code: "NPR", name: "Rupia nepalí", symbol: "₨" },
    { code: "BND", name: "Dólar de Brunéi", symbol: "B$" },
    { code: "FJD", name: "Dólar fiyiano", symbol: "FJ$" },
    { code: "PGK", name: "Kina papú", symbol: "K" },
    { code: "DZD", name: "Dinar argelino", symbol: "د.ج" },
    { code: "TND", name: "Dinar tunecino", symbol: "د.ت" },
    { code: "LYD", name: "Dinar libio", symbol: "ل.د" },
    { code: "GHS", name: "Cedi ghanés", symbol: "₵" },
    { code: "ETB", name: "Birr etíope", symbol: "Br" },
    { code: "TZS", name: "Chelín tanzano", symbol: "TSh" },
    { code: "UGX", name: "Chelín ugandés", symbol: "USh" },
    { code: "RWF", name: "Franco ruandés", symbol: "FRw" },
    { code: "XOF", name: "Franco CFA occidental", symbol: "CFA" },
    { code: "XAF", name: "Franco CFA central", symbol: "FCFA" },
    { code: "MUR", name: "Rupia mauriciana", symbol: "₨" },
    { code: "NAD", name: "Dólar namibio", symbol: "N$" },
    { code: "BWP", name: "Pula botsuano", symbol: "P" },
    { code: "ZMW", name: "Kwacha zambiano", symbol: "ZK" },
    { code: "MZN", name: "Metical mozambiqueño", symbol: "MT" },
    { code: "AOA", name: "Kwanza angoleño", symbol: "Kz" },
];

const ZERO_DECIMAL_CURRENCIES = new Set([
    "COP",
    "CLP",
    "PYG",
    "JPY",
    "KRW",
    "VND",
    "IDR",
    "HUF",
    "ISK",
    "XOF",
    "XAF",
    "RWF",
    "UGX",
]);

export const formatMoney = (value: number, currencyCode = "COP"): string => {
    const isZeroDec = ZERO_DECIMAL_CURRENCIES.has(currencyCode);
    const rounded = isZeroDec ? Math.round(value) : Math.round(value * 100) / 100;
    const minDigits = isZeroDec || Number.isInteger(rounded) ? 0 : 2;
    try {
        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency: currencyCode,
            minimumFractionDigits: minDigits,
            maximumFractionDigits: isZeroDec ? 0 : 2,
        }).format(rounded);
    } catch {
        const info = ALL_CURRENCIES.find((c) => c.code === currencyCode);
        return `${info?.symbol || "$"}${rounded.toLocaleString()}`;
    }
};

// --- Tema Claro / Oscuro ---
export interface AppColors {
    isDark: boolean;
    bg: string;
    card: string;
    cardSecondary: string;
    text: string;
    textSecondary: string;
    border: string;
    primary: string;
    primarySoft: string;
    success: string;
    danger: string;
    warning: string;
}

export const getAppColors = (
    pref: ThemePreference,
    systemScheme: "light" | "dark" | null | undefined,
): AppColors => {
    const isDark =
        pref === "dark" || (pref === "system" && systemScheme === "dark");

    return isDark
        ? {
            isDark: true,
            bg: "#000000",
            card: "#1C1C1E",
            cardSecondary: "#2C2C2E",
            text: "#FFFFFF",
            textSecondary: "#98989F",
            border: "#2C2C2E",
            primary: "#0A84FF",
            primarySoft: "#0A84FF25",
            success: "#30D158",
            danger: "#FF453A",
            warning: "#FF9F0A",
        }
        : {
            isDark: false,
            bg: "#F2F2F7",
            card: "#FFFFFF",
            cardSecondary: "#F2F2F7",
            text: "#1C1C1E",
            textSecondary: "#8E8E93",
            border: "#E5E5EA",
            primary: "#007AFF",
            primarySoft: "#E5F1FF",
            success: "#34C759",
            danger: "#FF3B30",
            warning: "#FF9500",
        };
};

export const useAppColors = (): AppColors => {
    const theme = useFinanceStore((s) => s.theme);
    const systemScheme = useColorScheme();
    return getAppColors(theme, systemScheme);
};

// --- Idiomas (3 principales: Español, Inglés y Portugués) ---
export const SUPPORTED_LANGUAGES: {
    code: LanguagePreference;
    label: string;
}[] = [
        { code: "system", label: "Automático" },
        { code: "es", label: "Español" },
        { code: "en", label: "English" },
        { code: "pt", label: "Português" },
    ];

export const resolveLanguage = (pref: LanguagePreference): LanguageCode => {
    if (pref === "es" || pref === "en" || pref === "pt") return pref;
    try {
        const locale = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase();
        const prefix = locale.slice(0, 2);
        if (prefix === "es" || prefix === "en" || prefix === "pt") {
            return prefix;
        }
    } catch {
        // Fallback
    }
    return "es";
};

const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
    es,
    en,
    pt,
};

export const useTranslation = () => {
    const languagePref = useFinanceStore((s) => s.language);
    const lang = resolveLanguage(languagePref);

    const t = (
        key: TranslationKey,
        params?: Record<string, string | number>,
    ): string => {
        let text = TRANSLATIONS[lang]?.[key] || es[key] || key;
        if (params) {
            Object.entries(params).forEach(([k, v]) => {
                text = text.replace(`{${k}}`, String(v));
            });
        }
        return text;
    };

    return { t, lang };
};