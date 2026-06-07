export interface Member {
  id: string;
  name: string;
  share_id: string;
}

export interface Split {
  user_id: string;
  amount: number;
}

export interface Expense {
  amount: number;
  paid_by: string;
  expense_splits: Split[];
}

export interface Settlement {
  payer_id: string;
  payee_id: string;
  amount: number;
}

export interface BalanceAndDebtsResult {
  balances: Record<string, number>;
  simplifiedDebts: { from: string; to: string; amount: number }[];
}

/**
 * Calculates net balances for group members and computes simplified debt-clearing paths.
 */
export function calculateBalancesAndDebts(
  members: Member[],
  expenses: Expense[],
  settlements: Settlement[]
): BalanceAndDebtsResult {
  const balances: Record<string, number> = {};

  // Initialize all members with zero balance
  members.forEach(m => {
    balances[m.id] = 0;
  });

  // Calculate net balances from expenses
  expenses.forEach(e => {
    const paidBy = e.paid_by;
    const totalAmount = Number(e.amount);

    if (balances[paidBy] !== undefined) {
      balances[paidBy] += totalAmount;
    }

    e.expense_splits.forEach(split => {
      const splitUser = split.user_id;
      const splitAmount = Number(split.amount);

      if (balances[splitUser] !== undefined) {
        balances[splitUser] -= splitAmount;
      }
    });
  });

  // Factor in settlements
  settlements.forEach(s => {
    const payer = s.payer_id;
    const payee = s.payee_id;
    const amount = Number(s.amount);

    if (balances[payer] !== undefined) {
      balances[payer] += amount;
    }
    if (balances[payee] !== undefined) {
      balances[payee] -= amount;
    }
  });

  // Round balances to 2 decimal places to prevent float errors
  Object.keys(balances).forEach(id => {
    balances[id] = Math.round(balances[id] * 100) / 100;
  });

  // Separate debtors and creditors
  const debtors: { id: string; balance: number }[] = [];
  const creditors: { id: string; balance: number }[] = [];

  Object.entries(balances).forEach(([id, bal]) => {
    if (bal < -0.009) {
      debtors.push({ id, balance: bal });
    } else if (bal > 0.009) {
      creditors.push({ id, balance: bal });
    }
  });

  // Make deep copies to avoid mutation issues
  const debtList = debtors.map(d => ({ ...d }));
  const creditList = creditors.map(c => ({ ...c }));

  // Sort: Debtors ascending (most negative first), Creditors descending (most positive first)
  debtList.sort((a, b) => a.balance - b.balance);
  creditList.sort((a, b) => b.balance - a.balance);

  const simplifiedDebts: { from: string; to: string; amount: number }[] = [];

  let dIdx = 0;
  let cIdx = 0;

  while (dIdx < debtList.length && cIdx < creditList.length) {
    const debtor = debtList[dIdx];
    const creditor = creditList[cIdx];

    const debtAmt = Math.abs(debtor.balance);
    const creditAmt = creditor.balance;

    const settleAmt = Math.min(debtAmt, creditAmt);
    const roundedSettle = Math.round(settleAmt * 100) / 100;

    if (roundedSettle > 0.009) {
      simplifiedDebts.push({
        from: debtor.id,
        to: creditor.id,
        amount: roundedSettle
      });
    }

    debtor.balance += roundedSettle;
    creditor.balance -= roundedSettle;

    // Check if debtor is fully settled
    if (Math.abs(debtor.balance) < 0.01) {
      dIdx++;
    }
    // Check if creditor is fully settled
    if (Math.abs(creditor.balance) < 0.01) {
      cIdx++;
    }
  }

  return {
    balances,
    simplifiedDebts
  };
}
