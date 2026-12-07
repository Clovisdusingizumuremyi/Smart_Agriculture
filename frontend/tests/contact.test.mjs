// Unit tests for the WhatsApp / e-mail link builders:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { whatsappLink, mailtoLink, waNumber } from '../src/utils/contact.js';

test('WhatsApp link uses wa.me with the international number and no plus sign or spaces', () => {
  const link = whatsappLink('+250 788 123 456', 'Irish Potatoes (Kinigi)', '200 kg');
  assert.ok(link.startsWith('https://wa.me/250788123456?text='));
  assert.equal(waNumber('+250 788-123-456'), '250788123456');
});

test('WhatsApp message contains the product name and quantity', () => {
  const link = whatsappLink('250788123456', 'Irish Potatoes (Kinigi)', '200 kg');
  const text = decodeURIComponent(new URL(link).searchParams.get('text'));
  assert.equal(text, 'Hello, I found your Irish Potatoes (Kinigi) on Smart Agriculture. I am interested in purchasing 200 kg. Is this product still available?');
});

test('e-mail link targets the farmer with the inquiry subject and body', () => {
  const link = mailtoLink('greenvalley.farm@example.com', 'Fresh Tomatoes');
  assert.ok(link.startsWith('mailto:greenvalley.farm@example.com?'));
  const params = new URLSearchParams(link.split('?')[1]);
  assert.equal(params.get('subject'), 'Inquiry About Fresh Tomatoes');
  assert.match(params.get('body'), /I found your product on the Smart Agriculture marketplace/);
  assert.match(params.get('body'), /availability and provide more information about purchasing and delivery/);
});
