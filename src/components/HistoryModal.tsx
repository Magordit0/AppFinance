import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { X, ArrowDownLeft, ArrowUpRight, PieChart } from "lucide-react-native";
import { useFinanceStore } from "../store/useFinanceStore";
import { AddTransactionModal } from "./AddTransactionModal";
import { CategoryId, Transaction } from "../types/finance";
import {
  formatMoney,
  TranslationKey,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

interface HistoryModalProps {
  visible: boolean;
  onClose: () => void;
}

type FilterType = "all" | "expense" | "income" | "goal_contribution";

const CATEGORY_META: Record<
  CategoryId,
  { labelKey: TranslationKey; color: string }
> = {
  food: { labelKey: "cat_food", color: "#FF9500" },
  cravings: { labelKey: "cat_cravings", color: "#FF2D55" },
  transport: { labelKey: "cat_transport", color: "#007AFF" },
  outings: { labelKey: "cat_outings", color: "#AF52DE" },
  bills: { labelKey: "cat_bills", color: "#5856D6" },
  other: { labelKey: "cat_other", color: "#8E8E93" },
};

export const HistoryModal: React.FC<HistoryModalProps> = ({
  visible,
  onClose,
}) => {
  const colors = useAppColors();
  const { t, lang } = useTranslation();

  const transactions = useFinanceStore((state) => state.transactions);
  const selectedMonth = useFinanceStore((state) => state.selectedMonth);
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction);
  const currency = useFinanceStore((state) => state.currency);

  const [filter, setFilter] = useState<FilterType>("all");
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const formatCurrency = (value: number): string =>
    formatMoney(value, currency);

  const monthLabel = useMemo(() => {
    const [yearStr, monthStr] = selectedMonth.split("-");
    const date = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, 1);
    const raw = date.toLocaleDateString(lang, {
      month: "long",
      year: "numeric",
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [selectedMonth, lang]);

  const monthTransactions = useMemo(() => {
    const [yearStr, monthStr] = selectedMonth.split("-");
    const targetYear = parseInt(yearStr, 10);
    const targetMonth = parseInt(monthStr, 10) - 1;

    return transactions.filter((tx) => {
      const d = new Date(tx.date);
      return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
    });
  }, [transactions, selectedMonth]);

  const categorySummary = useMemo(() => {
    const monthlyExpenses = monthTransactions.filter(
      (tx) => tx.type === "expense",
    );

    const totalSpent = monthlyExpenses.reduce((sum, tx) => sum + tx.amount, 0);
    if (totalSpent === 0) return { totalSpent: 0, items: [] };

    const grouped: Record<string, number> = {};
    monthlyExpenses.forEach((tx) => {
      const key = tx.category || "other";
      grouped[key] = (grouped[key] || 0) + tx.amount;
    });

    const items = Object.entries(grouped)
      .map(([catKey, amount]) => {
        const meta = CATEGORY_META[catKey as CategoryId] || CATEGORY_META.other;
        return {
          key: catKey,
          label: t(meta.labelKey),
          color: meta.color,
          amount,
          percentage: (amount / totalSpent) * 100,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    return { totalSpent, items };
  }, [monthTransactions, t]);

  const filteredTransactions = useMemo(() => {
    if (filter === "all") return monthTransactions;
    return monthTransactions.filter((tx) => tx.type === filter);
  }, [monthTransactions, filter]);

  const confirmDelete = (id: string, label: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(t("homeDeleteTxTitle"), t("homeDeleteTxConfirm", { label }), [
      { text: t("commonCancel"), style: "cancel" },
      {
        text: t("commonDelete"),
        style: "destructive",
        onPress: () => {
          deleteTransaction(id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
        <View
          style={[
            styles.header,
            { backgroundColor: colors.card, borderBottomColor: colors.border },
          ]}
        >
          <View>
            <Text
              style={[styles.headerSubtitle, { color: colors.textSecondary }]}
            >
              {monthLabel}
            </Text>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {t("modalHistoryTitle")}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.closeBtn, { backgroundColor: colors.cardSecondary }]}
            onPress={onClose}
          >
            <X size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            <View style={styles.summaryHeader}>
              <PieChart size={18} color={colors.primary} />
              <Text style={[styles.summaryTitle, { color: colors.text }]}>
                {t("modalHistoryCatTitle")}
              </Text>
            </View>

            {categorySummary.items.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t("modalHistoryNoExpenses", {
                  month: monthLabel.toLowerCase(),
                })}
              </Text>
            ) : (
              <>
                <Text
                  style={[
                    styles.totalSpentText,
                    { color: colors.textSecondary },
                  ]}
                >
                  {t("modalHistoryTotalSpent", {
                    amount: formatCurrency(categorySummary.totalSpent),
                  })}
                </Text>
                {categorySummary.items.map((item) => (
                  <View key={item.key} style={styles.catRow}>
                    <View style={styles.catLabelRow}>
                      <View style={styles.catNameGroup}>
                        <View
                          style={[
                            styles.catDot,
                            { backgroundColor: item.color },
                          ]}
                        />
                        <Text style={[styles.catName, { color: colors.text }]}>
                          {item.label}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.catAmount,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {formatCurrency(item.amount)} (
                        {Math.round(item.percentage)}%)
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.barBg,
                        { backgroundColor: colors.cardSecondary },
                      ]}
                    >
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${item.percentage}%`,
                            backgroundColor: item.color,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterRow}
          >
            {[
              { id: "all", label: t("modalHistoryFilterAll") },
              { id: "expense", label: t("modalHistoryFilterExpenses") },
              { id: "income", label: t("modalHistoryFilterIncomes") },
              { id: "goal_contribution", label: t("modalHistoryFilterGoals") },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[
                    styles.filterChip,
                    { backgroundColor: colors.card },
                    active && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setFilter(tab.id as FilterType);
                  }}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { color: colors.text },
                      active && { color: "#FFFFFF" },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {filteredTransactions.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t("modalHistoryEmptyFilter", {
                  month: monthLabel.toLowerCase(),
                })}
              </Text>
            </View>
          ) : (
            <View style={[styles.listCard, { backgroundColor: colors.card }]}>
              {filteredTransactions.map((tx) => {
                const isIncome = tx.type === "income";
                const txLabel =
                  tx.note ||
                  (tx.type === "goal_contribution"
                    ? t("homeTxGoalLabel")
                    : t("modalHistoryTxFallback"));

                return (
                  <TouchableOpacity
                    key={tx.id}
                    style={[styles.txRow, { borderBottomColor: colors.border }]}
                    activeOpacity={0.7}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setEditingTx(tx);
                    }}
                    onLongPress={() => confirmDelete(tx.id, txLabel)}
                  >
                    <View
                      style={[
                        styles.txIcon,
                        {
                          backgroundColor: isIncome
                            ? colors.isDark
                              ? "#30D15822"
                              : "#E8F8EE"
                            : colors.cardSecondary,
                        },
                      ]}
                    >
                      {isIncome ? (
                        <ArrowDownLeft size={18} color={colors.success} />
                      ) : (
                        <ArrowUpRight size={18} color={colors.text} />
                      )}
                    </View>
                    <View style={styles.txInfo}>
                      <Text style={[styles.txTitle, { color: colors.text }]}>
                        {txLabel}
                      </Text>
                      <Text
                        style={[styles.txDate, { color: colors.textSecondary }]}
                      >
                        {new Date(tx.date).toLocaleDateString(lang, {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.txAmount,
                        { color: isIncome ? colors.success : colors.text },
                      ]}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(tx.amount)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ScrollView>

        <AddTransactionModal
          visible={editingTx !== null}
          transactionToEdit={editingTx}
          onClose={() => setEditingTx(null)}
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: { padding: 20, paddingBottom: 40 },
  summaryCard: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  summaryTitle: { fontSize: 16, fontWeight: "700" },
  totalSpentText: { fontSize: 13, marginBottom: 14, fontWeight: "500" },
  catRow: { marginBottom: 12 },
  catLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  catNameGroup: { flexDirection: "row", alignItems: "center", gap: 8 },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  catName: { fontSize: 14, fontWeight: "600" },
  catAmount: { fontSize: 13, fontWeight: "600" },
  barBg: { height: 8, borderRadius: 4, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 4 },
  filterRow: { flexDirection: "row", marginBottom: 14 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  filterText: { fontSize: 13, fontWeight: "600" },
  listCard: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  txInfo: { flex: 1 },
  txTitle: { fontSize: 15, fontWeight: "600" },
  txDate: { fontSize: 12, marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: "700" },
  emptyCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
  },
  emptyText: { fontSize: 14, textAlign: "center" },
});
