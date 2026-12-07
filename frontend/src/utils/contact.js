/**
 * Farmer–buyer direct contact helpers (WhatsApp click-to-chat and e-mail).
 * Kept free of React so they can be unit-tested with `npm test`.
 */

/** Digits only, international format, no "+" (the backend already returns this; we sanitise again). */
export function waNumber(number) {
  return String(number || '').replace(/[^0-9]/g, '');
}

export function whatsappMessage(productName, quantity) {
  const qty = quantity && String(quantity).trim() ? String(quantity).trim() : 'some';
  return `Hello, I found your ${productName} on Smart Agriculture. I am interested in purchasing ${qty}. Is this product still available?`;
}

/** https://wa.me/{phone_number}?text={encoded_message} */
export function whatsappLink(number, productName, quantity) {
  return `https://wa.me/${waNumber(number)}?text=${encodeURIComponent(whatsappMessage(productName, quantity))}`;
}

export const EMAIL_BODY = 'Hello,\r\n\r\nI found your product on the Smart Agriculture marketplace.\r\n\r\n'
  + 'I am interested in purchasing this product. Could you please confirm its availability and provide more '
  + 'information about purchasing and delivery?\r\n\r\nThank you.';

/** mailto:{email}?subject=Inquiry About {product}&body=... */
export function mailtoLink(email, productName) {
  return `mailto:${email}?subject=${encodeURIComponent(`Inquiry About ${productName}`)}&body=${encodeURIComponent(EMAIL_BODY)}`;
}

/** Public URL of a product photo (served without a token). */
export function productImageUrl(fileName) {
  const base = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) || '';
  return `${base}/api/products/images/${fileName}`;
}
