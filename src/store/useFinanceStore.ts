import { create } from "zustand";
import {
    CardStatementSummary,
    CategoryId,
    CreditCard,
    Goal,
    RecurringPayment,
    Transaction,
    TransactionType,
    ThemePreference,
    LanguagePreference,
} from "../types/finance";
import {
    initDatabase,
    fetchTransactions,
    insertTransaction,
    updateTransactionInDb,
    deleteTransactionFromDb,
    fetchGoals,
    insertGoal,
    updateGoalAmount,
    updateGoalDetailsInDb,
    deleteGoalFromDb,
    fetchRecurringPayments,
    insertRecurringPayment,
    updateRecurringPaymentInDb,
    deleteRecurringPaymentFromDb,
    fetchCreditCards,
    insertCreditCard,
    updateCreditCardInDb,
    deleteCreditCardFromDb,
    getSetting,
    saveSetting,
} from "../database/db";
import { syncAllPaymentNotifications } from "../services/notifications";

export const getCurrentMonthKey = (): string => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

export const getMonthKeyFromISO = (isoDate: string): string => {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return isoDate.slice(0, 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const addMonthsToKey = (monthKey: string, delta: number): string => {
    const [y, m] = monthKey.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const monthsDiff = (fromKey: string, toKey: string): number => {
    const [y1, m1] = fromKey.split("-").map(Number);
    const [y2, m2] = toKey.split("-").map(Number);
    return (y2 - y1) * 12 + (m2 - m1);
};

const formatSpanishMonthName = (monthKey: string): string => {
    const [y, m] = monthKey.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString("es-CO", { month: "long" });
};

export const calculateFirstStatementMonth = (
    purchaseISO: string,
    cutoffDay: number,
    paymentDay: number,
): string => {
    const d = new Date(purchaseISO);
    const purchaseMonthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const day = d.getDate();

    let cycleMonth =
        day <= cutoffDay ? purchaseMonthKey : addMonthsToKey(purchaseMonthKey, 1);

    if (paymentDay < cutoffDay) {
        cycleMonth = addMonthsToKey(cycleMonth, 1);
    }

    return cycleMonth;
};

interface AddTransactionInput {
    type: TransactionType;
    amount: number;
    note?: string;
    date?: string;
    category?: CategoryId;
    goalId?: string;
    creditCardId?: string;
    installments?: number;
}

interface FinanceState {
    isLoaded: boolean;
    monthlyBudget: number;
    selectedMonth: string;
    firstMonth: string;
    isPro: boolean;
    notificationsEnabled: boolean;
    transactions: Transaction[];
    goals: Goal[];
    recurringPayments: RecurringPayment[];
    creditCards: CreditCard[];
    theme: ThemePreference;
    language: LanguagePreference;
    currency: string;
    setTheme: (theme: ThemePreference) => void;
    setLanguage: (language: LanguagePreference) => void;
    setCurrency: (currency: string) => void;

    loadInitialData: () => void;
    setMonthlyBudget: (amount: number) => void;
    changeMonth: (delta: number) => void;
    setIsPro: (value: boolean) => void;
    setNotificationsEnabled: (value: boolean) => void;

    // Transacciones
    addTransaction: (input: AddTransactionInput) => void;
    updateTransaction: (id: string, input: AddTransactionInput) => void;
    deleteTransaction: (id: string) => void;

    // Metas
    addGoal: (goal: Omit<Goal, "id" | "createdAt">) => void;
    updateGoal: (id: string, goal: Partial<Goal>) => void;
    deleteGoal: (id: string) => void;
    contributeToGoal: (goalId: string, amount: number) => void;

    // Pagos Recurrentes
    addRecurringPayment: (
        item: Omit<RecurringPayment, "id" | "createdAt" | "category"> & {
            category?: string;
        },
    ) => void;
    updateRecurringPayment: (id: string, item: Partial<RecurringPayment>) => void;
    deleteRecurringPayment: (id: string) => void;
    toggleRecurringPaid: (recurringId: string) => void;

    // Tarjetas de Crédito
    addCreditCard: (card: Omit<CreditCard, "id" | "createdAt">) => void;
    updateCreditCard: (id: string, card: Partial<CreditCard>) => void;
    deleteCreditCard: (id: string) => void;
    toggleCardStatementPaid: (cardId: string) => {
        becameNegative: boolean;
        newBalance: number;
    };

    // Selectores / Cálculos
    getSelectedMonthTransactions: () => Transaction[];
    getPendingRecurringTotal: () => number;
    getRemainingBalance: (monthKey?: string) => number;
    getDailyAllowance: () => number;
    getCardStatementsForMonth: (monthKey?: string) => CardStatementSummary[];
    getPendingCardsTotal: (monthKey?: string) => number;
}

export const useFinanceStore = create<FinanceState>((set, get) => {
    const computeMonthBalance = (
        monthKey: string,
        txs: Transaction[],
        budget: number,
        recurrings: RecurringPayment[],
    ): number => {
        const monthTxs = txs.filter(
            (tx) => getMonthKeyFromISO(tx.date) === monthKey,
        );

        const income = monthTxs
            .filter((tx) => tx.type === "income")
            .reduce((acc, tx) => acc + tx.amount, 0);

        // Compras con tarjeta NO descuentan hasta que se paga el extracto
        const realExpenses = monthTxs
            .filter(
                (tx) =>
                    (tx.type === "expense" || tx.type === "goal_contribution") &&
                    (!tx.creditCardId || tx.isStatementPayment),
            )
            .reduce((acc, tx) => acc + tx.amount, 0);

        // Pagos recurrentes pendientes se reservan desde el día 1
        const pendingRecurring = recurrings
            .filter((r) => !monthTxs.some((tx) => tx.recurringId === r.id))
            .reduce((acc, r) => acc + r.amount, 0);

        return budget + income - realExpenses - pendingRecurring;
    };

    const syncRollovers = (
        txs: Transaction[],
        budget: number,
        recurrings: RecurringPayment[],
        firstMonth: string,
    ): Transaction[] => {
        const currentMonth = getCurrentMonthKey();
        if (firstMonth >= currentMonth) return txs;

        let updatedTxs = [...txs];
        let iterMonth = firstMonth;

        while (iterMonth < currentMonth) {
            const nextMonth = addMonthsToKey(iterMonth, 1);
            const rolloverId = `rollover_${iterMonth}`;
            const closingBalance = Math.round(
                computeMonthBalance(iterMonth, updatedTxs, budget, recurrings),
            );

            if (updatedTxs.some((t) => t.id === rolloverId)) {
                updatedTxs = updatedTxs.filter((t) => t.id !== rolloverId);
                deleteTransactionFromDb(rolloverId);
            }

            if (closingBalance !== 0) {
                const monthName = formatSpanishMonthName(iterMonth);
                const isPositive = closingBalance > 0;
                const rolloverTx: Transaction = {
                    id: rolloverId,
                    type: isPositive ? "income" : "expense",
                    amount: Math.abs(closingBalance),
                    note: isPositive
                        ? `Sobrante de ${monthName}`
                        : `Déficit de ${monthName}`,
                    date: `${nextMonth}-01T12:00:00.000Z`,
                    isRollover: true,
                };

                updatedTxs.unshift(rolloverTx);
                insertTransaction(rolloverTx);
            }

            iterMonth = nextMonth;
        }

        return updatedTxs.sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        );
    };

    return {
        isLoaded: false,
        monthlyBudget: 0,
        selectedMonth: getCurrentMonthKey(),
        firstMonth: getCurrentMonthKey(),
        isPro: false,
        notificationsEnabled: true,
        transactions: [],
        goals: [],
        recurringPayments: [],
        creditCards: [],
        theme: "system",
        language: "system",
        currency: "COP",

        loadInitialData: () => {
            initDatabase();

            const budgetRaw = getSetting("monthlyBudget");
            const budget = budgetRaw ? parseFloat(budgetRaw) : 0;
            const isPro = getSetting("isPro") === "true";
            const notificationsEnabled =
                getSetting("notificationsEnabled") !== "false";
            const theme = (getSetting("theme") as ThemePreference) || "system";
            const language =
                (getSetting("language") as LanguagePreference) || "system";
            const currency = getSetting("currency") || "COP";

            const currentMonth = getCurrentMonthKey();
            let firstMonth = getSetting("firstMonth") || currentMonth;
            if (!getSetting("firstMonth")) {
                saveSetting("firstMonth", currentMonth);
            }

            const loadedTxs = fetchTransactions();
            const loadedGoals = fetchGoals();
            const loadedRecurring = fetchRecurringPayments();
            const loadedCards = fetchCreditCards();

            const syncedTxs = syncRollovers(
                loadedTxs,
                budget,
                loadedRecurring,
                firstMonth,
            );

            set({
                isLoaded: true,
                monthlyBudget: budget,
                firstMonth,
                isPro,
                notificationsEnabled,
                theme,
                language,
                currency,
                transactions: syncedTxs,
                goals: loadedGoals,
                recurringPayments: loadedRecurring,
                creditCards: loadedCards,
            });

            syncAllPaymentNotifications(
                notificationsEnabled,
                loadedRecurring,
                loadedCards,
                isPro,
            );
        },

        setTheme: (theme) => {
            saveSetting("theme", theme);
            set({ theme });
        },

        setLanguage: (language) => {
            saveSetting("language", language);
            set({ language });
        },

        setCurrency: (currency) => {
            saveSetting("currency", currency);
            set({ currency });
        },

        setMonthlyBudget: (amount) => {
            saveSetting("monthlyBudget", String(amount));
            const { transactions, recurringPayments, firstMonth } = get();
            const synced = syncRollovers(
                transactions,
                amount,
                recurringPayments,
                firstMonth,
            );
            set({ monthlyBudget: amount, transactions: synced });
        },

        changeMonth: (delta) => {
            const { selectedMonth, firstMonth } = get();
            const candidate = addMonthsToKey(selectedMonth, delta);
            const current = getCurrentMonthKey();
            if (candidate < firstMonth || candidate > current) return;
            set({ selectedMonth: candidate });
        },

        setIsPro: (value) => {
            saveSetting("isPro", String(value));
            set({ isPro: value });
            const { notificationsEnabled, recurringPayments, creditCards } = get();
            syncAllPaymentNotifications(
                notificationsEnabled,
                recurringPayments,
                creditCards,
                value,
            );
        },

        setNotificationsEnabled: (value) => {
            saveSetting("notificationsEnabled", String(value));
            set({ notificationsEnabled: value });
            const { recurringPayments, creditCards, isPro } = get();
            syncAllPaymentNotifications(
                value,
                recurringPayments,
                creditCards,
                isPro,
            );
        },

        addTransaction: (input) => {
            const {
                transactions,
                goals,
                monthlyBudget,
                recurringPayments,
                firstMonth,
                creditCards,
                selectedMonth,
            } = get();

            const id = Date.now().toString();
            const txDate =
                input.date ||
                (selectedMonth === getCurrentMonthKey()
                    ? new Date().toISOString()
                    : `${selectedMonth}-15T12:00:00.000Z`);

            let firstStatementMonth: string | undefined;
            let installments: number | undefined;

            if (input.creditCardId) {
                const card = creditCards.find((c) => c.id === input.creditCardId);
                installments = Math.max(1, input.installments || 1);
                if (card) {
                    firstStatementMonth = calculateFirstStatementMonth(
                        txDate,
                        card.cutoffDay,
                        card.paymentDay,
                    );
                }
            }

            const newTx: Transaction = {
                id,
                type: input.type,
                amount: input.amount,
                note: input.note,
                date: txDate,
                category: input.category,
                goalId: input.goalId,
                creditCardId: input.creditCardId,
                installments,
                firstStatementMonth,
                isStatementPayment: false,
                isRollover: false,
            };

            insertTransaction(newTx);

            const nextTxs = [newTx, ...transactions].sort(
                (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
            );
            const synced = syncRollovers(
                nextTxs,
                monthlyBudget,
                recurringPayments,
                firstMonth,
            );
            let updatedGoals = goals;
            if (input.type === "goal_contribution" && input.goalId) {
                updatedGoals = goals.map((g) =>
                    g.id === input.goalId
                        ? { ...g, currentAmount: g.currentAmount + input.amount }
                        : g,
                );
                const targetGoal = updatedGoals.find((g) => g.id === input.goalId);
                if (targetGoal) {
                    updateGoalAmount(targetGoal.id, targetGoal.currentAmount);
                }
            }

            set({ transactions: synced, goals: updatedGoals });
        },

        updateTransaction: (id, input) => {
            const {
                transactions,
                monthlyBudget,
                recurringPayments,
                firstMonth,
                creditCards,
            } = get();
            const existing = transactions.find((t) => t.id === id);
            if (!existing || existing.isRollover) return;

            const txDate = input.date || existing.date;
            let firstStatementMonth: string | undefined;
            let installments: number | undefined;

            if (input.creditCardId) {
                const card = creditCards.find((c) => c.id === input.creditCardId);
                installments = Math.max(1, input.installments || 1);
                if (card) {
                    firstStatementMonth = calculateFirstStatementMonth(
                        txDate,
                        card.cutoffDay,
                        card.paymentDay,
                    );
                }
            }

            const updated: Transaction = {
                ...existing,
                type: input.type,
                amount: input.amount,
                note: input.note,
                date: txDate,
                category: input.category,
                creditCardId: input.creditCardId,
                installments,
                firstStatementMonth,
            };

            updateTransactionInDb({
                id: updated.id,
                type: updated.type,
                amount: updated.amount,
                category: updated.category,
                goalId: updated.goalId,
                note: updated.note,
                creditCardId: updated.creditCardId,
                installments: updated.installments,
                firstStatementMonth: updated.firstStatementMonth,
            });

            const nextTxs = transactions
                .map((t) => (t.id === id ? updated : t))
                .sort(
                    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
                );
            const synced = syncRollovers(
                nextTxs,
                monthlyBudget,
                recurringPayments,
                firstMonth,
            );
            set({ transactions: synced });
        },

        deleteTransaction: (id) => {
            const {
                transactions,
                goals,
                monthlyBudget,
                recurringPayments,
                firstMonth,
            } = get();
            const target = transactions.find((t) => t.id === id);
            if (!target || target.isRollover) return;

            let updatedGoals = goals;
            if (target.type === "goal_contribution" && target.goalId) {
                updatedGoals = goals.map((g) =>
                    g.id === target.goalId
                        ? {
                            ...g,
                            currentAmount: Math.max(0, g.currentAmount - target.amount),
                        }
                        : g,
                );
                const goal = updatedGoals.find((g) => g.id === target.goalId);
                if (goal) {
                    updateGoalAmount(goal.id, goal.currentAmount);
                }
            }

            deleteTransactionFromDb(id);
            const nextTxs = transactions.filter((t) => t.id !== id);
            const synced = syncRollovers(
                nextTxs,
                monthlyBudget,
                recurringPayments,
                firstMonth,
            );
            set({ transactions: synced, goals: updatedGoals });
        },

        addGoal: (goal) => {
            const newGoal: Goal = {
                id: Date.now().toString(),
                createdAt: new Date().toISOString(),
                ...goal,
            };
            insertGoal(newGoal);
            set({ goals: [newGoal, ...get().goals] });
        },

        updateGoal: (id, data) => {
            const updatedGoals = get().goals.map((g) =>
                g.id === id ? { ...g, ...data } : g,
            );
            const goal = updatedGoals.find((g) => g.id === id);
            if (goal) {
                updateGoalDetailsInDb(
                    id,
                    goal.title,
                    goal.targetAmount,
                    goal.color,
                    goal.estimatedMonths,
                );
                if (data.currentAmount !== undefined) {
                    updateGoalAmount(id, goal.currentAmount);
                }
            }
            set({ goals: updatedGoals });
        },

        deleteGoal: (id) => {
            deleteGoalFromDb(id);
            set({ goals: get().goals.filter((g) => g.id !== id) });
        },

        contributeToGoal: (goalId, amount) => {
            const {
                goals,
                transactions,
                monthlyBudget,
                recurringPayments,
                firstMonth,
                selectedMonth,
            } = get();
            const goal = goals.find((g) => g.id === goalId);
            if (!goal || amount <= 0) return;

            const updatedAmount = goal.currentAmount + amount;
            const updatedGoals = goals.map((g) =>
                g.id === goalId ? { ...g, currentAmount: updatedAmount } : g,
            );
            updateGoalAmount(goalId, updatedAmount);

            const txDate =
                selectedMonth === getCurrentMonthKey()
                    ? new Date().toISOString()
                    : `${selectedMonth}-15T12:00:00.000Z`;

            const newTx: Transaction = {
                id: Date.now().toString(),
                type: "goal_contribution",
                amount,
                note: `Abono: ${goal.title}`,
                date: txDate,
                goalId,
            };

            insertTransaction(newTx);

            const nextTxs = [newTx, ...transactions].sort(
                (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
            );
            const synced = syncRollovers(
                nextTxs,
                monthlyBudget,
                recurringPayments,
                firstMonth,
            );
            set({ goals: updatedGoals, transactions: synced });
        },

        addRecurringPayment: (item) => {
            const newItem: RecurringPayment = {
                id: Date.now().toString(),
                title: item.title,
                amount: item.amount,
                category: item.category || "bills",
                dueDay: item.dueDay,
                createdAt: new Date().toISOString(),
            };
            insertRecurringPayment(newItem);

            const nextRecurring = [...get().recurringPayments, newItem];
            const {
                transactions,
                monthlyBudget,
                firstMonth,
                notificationsEnabled,
                creditCards,
                isPro,
            } = get();
            const synced = syncRollovers(
                transactions,
                monthlyBudget,
                nextRecurring,
                firstMonth,
            );
            set({ recurringPayments: nextRecurring, transactions: synced });
            syncAllPaymentNotifications(
                notificationsEnabled,
                nextRecurring,
                creditCards,
                isPro,
            );
        },

        updateRecurringPayment: (id, data) => {
            const nextRecurring = get().recurringPayments.map((r) =>
                r.id === id ? { ...r, ...data } : r,
            );
            const item = nextRecurring.find((r) => r.id === id);
            if (item) {
                updateRecurringPaymentInDb(
                    id,
                    item.title,
                    item.amount,
                    item.category || "bills",
                    item.dueDay,
                );
            }
            const {
                transactions,
                monthlyBudget,
                firstMonth,
                notificationsEnabled,
                creditCards,
                isPro,
            } = get();
            const synced = syncRollovers(
                transactions,
                monthlyBudget,
                nextRecurring,
                firstMonth,
            );
            set({ recurringPayments: nextRecurring, transactions: synced });
            syncAllPaymentNotifications(
                notificationsEnabled,
                nextRecurring,
                creditCards,
                isPro,
            );
        },

        deleteRecurringPayment: (id) => {
            deleteRecurringPaymentFromDb(id);
            const nextRecurring = get().recurringPayments.filter((r) => r.id !== id);
            const {
                transactions,
                monthlyBudget,
                firstMonth,
                notificationsEnabled,
                creditCards,
                isPro,
            } = get();
            const synced = syncRollovers(
                transactions,
                monthlyBudget,
                nextRecurring,
                firstMonth,
            );
            set({ recurringPayments: nextRecurring, transactions: synced });
            syncAllPaymentNotifications(
                notificationsEnabled,
                nextRecurring,
                creditCards,
                isPro,
            );
        },

        toggleRecurringPaid: (recurringId) => {
            const {
                recurringPayments,
                transactions,
                selectedMonth,
                monthlyBudget,
                firstMonth,
            } = get();
            const item = recurringPayments.find((r) => r.id === recurringId);
            if (!item) return;

            const existingTx = transactions.find(
                (tx) =>
                    tx.recurringId === recurringId &&
                    getMonthKeyFromISO(tx.date) === selectedMonth,
            );

            let nextTxs: Transaction[];
            if (existingTx) {
                deleteTransactionFromDb(existingTx.id);
                nextTxs = transactions.filter((t) => t.id !== existingTx.id);
            } else {
                const txDate =
                    selectedMonth === getCurrentMonthKey()
                        ? new Date().toISOString()
                        : `${selectedMonth}-15T12:00:00.000Z`;
                const newTx: Transaction = {
                    id: Date.now().toString(),
                    type: "expense",
                    amount: item.amount,
                    note: item.title,
                    date: txDate,
                    category: (item.category as CategoryId) || "bills",
                    recurringId: item.id,
                };
                insertTransaction(newTx);
                nextTxs = [newTx, ...transactions].sort(
                    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
                );
            }

            const synced = syncRollovers(
                nextTxs,
                monthlyBudget,
                recurringPayments,
                firstMonth,
            );
            set({ transactions: synced });
        },

        addCreditCard: (card) => {
            const newCard: CreditCard = {
                id: Date.now().toString(),
                createdAt: new Date().toISOString(),
                ...card,
            };
            insertCreditCard(newCard);
            const nextCards = [newCard, ...get().creditCards];
            set({ creditCards: nextCards });
            const { notificationsEnabled, recurringPayments, isPro } = get();
            syncAllPaymentNotifications(
                notificationsEnabled,
                recurringPayments,
                nextCards,
                isPro,
            );
        },

        updateCreditCard: (id, data) => {
            const nextCards = get().creditCards.map((c) =>
                c.id === id ? { ...c, ...data } : c,
            );
            const card = nextCards.find((c) => c.id === id);
            if (card) {
                updateCreditCardInDb(card);
            }
            set({ creditCards: nextCards });
            const { notificationsEnabled, recurringPayments, isPro } = get();
            syncAllPaymentNotifications(
                notificationsEnabled,
                recurringPayments,
                nextCards,
                isPro,
            );
        },

        deleteCreditCard: (id) => {
            deleteCreditCardFromDb(id);
            const nextCards = get().creditCards.filter((c) => c.id !== id);
            set({ creditCards: nextCards });
            const { notificationsEnabled, recurringPayments, isPro } = get();
            syncAllPaymentNotifications(
                notificationsEnabled,
                recurringPayments,
                nextCards,
                isPro,
            );
        },

        toggleCardStatementPaid: (cardId) => {
            const {
                selectedMonth,
                transactions,
                monthlyBudget,
                recurringPayments,
                firstMonth,
            } = get();
            const statements = get().getCardStatementsForMonth(selectedMonth);
            const summary = statements.find((s) => s.card.id === cardId);
            if (!summary) {
                return {
                    becameNegative: false,
                    newBalance: get().getRemainingBalance(selectedMonth),
                };
            }

            const existingPayment = transactions.find(
                (tx) =>
                    tx.isStatementPayment &&
                    tx.creditCardId === cardId &&
                    getMonthKeyFromISO(tx.date) === selectedMonth,
            );

            let nextTxs: Transaction[];
            let markedPaid = false;

            if (existingPayment) {
                deleteTransactionFromDb(existingPayment.id);
                nextTxs = transactions.filter((t) => t.id !== existingPayment.id);
            } else {
                if (summary.totalDue <= 0) {
                    return {
                        becameNegative: false,
                        newBalance: get().getRemainingBalance(selectedMonth),
                    };
                }
                const txDate =
                    selectedMonth === getCurrentMonthKey()
                        ? new Date().toISOString()
                        : `${selectedMonth}-15T12:00:00.000Z`;
                const paymentTx: Transaction = {
                    id: Date.now().toString(),
                    type: "expense",
                    amount: Math.round(summary.totalDue),
                    note: `Extracto ${summary.card.name}`,
                    date: txDate,
                    category: "bills",
                    creditCardId: cardId,
                    isStatementPayment: true,
                };
                insertTransaction(paymentTx);
                nextTxs = [paymentTx, ...transactions].sort(
                    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
                );
                markedPaid = true;
            }

            const synced = syncRollovers(
                nextTxs,
                monthlyBudget,
                recurringPayments,
                firstMonth,
            );
            set({ transactions: synced });

            const newBalance = computeMonthBalance(
                selectedMonth,
                synced,
                monthlyBudget,
                recurringPayments,
            );
            return {
                becameNegative: markedPaid && newBalance < 0,
                newBalance,
            };
        },

        getSelectedMonthTransactions: () => {
            const { transactions, selectedMonth } = get();
            return transactions.filter(
                (tx) => getMonthKeyFromISO(tx.date) === selectedMonth,
            );
        },

        getPendingRecurringTotal: () => {
            const { recurringPayments, transactions, selectedMonth } = get();
            const monthTxs = transactions.filter(
                (tx) => getMonthKeyFromISO(tx.date) === selectedMonth,
            );
            return recurringPayments
                .filter((r) => !monthTxs.some((tx) => tx.recurringId === r.id))
                .reduce((acc, r) => acc + r.amount, 0);
        },

        getRemainingBalance: (monthKey) => {
            const { selectedMonth, transactions, monthlyBudget, recurringPayments } =
                get();
            const targetMonth = monthKey || selectedMonth;
            return computeMonthBalance(
                targetMonth,
                transactions,
                monthlyBudget,
                recurringPayments,
            );
        },

        getDailyAllowance: () => {
            const { selectedMonth } = get();
            const remaining = get().getRemainingBalance(selectedMonth);
            if (remaining <= 0) return 0;

            const [yearStr, monthStr] = selectedMonth.split("-");
            const year = parseInt(yearStr, 10);
            const month = parseInt(monthStr, 10);
            const daysInMonth = new Date(year, month, 0).getDate();

            if (selectedMonth !== getCurrentMonthKey()) {
                return Math.floor(remaining / daysInMonth);
            }

            const today = new Date().getDate();
            const remainingDays = Math.max(1, daysInMonth - today + 1);
            return Math.floor(remaining / remainingDays);
        },

        getCardStatementsForMonth: (monthKey) => {
            const { creditCards, transactions, selectedMonth } = get();
            const targetMonth = monthKey || selectedMonth;

            return creditCards.map((card) => {
                const activePurchases: CardStatementSummary["activePurchases"] = [];
                let installmentsTotal = 0;

                transactions.forEach((tx) => {
                    if (
                        tx.creditCardId === card.id &&
                        !tx.isStatementPayment &&
                        tx.firstStatementMonth
                    ) {
                        const totalInst = Math.max(1, tx.installments || 1);
                        const diff = monthsDiff(tx.firstStatementMonth, targetMonth);
                        if (diff >= 0 && diff < totalInst) {
                            const monthlyAmount = tx.amount / totalInst;
                            installmentsTotal += monthlyAmount;
                            activePurchases.push({
                                transaction: tx,
                                currentInstallment: diff + 1,
                                totalInstallments: totalInst,
                                monthlyAmount,
                            });
                        }
                    }
                });

                const managementFee = card.managementFee || 0;
                const insurance = card.insurance || 0;
                const totalDue = Math.round(
                    installmentsTotal + managementFee + insurance,
                );

                const isPaid = transactions.some(
                    (tx) =>
                        tx.isStatementPayment &&
                        tx.creditCardId === card.id &&
                        getMonthKeyFromISO(tx.date) === targetMonth,
                );

                return {
                    card,
                    monthKey: targetMonth,
                    installmentsTotal: Math.round(installmentsTotal),
                    managementFee,
                    insurance,
                    totalDue,
                    isPaid,
                    activePurchases,
                };
            });
        },

        getPendingCardsTotal: (monthKey) => {
            const { isPro } = get();
            if (!isPro) return 0;
            const statements = get().getCardStatementsForMonth(monthKey);
            return statements
                .filter((s) => !s.isPaid)
                .reduce((acc, s) => acc + s.totalDue, 0);
        },
    };
});