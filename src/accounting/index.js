'use strict';

const readline = require('node:readline');

const INITIAL_BALANCE_CENTS = 100_000;
const MAX_BALANCE_CENTS = 99_999_999;
const MAX_BALANCE_DISPLAY = '999999.99';

function isValidAmountCents(amountCents) {
  return Number.isSafeInteger(amountCents)
    && amountCents >= 0
    && amountCents <= MAX_BALANCE_CENTS;
}

function parseAmount(input) {
  const amount = input.trim();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount);

  if (!match) {
    return null;
  }

  const wholeUnits = Number(match[1]);
  const fractionalUnits = Number((match[2] ?? '').padEnd(2, '0'));
  const amountCents = wholeUnits * 100 + fractionalUnits;

  return isValidAmountCents(amountCents) ? amountCents : null;
}

function formatBalance(balanceCents) {
  const wholeUnits = Math.floor(balanceCents / 100);
  const fractionalUnits = balanceCents % 100;

  return `${String(wholeUnits).padStart(6, '0')}.${String(fractionalUnits).padStart(2, '0')}`;
}

function createAccount(initialBalanceCents = INITIAL_BALANCE_CENTS) {
  if (!isValidAmountCents(initialBalanceCents)) {
    throw new RangeError('Initial balance is outside the supported range.');
  }

  let balanceCents = initialBalanceCents;

  return {
    getBalance() {
      return balanceCents;
    },

    credit(amountCents) {
      if (!isValidAmountCents(amountCents)) {
        throw new RangeError('Credit amount is outside the supported range.');
      }

      if (amountCents > MAX_BALANCE_CENTS - balanceCents) {
        return false;
      }

      balanceCents += amountCents;
      return true;
    },

    debit(amountCents) {
      if (!isValidAmountCents(amountCents)) {
        throw new RangeError('Debit amount is outside the supported range.');
      }

      if (amountCents > balanceCents) {
        return false;
      }

      balanceCents -= amountCents;
      return true;
    },
  };
}

async function runAccountApp({ input = process.stdin, output = process.stdout } = {}) {
  const account = createAccount();
  const terminal = readline.createInterface({ input, output, crlfDelay: Infinity });
  const lines = terminal[Symbol.asyncIterator]();

  async function ask(prompt) {
    output.write(prompt);
    const result = await lines.next();
    return result.done ? null : result.value.trim();
  }

  try {
    while (true) {
      output.write([
        '--------------------------------',
        'Account Management System',
        '1. View Balance',
        '2. Credit Account',
        '3. Debit Account',
        '4. Exit',
        '--------------------------------',
      ].join('\n') + '\n');

      const choice = await ask('Enter your choice (1-4): ');

      if (choice === null || choice === '4') {
        break;
      }

      if (choice === '1') {
        output.write(`Current balance: ${formatBalance(account.getBalance())}\n`);
        continue;
      }

      if (choice !== '2' && choice !== '3') {
        output.write('Invalid choice, please select 1-4.\n');
        continue;
      }

      const isCredit = choice === '2';
      const amountInput = await ask(`Enter ${isCredit ? 'credit' : 'debit'} amount: `);

      if (amountInput === null) {
        break;
      }

      const amountCents = parseAmount(amountInput);

      if (amountCents === null) {
        output.write('Invalid amount. Enter a non-negative amount with up to two decimal places, not exceeding 999999.99.\n');
        continue;
      }

      if (isCredit) {
        if (!account.credit(amountCents)) {
          output.write(`Credit would exceed the maximum balance of ${MAX_BALANCE_DISPLAY}.\n`);
          continue;
        }

        output.write(`Amount credited. New balance: ${formatBalance(account.getBalance())}\n`);
        continue;
      }

      if (!account.debit(amountCents)) {
        output.write('Insufficient funds for this debit.\n');
        continue;
      }

      output.write(`Amount debited. New balance: ${formatBalance(account.getBalance())}\n`);
    }

    output.write('Exiting the program. Goodbye!\n');
  } finally {
    terminal.close();
  }
}

if (require.main === module) {
  runAccountApp().catch((error) => {
    console.error('Unable to run the accounting application:', error);
    process.exitCode = 1;
  });
}

module.exports = {
  INITIAL_BALANCE_CENTS,
  MAX_BALANCE_CENTS,
  createAccount,
  formatBalance,
  parseAmount,
  runAccountApp,
};
