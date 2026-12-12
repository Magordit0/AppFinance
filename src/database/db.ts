import * as SQLite from "expo-sqlite";
import {
    Transaction,
    Goal,
    RecurringPayment,
    CreditCard,
} from "../types/finance";

const db = SQLite.openDatabaseSync("appfinanzas.db");

const safeAlter = (sql: string): void => {
    try {
        db.execSync(sql);
    } catch {
        // La columna ya existe
    }
};

export const initDatabase = (): void => {
    db.execSync(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      targetAmount REAL NOT NULL,
      currentAmount REAL NOT NULL,
      color TEXT NOT NULL,
      estimatedMonths INTEGER,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT,
      goalId TEXT,
      recurringId TEXT,
      note TEXT,
      date TEXT NOT NULL,
      creditCardId TEXT,
      installments INTEGER,
      firstStatementMonth TEXT,
      isStatementPayment INTEGER DEFAULT 0,
      isRollover INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS recurring_payments (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      dueDay INTEGER,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS credit_cards (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      cutoffDay INTEGER NOT NULL,
      paymentDay INTEGER NOT NULL,
      managementFee REAL NOT NULL DEFAULT 0,
      insurance REAL NOT NULL DEFAULT 0,
      color TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
  `);

    safeAlter("ALTER TABLE transactions ADD COLUMN recurringId TEXT;");
    safeAlter("ALTER TABLE goals ADD COLUMN estimatedMonths INTEGER;");
    safeAlter("ALTER TABLE transactions ADD COLUMN creditCardId TEXT;");
    safeAlter("ALTER TABLE transactions ADD COLUMN installments INTEGER;");
    safeAlter("ALTER TABLE transactions ADD COLUMN firstStatementMonth TEXT;");
    safeAlter(
        "ALTER TABLE transactions ADD COLUMN isStatementPayment INTEGER DEFAULT 0;",
    );
    safeAlter("ALTER TABLE transactions ADD COLUMN isRollover INTEGER DEFAULT 0;");
};

export const insertTransaction = (tx: Transaction): void => {
    db.runSync(
        `INSERT INTO transactions 
     (id, type, amount, category, goalId, recurringId, note, date, creditCardId, installments, firstStatementMonth, isStatementPayment, isRollover) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            tx.id,
            tx.type,
            tx.amount,
            tx.category ?? null,
            tx.goalId ?? null,
            tx.recurringId ?? null,
            tx.note ?? null,
            tx.date,
            tx.creditCardId ?? null,
            tx.installments ?? null,
            tx.firstStatementMonth ?? null,
            tx.isStatementPayment ? 1 : 0,
            tx.isRollover ? 1 : 0,
        ],
    );
};

export const fetchTransactions = (): Transaction[] => {
    const rows = db.getAllSync<any>(
        "SELECT * FROM transactions ORDER BY date DESC",
    );
    return rows.map((row) => ({
        ...row,
        isStatementPayment: Boolean(row.isStatementPayment),
        isRollover: Boolean(row.isRollover),
    }));
};

export const deleteTransactionFromDb = (id: string): void => {
    db.runSync("DELETE FROM transactions WHERE id = ?;", [id]);
};

export const updateTransactionInDb = (tx: {
    id: string;
    type: string;
    amount: number;
    category?: string;
    goalId?: string;
    note?: string;
    creditCardId?: string;
    installments?: number;
    firstStatementMonth?: string;
}): void => {
    db.runSync(
        `UPDATE transactions 
     SET type = ?, amount = ?, category = ?, goalId = ?, note = ?, creditCardId = ?, installments = ?, firstStatementMonth = ?
     WHERE id = ?;`,
        [
            tx.type,
            tx.amount,
            tx.category ?? null,
            tx.goalId ?? null,
            tx.note ?? null,
            tx.creditCardId ?? null,
            tx.installments ?? null,
            tx.firstStatementMonth ?? null,
            tx.id,
        ],
    );
};

export const insertGoal = (goal: Goal): void => {
    db.runSync(
        "INSERT INTO goals (id, title, targetAmount, currentAmount, color, estimatedMonths, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
            goal.id,
            goal.title,
            goal.targetAmount,
            goal.currentAmount,
            goal.color,
            goal.estimatedMonths ?? null,
            goal.createdAt,
        ],
    );
};

