import crypto from "node:crypto";

const CYRILLIC_MAP: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  ғ: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "j",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  қ: "q",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ў: "o",
  ф: "f",
  х: "x",
  ҳ: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sh",
  ъ: "",
  ы: "i",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

/**
 * To'liq ismni login uchun kichik harfli, nuqta bilan ajratilgan formatga o'giradi.
 * Masalan: "Ali Valiyev" -> "ali.valiyev"
 *          "O‘tkir G‘aniyev" -> "otkir.ganiyev"
 */
export function normalizeFullNameToUsername(fullName: string): string {
  const lowered = fullName.trim().toLowerCase();

  let transliterated = "";
  for (const ch of lowered) {
    if (ch in CYRILLIC_MAP) {
      transliterated += CYRILLIC_MAP[ch];
    } else {
      transliterated += ch;
    }
  }

  const cleaned = transliterated
    .replace(/['‘’`ʻʼ]/g, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (cleaned.length === 0) {
    return `xodim.${crypto.randomInt(100, 999)}`;
  }

  return cleaned.slice(0, 2).join(".");
}

/**
 * Oddiy va terishga qulay 6 xonali raqamli PIN yaratadi.
 */
export function generateSixDigitPin(): string {
  return String(crypto.randomInt(100000, 1000000));
}

/**
 * Xodimning ish stolidagi QR-kod uchun noyob UUID yaratadi.
 */
export function generateDeskCode(): string {
  return crypto.randomUUID();
}
