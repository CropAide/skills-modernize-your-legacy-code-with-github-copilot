# COBOL Account Management

This directory documents the COBOL account-management example in `src/cobol`.
The program provides a menu to view, credit, or debit an account. Although it
can serve as a starting point for student-account workflows, the current code
does not identify students or maintain separate accounts: it manages one
shared balance.

## COBOL files

| File | Program | Purpose |
| --- | --- | --- |
| [`main.cob`](../src/cobol/main.cob) | `MainProgram` | Displays the account menu, reads the user's selection, dispatches the requested operation, and exits when selected. |
| [`operations.cob`](../src/cobol/operations.cob) | `Operations` | Implements balance viewing, credits, and debits. It reads the balance before changing it and writes it back after a successful transaction. |
| [`data.cob`](../src/cobol/data.cob) | `DataProgram` | Holds the balance and provides `READ` and `WRITE` operations for `Operations`. |

## Key behavior

- The menu offers **View Balance**, **Credit Account**, **Debit Account**, and
  **Exit**.
- The main program passes `TOTAL`, `CREDIT`, or `DEBIT` to `Operations`.
- `Operations` requests an amount for a credit or debit and displays the
  resulting balance after a successful transaction.
- The balance and amounts use `PIC 9(6)V99`: six integer digits and two
  fractional digits.
- `DataProgram` initializes the balance to `1000.00`. Its storage is in the
  program's working storage, so this value and subsequent changes are not
  persisted across program runs.

## Student-account business rules currently implemented

- A new run starts with a single balance of `1000.00`.
- A credit adds the entered amount to the balance.
- A debit is accepted when the balance is greater than or equal to the
  entered amount. A debit equal to the balance is allowed; a larger debit is
  rejected with an insufficient-funds message and leaves the balance unchanged.
- The code does not apply interest, fees, student-specific limits, or other
  student-account policies.

## Important limitations

- There is no student ID, student record, or per-student balance. All operations
  use the same balance.
- Input is accepted without validation for positive amounts, numeric format,
  or the representable range. In particular, negative amounts are not rejected
  and can produce the opposite effect of the requested transaction.
- There is no durable storage or transaction history.

These are descriptions of the current implementation, not recommendations for
production student-account software.

## Node.js application

The migrated application is in [`src/accounting`](../src/accounting/). It keeps
the COBOL menu and account rules, uses integer cents for balance calculations,
and limits balances to the COBOL field's maximum of `999999.99`. Run it from
that directory with `npm start`; run its tests with `npm test`. It uses Node.js
built-in modules and requires Node.js 18 or later. The VS Code launch
configuration is in `.vscode/launch.json`.

## Application data flow

```mermaid
sequenceDiagram
    actor User
    participant Main as MainProgram
    participant Ops as Operations
    participant Data as DataProgram

    Note over Data: Initializes the in-memory balance to 1000.00
    loop Until the user chooses Exit
        Main->>User: Display menu and request choice
        User-->>Main: Select menu option
        alt View balance
            Main->>Ops: CALL with TOTAL
            Ops->>Data: CALL with READ
            Data-->>Ops: Return current balance
            Ops-->>User: Display current balance
        else Credit account
            Main->>Ops: CALL with CREDIT
            Ops->>User: Request credit amount
            User-->>Ops: Enter amount
            Ops->>Data: CALL with READ
            Data-->>Ops: Return current balance
            Ops->>Ops: Add amount to balance
            Ops->>Data: CALL with WRITE and updated balance
            Data-->>Ops: Store updated balance
            Ops-->>User: Display credited amount and new balance
        else Debit account
            Main->>Ops: CALL with DEBIT
            Ops->>User: Request debit amount
            User-->>Ops: Enter amount
            Ops->>Data: CALL with READ
            Data-->>Ops: Return current balance
            alt Balance is sufficient
                Ops->>Ops: Subtract amount from balance
                Ops->>Data: CALL with WRITE and updated balance
                Data-->>Ops: Store updated balance
                Ops-->>User: Display debited amount and new balance
            else Insufficient funds
                Ops-->>User: Display insufficient-funds message
            end
        else Exit
            Main->>Main: Set continue flag to NO
        else Invalid choice
            Main-->>User: Display invalid-choice message
        end
    end
    Main-->>User: Display exit message
```
