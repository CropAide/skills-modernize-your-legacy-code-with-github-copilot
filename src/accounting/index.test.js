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

const appPath = path.join(__dirname, 'index.js');

function runApp(input) {
  const result = spawnSync(process.execPath, [appPath], {
    input,
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('TC-001: viewing a new account shows the starting balance', () => {
  const output = runApp('1\n4\n');

  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-002: viewing the balance twice does not change it', () => {
  const output = runApp('1\n1\n4\n');

  assert.equal(output.match(/Current balance: 001000\.00/g)?.length, 2);
});

test('TC-003: a positive credit updates the balance', () => {
  const output = runApp('2\n25.50\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001025\.50/);
  assert.match(output, /Current balance: 001025\.50/);
});

test('TC-004: a debit smaller than the balance succeeds', () => {
  const output = runApp('3\n125.75\n1\n4\n');

  assert.match(output, /Amount debited\. New balance: 000874\.25/);
  assert.match(output, /Current balance: 000874\.25/);
});

test('TC-005: debiting the exact balance succeeds and leaves zero', () => {
  const output = runApp('3\n1000.00\n1\n4\n');

  assert.match(output, /Amount debited\. New balance: 000000\.00/);
  assert.match(output, /Current balance: 000000\.00/);
});

test('TC-006: an overdraft is rejected without changing the balance', () => {
  const output = runApp('3\n1000.01\n1\n4\n');

  assert.match(output, /Insufficient funds for this debit\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-007: successful operations retain their changes within one run', () => {
  const output = runApp('2\n40.00\n3\n10.00\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001040\.00/);
  assert.match(output, /Amount debited\. New balance: 001030\.00/);
  assert.match(output, /Current balance: 001030\.00/);
});

test('TC-008: zero-value credits and debits complete without changing balance', () => {
  const output = runApp('2\n0.00\n1\n3\n0.00\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 001000\.00/);
  assert.match(output, /Amount debited\. New balance: 001000\.00/);
  assert.equal(output.match(/Current balance: 001000\.00/g)?.length, 2);
});

test('TC-009: an invalid menu choice is reported and the app continues', () => {
  const output = runApp('5\n1\n4\n');

  assert.match(output, /Invalid choice, please select 1-4\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-010: choosing Exit prints the exit message and stops the menu', () => {
  const output = runApp('4\n');

  assert.match(output, /Exiting the program\. Goodbye!/);
  assert.equal(output.match(/Account Management System/g)?.length, 1);
});

test('TC-011: a new process starts with the initial in-memory balance', () => {
  const firstRun = runApp('2\n100.00\n4\n');
  const secondRun = runApp('1\n4\n');

  assert.match(firstRun, /Amount credited\. New balance: 001100\.00/);
  assert.match(firstRun, /Exiting the program\. Goodbye!/);
  assert.match(secondRun, /Current balance: 001000\.00/);
});

test('TC-012: crediting up to the maximum supported balance succeeds', () => {
  const output = runApp('2\n998999.99\n1\n4\n');

  assert.match(output, /Amount credited\. New balance: 999999\.99/);
  assert.match(output, /Current balance: 999999\.99/);
});

test('TC-013: credit beyond the supported maximum is rejected without mutation', () => {
  const output = runApp('2\n999000.00\n1\n4\n');

  assert.match(output, /Credit would exceed the maximum balance of 999999\.99\./);
  assert.match(output, /Current balance: 001000\.00/);
});

test('TC-014: negative credit and debit amounts are rejected without mutation', () => {
  const creditOutput = runApp('2\n-10.00\n1\n4\n');
  const debitOutput = runApp('3\n-10.00\n1\n4\n');

  assert.match(creditOutput, /Invalid amount\./);
  assert.match(creditOutput, /Current balance: 001000\.00/);
  assert.match(debitOutput, /Invalid amount\./);
  assert.match(debitOutput, /Current balance: 001000\.00/);
});

test('TC-015: malformed and over-precision amounts are rejected and the app recovers', () => {
  const nonNumericOutput = runApp('2\nnot-a-number\n1\n4\n');
  const fractionalOutput = runApp('3\n1.234\n1\n4\n');

  assert.match(nonNumericOutput, /Invalid amount\./);
  assert.match(nonNumericOutput, /Current balance: 001000\.00/);
  assert.match(fractionalOutput, /Invalid amount\./);
  assert.match(fractionalOutput, /Current balance: 001000\.00/);
});

test('account arithmetic uses exact cents and balance formatting preserves field width', () => {
  const account = createAccount();

  assert.equal(account.getBalance(), 100_000);
  assert.equal(account.credit(parseAmount('25.50')), true);
  assert.equal(account.debit(parseAmount('10.25')), true);
  assert.equal(account.getBalance(), 101_525);
  assert.equal(formatBalance(account.getBalance()), '001015.25');
});
