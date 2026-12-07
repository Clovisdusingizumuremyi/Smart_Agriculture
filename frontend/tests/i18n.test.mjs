// Unit tests for the translation engine:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setCurrentLanguage, t, tText } from '../src/i18n/core.js';

test('English is the default and returns the text unchanged', () => {
  setCurrentLanguage('en');
  assert.equal(t('Explore Features'), 'Explore Features');
  assert.equal(t('Page {current} / {pages}', { current: 1, pages: 3 }), 'Page 1 / 3');
});

test('exact texts are translated to Kinyarwanda and French', () => {
  setCurrentLanguage('rw');
  assert.equal(t('Explore Features'), 'Reba Ibiranga');
  setCurrentLanguage('fr');
  assert.equal(t('Explore Features'), 'Découvrir les fonctionnalités');
});

test('server texts with values are translated through patterns', () => {
  setCurrentLanguage('fr');
  assert.equal(t('Only 40 kg available'), 'Seulement 40 kg disponibles');
  assert.equal(t('Order #12 accepted'), 'Commande n°12 acceptée');
  setCurrentLanguage('rw');
  assert.equal(t('Farm not found'), 'Isambu ntibyabonetse');
  assert.equal(t('Low stock: Urea 46%'), 'Ububiko buke: Urea 46%');
});

test('long texts are translated sentence by sentence; unknown text stays English', () => {
  setCurrentLanguage('fr');
  const advice = 'Strong wind - avoid spraying pesticides today (drift risk). No adverse weather expected in the next 48 hours.';
  assert.equal(tText(advice), "Vent fort - évitez de pulvériser des pesticides aujourd'hui (risque de dérive). Aucune météo défavorable prévue dans les 48 prochaines heures.");
  assert.equal(t('Some text nobody translated'), 'Some text nobody translated');
  setCurrentLanguage('en');
});

test('screen texts are never half-translated by a short pattern', () => {
  setCurrentLanguage('rw');
  // "All {what}" is a screen pattern: it must not swallow an unrelated sentence.
  assert.equal(t('All marketplace orders, payments and commissions'), 'Ibyatumijwe byose ku isoko, ubwishyu na komisiyo');
  assert.equal(t('Some unknown sentence about all things'), 'Some unknown sentence about all things');
  setCurrentLanguage('en');
});
