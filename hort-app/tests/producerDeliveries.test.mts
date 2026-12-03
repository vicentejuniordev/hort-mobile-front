import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  receiptValue,
  shiftDeliveryDate,
} from '../src/features/producer/deliveries.ts';

test('recebimento conserva centavos e normaliza a entrada brasileira sem arredondar', () => {
  assert.equal(receiptValue(' 006,25 '), '6.25');
  assert.equal(receiptValue('0,01'), '0.01');
  assert.equal(receiptValue('10'), '10.00');
  assert.equal(receiptValue('10.1'), '10.10');
  assert.equal(receiptValue('9999999999,99'), '9999999999.99');
});
test('valores inválidos ou ambíguos nunca produzem um recebimento', () => {
  for (const value of [
    '',
    '0',
    '0,00',
    '-1',
    '0.001',
    '10,123',
    'NaN',
    'Infinity',
    '1e3',
    '0x10',
    '1.000,00',
    '10000000000',
    '1,2,3',
  ]) {
    assert.equal(receiptValue(value), null, value);
  }
});
test('navegação por data respeita virada de mês, ano e ano bissexto', () => {
  assert.equal(shiftDeliveryDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDeliveryDate('2027-01-01', -1), '2026-12-31');
  assert.equal(shiftDeliveryDate('2028-02-28', 1), '2028-02-29');
  assert.equal(shiftDeliveryDate('2026-03-01', -1), '2026-02-28');
});
