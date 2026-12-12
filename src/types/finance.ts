export type CategoryId =
    | "food"
    | "cravings"
    | "transport"
    | "outings"
    | "bills"
    | "other";

export type TransactionType = "income" | "expense" | "goal_contribution";

export type ThemePreference = "system" | "light" | "dark";
export type LanguageCode = "es" | "en" | "pt";
export type LanguagePreference = "system" | LanguageCode;

export interface CurrencyInfo {
    code: string;
    name: string;
    symbol: string;
}

export interface CreditCard {
    id: string;
    name: string;
    cutoffDay: number; // 1 - 31
    paymentDay: number; // 1 - 31
    managementFee: number; // Cuota de manejo mensual
    insurance: number; // Seguro mensual
    color: string;
    createdAt: string;
}

export interface Transaction {
    id: string;
    type: TransactionType;
    amount: number;
    category?: CategoryId;
    goalId?: string;
    recurringId?: string;
    note?: string;
    date: string;
    creditCardId?: string;
    installments?: number;
    firstStatementMonth?: string; // "YYYY-MM"
    isStatementPayment?: boolean;
    isRollover?: boolean;
}

export interface Goal {
    id: string;
    title: string;
    targetAmount: number;
    currentAmount: number;
    color: string;
    estimatedMonths?: number;
    createdAt: string;
}

export interface RecurringPayment {
    id: string;
    title: string;
    amount: number;
    category: string;
    dueDay?: number;
    createdAt: string;
}

export interface CardStatementSummary {
    card: CreditCard;
    monthKey: string;
    installmentsTotal: number;
    managementFee: number;
    insurance: number;
    totalDue: number;
    isPaid: boolean;
    activePurchases: {
        transaction: Transaction;
        currentInstallment: number;
        totalInstallments: number;
        monthlyAmount: number;
    }[];
}