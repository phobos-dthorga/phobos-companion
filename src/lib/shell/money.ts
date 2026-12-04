import { LOCALE } from "../i18n/runtime";

/**
 * An amount in millionths of a US dollar, as a person reads it (0.142.0): two decimals, and up to four where less would hide it. It is
 * rounded up, so a price shown is never under the one that was worked out.
 */
export function dollars(millionths: number): string {
  const shown = Math.ceil(millionths / 100) / 10_000;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: "USD",
    currencyDisplay: "code",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(shown);
}
