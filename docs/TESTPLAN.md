# COBOL Account Management Test Plan

This plan describes the current implementation in `src/cobol`. Each run
manages one shared, in-memory balance initialized to `1000.00`; there are no
student IDs or separate student accounts. Run the independent cases in a fresh
process unless the preconditions specify a sequence. Record observed results
and mark each status after execution. Cases marked as needing a stakeholder
decision should be agreed before their behavior is carried into the Node.js
application.

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status (Pass/Fail) | Comments |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TC-001 | Initialize and view the starting balance | Start a new application process. | 1. Select **View Balance**. | The displayed balance is `1000.00`. |  |  | Balance is held in memory and initialized by `DataProgram`. |
| TC-002 | Viewing the balance does not change it | Start a new process with the initial balance. | 1. Select **View Balance** twice. | Both views display `1000.00`; viewing does not alter the balance. |  |  |  |
| TC-003 | Credit a positive amount | Start a new process with the initial balance. | 1. Select **Credit Account**.<br>2. Enter `25.50`.<br>3. Select **View Balance**. | Credit reports a new balance of `1025.50`; the subsequent view also displays `1025.50`. |  |  | Confirms credit reads the stored balance, adds the amount, and writes the result. |
| TC-004 | Debit less than the available balance | Start a new process with the initial balance. | 1. Select **Debit Account**.<br>2. Enter `125.75`.<br>3. Select **View Balance**. | Debit succeeds; the new and subsequently viewed balance is `874.25`. |  |  |  |
| TC-005 | Debit exactly the available balance | Start a new process with the initial balance. | 1. Select **Debit Account**.<br>2. Enter `1000.00`.<br>3. Select **View Balance**. | Debit succeeds and the balance becomes `0.00`. |  |  | The current condition permits a debit when balance equals amount. |
| TC-006 | Reject a debit greater than the available balance | Start a new process with the initial balance. | 1. Select **Debit Account**.<br>2. Enter `1000.01`.<br>3. Select **View Balance**. | An insufficient-funds message is displayed; the balance remains `1000.00`. |  |  | Confirms a rejected debit does not write a changed balance. |
| TC-007 | Retain changes across operations in one run | Start a new process with the initial balance. | 1. Credit `40.00`.<br>2. Debit `10.00`.<br>3. Select **View Balance**. | The final balance is `1030.00`, reflecting both successful operations. |  |  | Confirms operations in the same process use the shared stored balance. |
| TC-008 | Process a zero-amount transaction | Start a new process with the initial balance. | 1. Credit `0.00` and view the balance.<br>2. Debit `0.00` and view the balance. | Both operations complete under the current arithmetic logic; the balance remains `1000.00`. |  |  | The code has no explicit zero-amount rejection. Confirm whether this is acceptable business behavior. |
| TC-009 | Handle an invalid menu choice | Start a new process. | 1. Enter menu choice `5`.<br>2. Select **View Balance** at the next menu. | An invalid-choice message is displayed; the application continues and the balance view displays `1000.00`. |  |  | Tests a one-digit choice outside the listed range. |
| TC-010 | Exit the application | Start a new process. | 1. Select **Exit**. | The application displays its exit message and terminates without displaying another menu. |  |  |  |
| TC-011 | Reset balance after restarting | Start a new process. | 1. Credit `100.00`.<br>2. Exit.<br>3. Start the application again.<br>4. Select **View Balance**. | The new process displays `1000.00`; the previous run's balance is not persisted. |  |  | Confirms current in-memory-only storage behavior. |
| TC-012 | Credit up to the representable balance maximum | Start a new process with the initial balance. | 1. Select **Credit Account**.<br>2. Enter `998999.99`.<br>3. Select **View Balance**. | The balance is `999999.99`, the maximum value representable by `PIC 9(6)V99`. |  |  | Confirms a transaction reaching, but not exceeding, the field's capacity. |
| TC-013 | Credit beyond the representable balance maximum | Start a new process with the initial balance. | 1. Select **Credit Account**.<br>2. Enter `999000.00`. | **Stakeholder decision required.** The current code has no explicit overflow check or `ON SIZE ERROR` handling; agree the required outcome (for example, reject and preserve the balance) before defining a pass condition. |  |  | Characterize COBOL compiler/runtime behavior separately; do not assume it is a business rule. |
| TC-014 | Enter a negative transaction amount | Start a new process with the initial balance. | 1. Try a credit amount of `-10.00` and record the result.<br>2. In a separate fresh run, try a debit amount of `-10.00` and record the result. | **Stakeholder decision required.** The program contains no explicit positive-amount validation. Agree whether negative values must be rejected; characterize the current compiler/runtime behavior before comparing implementations. |  |  | If a negative value is accepted as a signed amount, arithmetic can reverse the requested operation. |
| TC-015 | Enter a non-numeric or malformed amount | Start a new process with the initial balance. | 1. Select **Credit Account** or **Debit Account**.<br>2. Enter non-numeric text or an amount with more than two fractional digits.<br>3. Record messages, termination behavior, and resulting balance. | **Stakeholder decision required.** The program has no explicit input-format validation or error handling; agree the required validation and recovery behavior. |  |  | Runtime behavior may depend on the COBOL compiler and environment. |

## Scope notes for stakeholder review

- The application has one shared account and no student identity, account
  isolation, or student-specific business rules.
- Credits and debits use amounts with two fractional digits. The amount and
  balance fields each have six integer digits; the code does not define a
  business response to values outside those fields.
- The application does not implement fees, interest, transaction history, or
  durable storage.
- For Node.js unit and integration tests, keep the current behaviors distinct
  from stakeholder decisions. Do not treat unresolved input and overflow
  behavior as approved requirements.
