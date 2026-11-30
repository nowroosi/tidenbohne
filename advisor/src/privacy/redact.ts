/**
 * Removes personal data customers sometimes type into a chat before the text
 * leaves our server for the LLM. Deliberately narrow: prices, weights and
 * grind sizes ("unter 15 €", "1000 g", "Stufe 12") must survive unchanged,
 * because the advisor reads them as filters.
 */
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu;
/** Country code, check digits, then up to 30 characters in optional blocks of four. */
const IBAN = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g;
/**
 * International (+49 …, 0049 …) or national (0 …) numbers with at least eight
 * digits in total; separators may be spaces, slashes, dashes, dots or brackets.
 */
const PHONE = /(?<![\p{L}\p{N}])(?:\+|00|0)\d(?:[\s/().-]{0,2}\d){6,}(?![\p{L}\p{N}])/gu;

export const REDACTED = {
  email: "[E-Mail entfernt]",
  iban: "[IBAN entfernt]",
  phone: "[Telefonnummer entfernt]",
} as const;

export function redactPersonalData(text: string): string {
  return text
    .replace(EMAIL, REDACTED.email)
    .replace(IBAN, (match) => (/\d{6}/.test(match.replace(/\s/g, "")) ? REDACTED.iban : match))
    .replace(PHONE, REDACTED.phone);
}