export const fetchGoals = (): Goal[] => {
    return db.getAllSync<Goal>("SELECT * FROM goals ORDER BY createdAt DESC");
};

export const updateGoalAmount = (goalId: string, newAmount: number): void => {
    db.runSync("UPDATE goals SET currentAmount = ? WHERE id = ?", [
        newAmount,
        goalId,
    ]);
};

export const deleteGoalFromDb = (id: string): void => {
    db.runSync("DELETE FROM goals WHERE id = ?;", [id]);
};

export const updateGoalDetailsInDb = (
    id: string,
    title: string,
    targetAmount: number,
    color: string,
    estimatedMonths?: number,
): void => {
    db.runSync(
        `UPDATE goals SET title = ?, targetAmount = ?, color = ?, estimatedMonths = ? WHERE id = ?;`,
        [title, targetAmount, color, estimatedMonths ?? null, id],
    );
};

export const saveSetting = (key: string, value: string): void => {
    db.runSync("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", [
        key,
        value,
    ]);
};

export const getSetting = (key: string): string | null => {
    const result = db.getFirstSync<{ value: string }>(
        "SELECT value FROM settings WHERE key = ?",
        [key],
    );
    return result ? result.value : null;
};

export const fetchRecurringPayments = (): RecurringPayment[] => {
    return db.getAllSync<RecurringPayment>(
        "SELECT * FROM recurring_payments ORDER BY dueDay ASC, createdAt DESC",
    );
};

export const insertRecurringPayment = (item: RecurringPayment): void => {
    db.runSync(
        "INSERT INTO recurring_payments (id, title, amount, category, dueDay, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
        [
            item.id,
            item.title,
            item.amount,
            item.category,
            item.dueDay ?? null,
            item.createdAt,
        ],
    );
};

export const updateRecurringPaymentInDb = (
    id: string,
    title: string,
    amount: number,
    category: string,
    dueDay?: number,
): void => {
    db.runSync(
        "UPDATE recurring_payments SET title = ?, amount = ?, category = ?, dueDay = ? WHERE id = ?",
        [title, amount, category, dueDay ?? null, id],
    );
};

export const deleteRecurringPaymentFromDb = (id: string): void => {
    db.runSync("DELETE FROM recurring_payments WHERE id = ?", [id]);
};

// --- Tarjetas de Crédito ---

export const fetchCreditCards = (): CreditCard[] => {
    return db.getAllSync<CreditCard>(
        "SELECT * FROM credit_cards ORDER BY createdAt DESC",
    );
};

export const insertCreditCard = (card: CreditCard): void => {
    db.runSync(
        `INSERT INTO credit_cards (id, name, cutoffDay, paymentDay, managementFee, insurance, color, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            card.id,
            card.name,
            card.cutoffDay,
            card.paymentDay,
            card.managementFee,
            card.insurance,
            card.color,
            card.createdAt,
        ],
    );
};

export const updateCreditCardInDb = (card: CreditCard): void => {
    db.runSync(
        `UPDATE credit_cards
     SET name = ?, cutoffDay = ?, paymentDay = ?, managementFee = ?, insurance = ?, color = ?
     WHERE id = ?`,
        [
            card.name,
            card.cutoffDay,
            card.paymentDay,
            card.managementFee,
            card.insurance,
            card.color,
            card.id,
        ],
    );
};

export const deleteCreditCardFromDb = (id: string): void => {
    db.runSync("DELETE FROM credit_cards WHERE id = ?", [id]);
};