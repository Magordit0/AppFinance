import React, { useMemo } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  BarChart3,
  Lock,
  TrendingUp,
  TrendingDown,
  Lightbulb,
  PiggyBank,
  Repeat,
} from "lucide-react-native";
import {
  useFinanceStore,
  getCurrentMonthKey,
  addMonthsToKey,
  getMonthKeyFromISO,
} from "../store/useFinanceStore";
import { CategoryId } from "../types/finance";
import {
  formatMoney,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

const CATEGORY_COLORS: Record<CategoryId, string> = {
  food: "#FF9500",
  cravings: "#FF2D55",
  transport: "#007AFF",
  outings: "#AF52DE",
  bills: "#5856D6",
  other: "#8E8E93",
};

export const StatsScreen: React.FC = () => {
  const colors = useAppColors();
  const { t, lang } = useTranslation();

  const isPro = useFinanceStore((s) => s.isPro);
  const currency = useFinanceStore((s) => s.currency);
  const transactions = useFinanceStore((s) => s.transactions);
  const monthlyBudget = useFinanceStore((s) => s.monthlyBudget);
  const firstMonth = useFinanceStore((s) => s.firstMonth);
  const recurringPayments = useFinanceStore((s) => s.recurringPayments);
  const getPendingCardsTotal = useFinanceStore((s) => s.getPendingCardsTotal);

  const analytics = useMemo(() => {
    const currentMonth = getCurrentMonthKey();
    const monthsList: string[] = [];

    for (let i = 11; i >= 0; i--) {
      const candidate = addMonthsToKey(currentMonth, -i);
      if (candidate >= firstMonth && candidate <= currentMonth) {
        monthsList.push(candidate);
      }
    }
    if (monthsList.length === 0) monthsList.push(currentMonth);

    const monthSeries = monthsList.map((mKey) => {
      const mTxs = transactions.filter(
        (tx) => getMonthKeyFromISO(tx.date) === mKey && !tx.isRollover,
      );

      const extraIncome = mTxs
        .filter((tx) => tx.type === "income")
        .reduce((acc, tx) => acc + tx.amount, 0);

      const expenses = mTxs
        .filter(
          (tx) =>
            tx.type === "expense" &&
            (!tx.creditCardId || tx.isStatementPayment),
        )
        .reduce((acc, tx) => acc + tx.amount, 0);

      const savings = mTxs
        .filter((tx) => tx.type === "goal_contribution")
        .reduce((acc, tx) => acc + tx.amount, 0);

      const totalIncome = monthlyBudget + extraIncome;
      const [y, m] = mKey.split("-").map(Number);
      const shortLabel = new Date(y, m - 1, 1)
        .toLocaleDateString(lang, { month: "short" })
        .replace(".", "");

      return {
        monthKey: mKey,
        label: shortLabel.charAt(0).toUpperCase() + shortLabel.slice(1),
        income: totalIncome,
        expenses,
        savings,
      };
    });

    const count = monthSeries.length;
    const totalIncomeAll = monthSeries.reduce((a, b) => a + b.income, 0);
    const totalExpensesAll = monthSeries.reduce((a, b) => a + b.expenses, 0);
    const totalSavedAll = monthSeries.reduce((a, b) => a + b.savings, 0);

    const avgIncome = count > 0 ? totalIncomeAll / count : 0;
    const avgExpense = count > 0 ? totalExpensesAll / count : 0;
    const netSurplus = Math.max(0, totalIncomeAll - totalExpensesAll);
    const savingsRate =
      totalIncomeAll > 0
        ? Math.round(((netSurplus + totalSavedAll) / totalIncomeAll) * 100)
        : 0;

    const validMonthsSet = new Set(monthsList);
    const categoryTotals: Record<CategoryId, number> = {
      food: 0,
      cravings: 0,
      transport: 0,
      outings: 0,
      bills: 0,
      other: 0,
    };

    transactions.forEach((tx) => {
      const mKey = getMonthKeyFromISO(tx.date);
      if (
        validMonthsSet.has(mKey) &&
        tx.type === "expense" &&
        !tx.isRollover &&
        !tx.isStatementPayment
      ) {
        const cat: CategoryId = tx.category || "other";
        categoryTotals[cat] += tx.amount;
      }
    });

    const totalCategorized = Object.values(categoryTotals).reduce(
      (a, b) => a + b,
      0,
    );

    const topCategories = (Object.keys(categoryTotals) as CategoryId[])
      .map((cat) => ({
        category: cat,
        total: categoryTotals[cat],
        monthlyAvg: categoryTotals[cat] / count,
        pct:
          totalCategorized > 0
            ? Math.round((categoryTotals[cat] / totalCategorized) * 100)
            : 0,
      }))
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total);

    const fixedRecurringTotal = recurringPayments.reduce(
      (a, r) => a + r.amount,
      0,
    );
    const fixedLoadPct =
      avgIncome > 0
        ? Math.round(
            ((fixedRecurringTotal + getPendingCardsTotal(currentMonth)) /
              avgIncome) *
              100,
          )
        : 0;

    const tips: string[] = [];

    if (savingsRate < 15 && avgIncome > 0) {
      tips.push(
        t("statsTipLowSavings", {
          rate: savingsRate,
          amount: formatMoney(avgIncome * 0.15, currency),
        }),
      );
    } else if (savingsRate >= 20) {
      tips.push(t("statsTipHighSavings", { rate: savingsRate }));
    }

    const discretionary = topCategories.find((c) =>
      ["cravings", "outings", "food"].includes(c.category),
    );
    if (discretionary && discretionary.monthlyAvg > 0) {
      const potentialSave = discretionary.monthlyAvg * 0.15;
      tips.push(
        t("statsTipDiscretionary", {
          category: t(`cat_${discretionary.category}`),
          monthly: formatMoney(potentialSave, currency),
          yearly: formatMoney(potentialSave * 12, currency),
        }),
      );
    }

    if (fixedLoadPct > 55) {
      tips.push(t("statsTipHighFixed", { pct: fixedLoadPct }));
    }

    if (count >= 2) {
      const last = monthSeries[count - 1];
      const prev = monthSeries[count - 2];
      if (prev.expenses > 0 && last.expenses > prev.expenses * 1.15) {
        const diffPct = Math.round(
          ((last.expenses - prev.expenses) / prev.expenses) * 100,
        );
        tips.push(
          t("statsTipExpenseSpike", {
            pct: diffPct,
            current: formatMoney(last.expenses, currency),
            prev: formatMoney(prev.expenses, currency),
          }),
        );
      }
    }

    if (tips.length === 0 && totalCategorized > 0) {
      tips.push(t("statsTipBalanced"));
    }

    const maxBarValue = Math.max(
      1,
      ...monthSeries.map((m) => Math.max(m.income, m.expenses)),
    );

    return {
      monthsCount: count,
      monthSeries,
      maxBarValue,
      avgIncome,
      avgExpense,
      savingsRate,
      fixedLoadPct,
      topCategories,
      tips,
      hasData: totalIncomeAll > 0 || totalCategorized > 0,
    };
  }, [
    transactions,
    monthlyBudget,
    firstMonth,
    recurringPayments,
    getPendingCardsTotal,
    currency,
    lang,
    t,
  ]);

  if (!isPro) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.bg }]}
        edges={["top"]}
      >
        <View style={styles.lockedWrapper}>
          <View
            style={[styles.lockBadge, { backgroundColor: colors.primarySoft }]}
          >
            <Lock size={30} color={colors.primary} />
          </View>
          <Text style={[styles.lockedTitle, { color: colors.text }]}>
            {t("statsLockedTitle")}
          </Text>
          <Text style={[styles.lockedDesc, { color: colors.textSecondary }]}>
            {t("statsLockedDesc")}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
          {t("statsSubtitle")}
        </Text>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t("statsTitle")}
        </Text>

        <View
          style={[styles.periodChip, { backgroundColor: colors.primarySoft }]}
        >
          <BarChart3 size={15} color={colors.primary} />
          <Text style={[styles.periodChipText, { color: colors.primary }]}>
            {analytics.monthsCount === 1
              ? t("statsPeriodSingle")
              : t("statsPeriodBadge", { n: analytics.monthsCount })}
          </Text>
        </View>

        {!analytics.hasData ? (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={{ color: colors.textSecondary, textAlign: "center" }}>
              {t("noDataStats")}
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, { backgroundColor: colors.card }]}>
                <PiggyBank size={18} color={colors.success} />
                <Text
                  style={[styles.kpiLabel, { color: colors.textSecondary }]}
                >
                  {t("savingsRate")}
                </Text>
                <Text
                  style={[
                    styles.kpiValue,
                    {
                      color:
                        analytics.savingsRate >= 15
                          ? colors.success
                          : colors.warning,
                    },
                  ]}
                >
                  {analytics.savingsRate}%
                </Text>
              </View>

              <View style={[styles.kpiCard, { backgroundColor: colors.card }]}>
                <Repeat size={18} color={colors.primary} />
                <Text
                  style={[styles.kpiLabel, { color: colors.textSecondary }]}
                >
                  {t("fixedCommitments")}
                </Text>
                <Text style={[styles.kpiValue, { color: colors.text }]}>
                  {analytics.fixedLoadPct}%
                </Text>
              </View>

              <View style={[styles.kpiCard, { backgroundColor: colors.card }]}>
                <TrendingUp size={18} color={colors.success} />
                <Text
                  style={[styles.kpiLabel, { color: colors.textSecondary }]}
                >
                  {t("avgMonthlyIncome")}
                </Text>
                <Text
                  style={[styles.kpiValueSm, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {formatMoney(analytics.avgIncome, currency)}
                </Text>
              </View>

              <View style={[styles.kpiCard, { backgroundColor: colors.card }]}>
                <TrendingDown size={18} color={colors.danger} />
                <Text
                  style={[styles.kpiLabel, { color: colors.textSecondary }]}
                >
                  {t("avgMonthlyExpense")}
                </Text>
                <Text
                  style={[styles.kpiValueSm, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {formatMoney(analytics.avgExpense, currency)}
                </Text>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("cashflowTitle")}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.barsContainer}>
                  {analytics.monthSeries.map((m) => {
                    const incHeight = Math.max(
                      6,
                      Math.round((m.income / analytics.maxBarValue) * 110),
                    );
                    const expHeight = Math.max(
                      6,
                      Math.round((m.expenses / analytics.maxBarValue) * 110),
                    );
                    return (
                      <View key={m.monthKey} style={styles.barGroup}>
                        <View style={styles.barPair}>
                          <View
                            style={[
                              styles.bar,
                              {
                                height: incHeight,
                                backgroundColor: colors.success,
                              },
                            ]}
                          />
                          <View
                            style={[
                              styles.bar,
                              {
                                height: expHeight,
                                backgroundColor: colors.danger,
                              },
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.barLabel,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {m.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </View>

            {analytics.topCategories.length > 0 && (
              <View style={[styles.card, { backgroundColor: colors.card }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t("topCategoriesTitle")}
                </Text>
                {analytics.topCategories.map((item) => {
                  const catColor = CATEGORY_COLORS[item.category];
                  return (
                    <View key={item.category} style={styles.catRow}>
                      <View style={styles.catHeader}>
                        <Text style={[styles.catName, { color: colors.text }]}>
                          {t(`cat_${item.category}`)} ({item.pct}%)
                        </Text>
                        <Text
                          style={[
                            styles.catAmount,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {t("statsPerMonth", {
                            amount: formatMoney(item.monthlyAvg, currency),
                          })}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.progressBg,
                          { backgroundColor: colors.cardSecondary },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.max(4, item.pct)}%`,
                              backgroundColor: catColor,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <View style={styles.tipsHeader}>
                <Lightbulb size={18} color={colors.warning} />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: colors.text, marginBottom: 0 },
                  ]}
                >
                  {t("insightsTitle")}
                </Text>
              </View>
              {analytics.tips.map((tip, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.tipBox,
                    { backgroundColor: colors.cardSecondary },
                  ]}
                >
                  <Text style={[styles.tipText, { color: colors.text }]}>
                    {tip}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  periodChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 18,
  },
  periodChipText: { fontSize: 13, fontWeight: "700" },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  kpiCard: {
    width: "48%",
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  kpiLabel: { fontSize: 12, fontWeight: "600", marginTop: 8 },
  kpiValue: { fontSize: 24, fontWeight: "800", marginTop: 2 },
  kpiValueSm: { fontSize: 18, fontWeight: "800", marginTop: 4 },
  card: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 17, fontWeight: "700", marginBottom: 14 },
  barsContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 140,
    gap: 14,
    paddingTop: 10,
  },
  barGroup: { alignItems: "center", minWidth: 36 },
  barPair: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
  bar: { width: 10, borderRadius: 5 },
  barLabel: { fontSize: 11, fontWeight: "600", marginTop: 6 },
  catRow: { marginBottom: 12 },
  catHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  catName: { fontSize: 14, fontWeight: "600" },
  catAmount: { fontSize: 13, fontWeight: "600" },
  progressBg: { height: 8, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 4 },
  tipsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  tipBox: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  tipText: { fontSize: 13, lineHeight: 19, fontWeight: "500" },
  lockedWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  lockBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  lockedTitle: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },
  lockedDesc: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
});
