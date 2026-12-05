'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

const {
  createAccount,
  formatBalance,
  parseAmount,
} = require('./index');

test('account starts at 1000.00 and formats balances in COBOL field width', () => {
  const account = createAccount();

  assert.equal(account.getBalance(), 100_000);
  assert.equal(formatBalance(account.getBalance()), '001000.00');
});

test('credit and debit update the shared balance using exact cents', () => {
  const account = createAccount();

  assert.equal(account.credit(parseAmount('25.50')), true);
  assert.equal(account.debit(parseAmount('10.25')), true);
  assert.equal(account.getBalance(), 101_525);
});

test('debiting the full balance is allowed, but an overdraft leaves it unchanged', () => {
  const account = createAccount();

  assert.equal(account.debit(100_000), true);
  assert.equal(account.getBalance(), 0);
  assert.equal(account.debit(1), false);
  assert.equal(account.getBalance(), 0);
});

test('amount parser accepts up to two decimal places and rejects invalid amounts', () => {
  assert.equal(parseAmount('25'), 2_500);
  assert.equal(parseAmount('0.5'), 50);
  assert.equal(parseAmount('999999.99'), 99_999_999);
  assert.equal(parseAmount('-1.00'), null);
  assert.equal(parseAmount('1.234'), null);
  assert.equal(parseAmount('1000000.00'), null);
  assert.equal(parseAmount('abc'), null);
});

test('credit cannot exceed the COBOL balance field capacity', () => {
  const account = createAccount();

  assert.equal(account.credit(99_899_999), true);
  assert.equal(account.getBalance(), 99_999_999);
  assert.equal(account.credit(1), false);
  assert.equal(account.getBalance(), 99_999_999);
});

test('interactive menu preserves view, credit, debit, insufficient-funds, and exit flows', () => {
  const appPath = path.join(__dirname, 'index.js');
  const result = spawnSync(process.execPath, [appPath], {
    input: '2\n25.50\n3\n2000\n3\n10\n1\n4\n',
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Amount credited\. New balance: 001025\.50/);
  assert.match(result.stdout, /Insufficient funds for this debit\./);
  assert.match(result.stdout, /Amount debited\. New balance: 001015\.50/);
  assert.match(result.stdout, /Current balance: 001015\.50/);
  assert.match(result.stdout, /Exiting the program\. Goodbye!/);
});
