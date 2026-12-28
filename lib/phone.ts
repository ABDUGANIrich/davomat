/**
 * Standart 998XXXXXXXXX raqamini o'qishga qulay ko'rinishga o'giradi: +998 90 123 45 67
 */
export function formatPhoneUz(phone: string | null | undefined): string {
  if (!phone) return "—";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("998")) {
    return `+998 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
  }
  return phone;
}
