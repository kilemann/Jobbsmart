/** Lenker for å ringe, sende SMS/e-post og åpne kart fra telefonen. */

export function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

export function telLink(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

export function smsLink(phone: string): string {
  return `sms:${phone.replace(/[^\d+]/g, '')}`
}

export function mailLink(email: string): string {
  return `mailto:${email}`
}

export function formatAddress(a: { street?: string; postalCode?: string; city?: string }): string {
  const place = [a.postalCode, a.city].filter(Boolean).join(' ')
  return [a.street, place].filter(Boolean).join(', ')
}

/** Apple Kart på iPhone, ellers Google Maps (åpnes i Maps-appen på Android). */
export function mapLink(address: string): string {
  const q = encodeURIComponent(address)
  return isIos() ? `https://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`
}
