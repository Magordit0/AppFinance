import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Plus,
  Wallet,
  Target,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  CalendarClock,
  AlertTriangle,
  CreditCard as CardIcon,
} from "lucide-react-native";
import { AddRecurringModal } from "../components/AddRecurringModal";
import { Goal, RecurringPayment, Transaction } from "../types/finance";
import { useFinanceStore, getCurrentMonthKey } from "../store/useFinanceStore";
import { AddTransactionModal } from "../components/AddTransactionModal";
import { AddGoalModal } from "../components/AddGoalModal";
import { HistoryModal } from "../components/HistoryModal";
import { GoalContributionModal } from "../components/GoalContributionModal";
import {
  formatMoney,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

export const HomeScreen: React.FC = () => {
  const monthlyBudget = useFinanceStore((state) => state.monthlyBudget);
  const goals = useFinanceStore((state) => state.goals);
  const creditCards = useFinanceStore((state) => state.creditCards);
  const isPro = useFinanceStore((state) => state.isPro);
  const setMonthlyBudget = useFinanceStore((state) => state.setMonthlyBudget);
  const deleteTransaction = useFinanceStore((state) => state.deleteTransaction);
  const deleteGoal = useFinanceStore((state) => state.deleteGoal);
  const getRemainingBalance = useFinanceStore(
    (state) => state.getRemainingBalance,
  );
  const getDailyAllowance = useFinanceStore((state) => state.getDailyAllowance);
  const getPendingCardsTotal = useFinanceStore(
    (state) => state.getPendingCardsTotal,
  );
  const selectedMonth = useFinanceStore((state) => state.selectedMonth);
  const firstMonth = useFinanceStore((state) => state.firstMonth);
  const changeMonth = useFinanceStore((state) => state.changeMonth);
  const getSelectedMonthTransactions = useFinanceStore(
    (state) => state.getSelectedMonthTransactions,
  );
  const recurringPayments = useFinanceStore((state) => state.recurringPayments);
  const deleteRecurringPayment = useFinanceStore(
    (state) => state.deleteRecurringPayment,
  );
  const toggleRecurringPaid = useFinanceStore(
    (state) => state.toggleRecurringPaid,
  );
  const pendingRecurringTotal = useFinanceStore((state) =>
    state.getPendingRecurringTotal(),
  );

  const colors = useAppColors();
  const { t, lang } = useTranslation();
  const currency = useFinanceStore((state) => state.currency);

  const [recurringModalVisible, setRecurringModalVisible] =
    useState<boolean>(false);
  const [editingRecurring, setEditingRecurring] =
    useState<RecurringPayment | null>(null);
  const [isBudgetModalVisible, setIsBudgetModalVisible] =
    useState<boolean>(false);
  const [budgetInput, setBudgetInput] = useState<string>("");
  const [txModalVisible, setTxModalVisible] = useState<boolean>(false);
  const [goalModalVisible, setGoalModalVisible] = useState<boolean>(false);
  const [historyModalVisible, setHistoryModalVisible] =
    useState<boolean>(false);
  const [contributingGoal, setContributingGoal] = useState<Goal | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const remainingBalance = getRemainingBalance();
  const dailyAllowance = getDailyAllowance();
  const monthTransactions = getSelectedMonthTransactions();
  const pendingCardsTotal = getPendingCardsTotal();
  const isCurrentMonth = selectedMonth === getCurrentMonthKey();
  const isFirstMonth = selectedMonth <= firstMonth;
  const remainingDaysInMonth = (() => {
    const [yearStr, monthStr] = selectedMonth.split("-");
    const daysInMonth = new Date(
      parseInt(yearStr, 10),
      parseInt(monthStr, 10),
      0,
    ).getDate();
    if (!isCurrentMonth) return daysInMonth;
    return Math.max(1, daysInMonth - new Date().getDate() + 1);
  })();

  const cardsAlertActive =
    isPro && pendingCardsTotal > 0 && remainingBalance < pendingCardsTotal;

  const formattedMonthLabel = (() => {
    const [yearStr, monthStr] = selectedMonth.split("-");
    const date = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, 1);
    const raw = date.toLocaleDateString(lang, {
      month: "long",
      year: "numeric",
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  })();

  const formatCurrency = (val: number) => formatMoney(val, currency);

  const handleSaveBudget = (): void => {
    const cleanDigits = budgetInput.replace(/\D/g, "");
    const parsedAmount = parseFloat(cleanDigits);
    if (!isNaN(parsedAmount) && parsedAmount >= 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMonthlyBudget(parsedAmount);
      setBudgetInput("");
      setIsBudgetModalVisible(false);
    }
  };

  const handleBudgetInputChange = (text: string): void => {
    const digitsOnly = text.replace(/\D/g, "");
    if (!digitsOnly) {
      setBudgetInput("");
      return;
    }
    setBudgetInput(parseInt(digitsOnly, 10).toLocaleString(lang));
  };

  const handleTransactionPress = (tx: Transaction): void => {
    Haptics.selectionAsync();
    if (tx.isRollover) {
      Alert.alert(t("homeRolloverTitle"), t("homeRolloverDesc"));
      return;
    }
    if (tx.isStatementPayment) {
      Alert.alert(t("homeStatementTxTitle"), t("homeStatementTxDesc"));
      return;
    }
    if (tx.type === "goal_contribution") {
      Alert.alert(t("homeGoalTxTitle"), t("homeGoalTxDesc"));
      return;
    }
    if (tx.recurringId) {
      Alert.alert(t("homeRecurringTxTitle"), t("homeRecurringTxDesc"));
      return;
    }
    setEditingTx(tx);
    setTxModalVisible(true);
  };

  const confirmDeleteGoal = (id: string, title: string): void => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(
      t("homeDeleteGoalTitle"),
      t("homeDeleteGoalConfirm", { title }),
      [
        { text: t("commonCancel"), style: "cancel" },
        {
          text: t("commonDelete"),
          style: "destructive",
          onPress: () => {
            deleteGoal(id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ],
    );
  };

  const confirmDeleteRecurring = (id: string, title: string): void => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(
      t("homeDeleteRecurringTitle"),
      t("homeDeleteRecurringConfirm", { title }),
      [
        { text: t("commonCancel"), style: "cancel" },
        {
          text: t("commonDelete"),
          style: "destructive",
          onPress: () => {
            deleteRecurringPayment(id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ],
    );
  };

  const confirmDeleteTransaction = (tx: Transaction, label: string): void => {
    if (tx.isRollover) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(t("homeDeleteTxTitle"), t("homeDeleteTxConfirm", { label }), [
      { text: t("commonCancel"), style: "cancel" },
      {
        text: t("commonDelete"),
        style: "destructive",
        onPress: () => {
          deleteTransaction(tx.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Encabezado con Selector de Mes */}
        <View style={styles.header}>
          <View>
            <Text
              style={[styles.headerSubtitle, { color: colors.textSecondary }]}
            >
              {t("homeSummaryTitle")}
            </Text>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {t("homeAppTitle")}
            </Text>
          </View>

          <View
            style={[styles.monthSelector, { backgroundColor: colors.card }]}
          >
            <TouchableOpacity
              style={[
                styles.monthArrowBtn,
                isFirstMonth && styles.monthArrowDisabled,
              ]}
              disabled={isFirstMonth}
              onPress={() => {
                Haptics.selectionAsync();
                changeMonth(-1);
              }}
            >
              <ChevronLeft
                size={18}
                color={isFirstMonth ? colors.textSecondary : colors.primary}
              />
            </TouchableOpacity>

            <Text style={[styles.monthLabel, { color: colors.text }]}>
              {formattedMonthLabel}
            </Text>

            <TouchableOpacity
              style={[
                styles.monthArrowBtn,
                isCurrentMonth && styles.monthArrowDisabled,
              ]}
              disabled={isCurrentMonth}
              onPress={() => {
                Haptics.selectionAsync();
                changeMonth(1);
              }}
            >
              <ChevronRight
                size={18}
                color={isCurrentMonth ? colors.textSecondary : colors.primary}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Tarjeta Principal: Saldo Libre Diario y Mensual */}
        <View style={[styles.mainCard, { backgroundColor: colors.card }]}>
          <View style={styles.cardTopRow}>
            <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>
              {isCurrentMonth
                ? t("homeAvailableToday")
                : t("homeAvailableClosed")}
            </Text>
            <TouchableOpacity
              style={[
                styles.budgetBadge,
                { backgroundColor: colors.primarySoft },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setBudgetInput(
                  monthlyBudget > 0 ? monthlyBudget.toLocaleString(lang) : "",
                );
                setIsBudgetModalVisible(true);
              }}
            >
              <Wallet size={14} color={colors.primary} />
              <Text style={[styles.budgetBadgeText, { color: colors.primary }]}>
                {monthlyBudget > 0
                  ? t("homeBasePrefix", {
                      amount: formatCurrency(monthlyBudget),
                    })
                  : t("homeDefineBase")}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.dailyAmount, { color: colors.text }]}>
            {formatCurrency(dailyAllowance)}
          </Text>

          {isCurrentMonth && (
            <Text
              style={[
                styles.daysRemainingText,
                { color: colors.textSecondary },
              ]}
            >
              {remainingDaysInMonth === 1
                ? t("homeDailyLimitOne")
                : t("homeDailyLimitMany", { n: remainingDaysInMonth })}
            </Text>
          )}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.cardBottomRow}>
            <Text
              style={[styles.remainingLabel, { color: colors.textSecondary }]}
            >
              {t("homeRemainingMonth")}
            </Text>
            <Text
              style={[
                styles.remainingValue,
                {
                  color: remainingBalance < 0 ? colors.danger : colors.success,
                },
              ]}
            >
              {formatCurrency(remainingBalance)}
            </Text>
          </View>

          {remainingBalance < 0 && (
            <View
              style={[
                styles.alertDangerBox,
                {
                  backgroundColor: colors.isDark ? "#FF453A22" : "#FFE5E5",
                },
              ]}
            >
              <AlertTriangle size={16} color={colors.danger} />
              <Text style={[styles.alertDangerText, { color: colors.danger }]}>
                {t("homeNegativeAlert")}
              </Text>
            </View>
          )}

          {remainingBalance >= 0 && cardsAlertActive && (
            <View
              style={[
                styles.alertWarnBox,
                {
                  backgroundColor: colors.isDark ? "#FF9F0A22" : "#FFF4E5",
                },
              ]}
            >
              <AlertTriangle size={16} color={colors.warning} />
              <Text
                style={[
                  styles.alertWarnText,
                  { color: colors.isDark ? colors.warning : "#B25E00" },
                ]}
              >
                {t("homeCardsAlert", {
                  amount: formatCurrency(pendingCardsTotal),
                })}
              </Text>
            </View>
          )}
        </View>

        {/* Sección de Metas de Ahorro */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t("homeGoalsTitle")}
          </Text>
          <TouchableOpacity
            style={[
              styles.budgetBadge,
              { backgroundColor: colors.primarySoft },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setEditingGoal(null);
              setGoalModalVisible(true);
            }}
          >
            <Target size={14} color={colors.primary} />
            <Text style={[styles.budgetBadgeText, { color: colors.primary }]}>
              + {t("commonNew")}
            </Text>
          </TouchableOpacity>
        </View>

        {goals.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t("homeGoalsEmpty")}
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.goalsRow}
          >
            {goals.map((goal) => {
              const goalColor = goal.color || colors.primary;
              const progress = Math.min(
                (goal.currentAmount / goal.targetAmount) * 100,
                100,
              );
              const remainingGoal = Math.max(
                0,
                goal.targetAmount - goal.currentAmount,
              );
              const monthlyQuota =
                goal.estimatedMonths && goal.estimatedMonths > 0
                  ? Math.ceil(remainingGoal / goal.estimatedMonths)
                  : 0;

              return (
                <TouchableOpacity
                  key={goal.id}
                  style={[
                    styles.goalCard,
                    {
                      backgroundColor: colors.card,
                      borderTopWidth: 4,
                      borderTopColor: goalColor,
                    },
                  ]}
                  activeOpacity={0.85}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setEditingGoal(goal);
                    setGoalModalVisible(true);
                  }}
                  onLongPress={() => confirmDeleteGoal(goal.id, goal.title)}
                >
                  <Text
                    style={[styles.goalTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {goal.title}
                  </Text>
                  <Text style={[styles.goalAmount, { color: goalColor }]}>
                    {formatCurrency(goal.currentAmount)}
                  </Text>
                  <Text
                    style={[styles.goalTarget, { color: colors.textSecondary }]}
                  >
                    {t("homeGoalTargetOf", {
                      amount: formatCurrency(goal.targetAmount),
                    })}
                  </Text>

                  {monthlyQuota > 0 && remainingGoal > 0 && (
                    <Text
                      style={[
                        styles.goalQuotaText,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {t("homeGoalQuota", {
                        amount: formatCurrency(monthlyQuota),
                        m: goal.estimatedMonths || 1,
                      })}
                    </Text>
                  )}

                  <View
                    style={[
                      styles.progressBarBg,
                      { backgroundColor: colors.cardSecondary },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressBarFill,
                        {
                          width: `${progress}%`,
                          backgroundColor: goalColor,
                        },
                      ]}
                    />
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.goalContributeBtn,
                      { backgroundColor: `${goalColor}20` },
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setContributingGoal(goal);
                    }}
                  >
                    <Text
                      style={[styles.goalContributeText, { color: goalColor }]}
                    >
                      {t("homeGoalContributeBtn")}
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Sección de Pagos Recurrentes del Mes */}
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("homeRecurringTitle")}
            </Text>
            <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
              {t("homeRecurringHint")}
            </Text>
            {pendingRecurringTotal > 0 && (
              <Text style={[styles.txDate, { color: colors.textSecondary }]}>
                {t("homeRecurringPending", {
                  amount: formatCurrency(pendingRecurringTotal),
                })}
              </Text>
            )}
          </View>
          <TouchableOpacity
            style={[
              styles.budgetBadge,
              { backgroundColor: colors.primarySoft },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setEditingRecurring(null);
              setRecurringModalVisible(true);
            }}
          >
            <CalendarClock size={14} color={colors.primary} />
            <Text style={[styles.budgetBadgeText, { color: colors.primary }]}>
              {t("homeRecurringNewBtn")}
            </Text>
          </TouchableOpacity>
        </View>

        {recurringPayments.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t("homeRecurringEmpty")}
            </Text>
          </View>
        ) : (
          <View
            style={[styles.recurringList, { backgroundColor: colors.card }]}
          >
            {recurringPayments.map((item) => {
              const isPaid = monthTransactions.some(
                (tx) => tx.recurringId === item.id,
              );
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.recurringRow,
                    { borderBottomColor: colors.border },
                  ]}
                  activeOpacity={0.75}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setEditingRecurring(item);
                    setRecurringModalVisible(true);
                  }}
                  onLongPress={() =>
                    confirmDeleteRecurring(item.id, item.title)
                  }
                >
                  <TouchableOpacity
                    style={styles.checkBtn}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      toggleRecurringPaid(item.id);
                    }}
                  >
                    {isPaid ? (
                      <CheckCircle2 size={24} color={colors.success} />
                    ) : (
                      <Circle size={24} color={colors.textSecondary} />
                    )}
                  </TouchableOpacity>

                  <View style={styles.txInfo}>
                    <Text
                      style={[
                        styles.txTitle,
                        { color: colors.text },
                        isPaid && {
                          textDecorationLine: "line-through",
                          color: colors.textSecondary,
                        },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[styles.txDate, { color: colors.textSecondary }]}
                    >
                      {isPaid
                        ? t("homeRecurringPaidMonth")
                        : item.dueDay
                          ? t("homeRecurringDueDay", { day: item.dueDay })
                          : t("homeRecurringReserved")}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.txAmount,
                      {
                        color: isPaid ? colors.textSecondary : colors.text,
                      },
                    ]}
                  >
                    {formatCurrency(item.amount)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Sección de Últimos Movimientos */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t("homeRecentTx")}
          </Text>
          <TouchableOpacity
            style={[
              styles.budgetBadge,
              { backgroundColor: colors.primarySoft },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setHistoryModalVisible(true);
            }}
          >
            <Text style={[styles.budgetBadgeText, { color: colors.primary }]}>
              {t("homeViewAll")}
            </Text>
          </TouchableOpacity>
        </View>

        {monthTransactions.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t("homeTxEmpty")}
            </Text>
          </View>
        ) : (
          <View
            style={[styles.transactionsList, { backgroundColor: colors.card }]}
          >
            {monthTransactions.slice(0, 10).map((tx) => {
              const isIncome = tx.type === "income";
              const isCardPurchase =
                Boolean(tx.creditCardId) && !tx.isStatementPayment;
              const linkedCard = tx.creditCardId
                ? creditCards.find((c) => c.id === tx.creditCardId)
                : undefined;

              const txLabel =
                tx.note ||
                (tx.type === "goal_contribution"
                  ? t("homeTxGoalLabel")
                  : isIncome
                    ? t("homeTxIncomeLabel")
                    : t("homeTxExpenseLabel"));

              const formattedDate = new Date(tx.date).toLocaleDateString(lang, {
                day: "numeric",
                month: "short",
              });

              return (
                <TouchableOpacity
                  key={tx.id}
                  style={[styles.txRow, { borderBottomColor: colors.border }]}
                  activeOpacity={0.7}
                  onPress={() => handleTransactionPress(tx)}
                  onLongPress={() => confirmDeleteTransaction(tx, txLabel)}
                >
                  <View
                    style={[
                      styles.txIconContainer,
                      {
                        backgroundColor: isIncome
                          ? colors.isDark
                            ? "#30D15822"
                            : "#E8F8EE"
                          : isCardPurchase
                            ? colors.primarySoft
                            : colors.cardSecondary,
                      },
                    ]}
                  >
                    {isIncome ? (
                      <ArrowDownLeft size={20} color={colors.success} />
                    ) : isCardPurchase ? (
                      <CardIcon size={20} color={colors.primary} />
                    ) : (
                      <ArrowUpRight size={20} color={colors.text} />
                    )}
                  </View>
                  <View style={styles.txInfo}>
                    <Text style={[styles.txTitle, { color: colors.text }]}>
                      {txLabel}
                    </Text>
                    <Text
                      style={[styles.txDate, { color: colors.textSecondary }]}
                    >
                      {formattedDate}
                      {isCardPurchase && linkedCard
                        ? ` · ${linkedCard.name} (${tx.installments || 1}x)`
                        : ""}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.txAmount,
                      {
                        color: isIncome
                          ? colors.success
                          : isCardPurchase
                            ? colors.primary
                            : colors.text,
                      },
                    ]}
                  >
                    {isIncome ? "+" : isCardPurchase ? "" : "-"}
                    {formatCurrency(tx.amount)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Botón Flotante Principal (+) */}
      <TouchableOpacity
        style={[
          styles.fab,
          { backgroundColor: colors.primary, shadowColor: colors.primary },
        ]}
        activeOpacity={0.85}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setEditingTx(null);
          setTxModalVisible(true);
        }}
      >
        <Plus size={28} color="#FFFFFF" strokeWidth={2.5} />
      </TouchableOpacity>

      {/* Modal para configurar el Presupuesto Base Mensual */}
      <Modal visible={isBudgetModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t("homeBudgetModalTitle")}
            </Text>
            <Text
              style={[styles.modalSubtitle, { color: colors.textSecondary }]}
            >
              {t("homeBudgetModalSub")}
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.cardSecondary,
                  color: colors.text,
                },
              ]}
              keyboardType="numeric"
              placeholder={t("homeBudgetPlaceholder")}
              placeholderTextColor={colors.textSecondary}
              value={budgetInput}
              onChangeText={handleBudgetInputChange}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  { backgroundColor: colors.cardSecondary },
                ]}
                onPress={() => setIsBudgetModalVisible(false)}
              >
                <Text
                  style={[
                    styles.modalBtnCancelText,
                    { color: colors.textSecondary },
                  ]}
                >
                  {t("commonCancel")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveBudget}
              >
                <Text style={styles.modalBtnSaveText}>{t("commonSave")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <AddTransactionModal
        visible={txModalVisible}
        transactionToEdit={editingTx}
        mode={editingTx?.creditCardId ? "card" : "cash"}
        onClose={() => {
          setTxModalVisible(false);
          setEditingTx(null);
        }}
      />
      <AddGoalModal
        visible={goalModalVisible}
        goalToEdit={editingGoal}
        onClose={() => {
          setGoalModalVisible(false);
          setEditingGoal(null);
        }}
      />
      <HistoryModal
        visible={historyModalVisible}
        onClose={() => setHistoryModalVisible(false)}
      />
      <AddRecurringModal
        visible={recurringModalVisible}
        recurringToEdit={editingRecurring}
        onClose={() => {
          setRecurringModalVisible(false);
          setEditingRecurring(null);
        }}
      />
      <GoalContributionModal
        visible={contributingGoal !== null}
        goal={contributingGoal}
        onClose={() => setContributingGoal(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  goalQuotaText: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 4,
  },
  goalContributeBtn: {
    marginTop: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
  },
  goalContributeText: { fontSize: 12, fontWeight: "700" },
  recurringList: {
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 24,
  },
  recurringRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  checkBtn: { paddingRight: 12, paddingVertical: 2 },
  monthSelector: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingHorizontal: 6,
    paddingVertical: 6,
    marginTop: 12,
    alignSelf: "flex-start",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  dailyAmount: {
    fontSize: 42,
    fontWeight: "800",
    letterSpacing: -1,
    marginVertical: 4,
  },
  daysRemainingText: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
  monthArrowBtn: { padding: 6, borderRadius: 10 },
  monthArrowDisabled: { opacity: 0.4 },
  monthLabel: {
    fontSize: 14,
    fontWeight: "700",
    paddingHorizontal: 10,
  },
  scrollContent: { padding: 20, paddingBottom: 100 },
  header: { marginBottom: 20 },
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
  },
  mainCard: {
    borderRadius: 24,
    padding: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
    marginBottom: 26,
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  cardLabel: { fontSize: 15, fontWeight: "500" },
  budgetBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 5,
  },
  budgetBadgeText: { fontSize: 12, fontWeight: "600" },
  divider: { height: 1, marginVertical: 14 },
  cardBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  remainingLabel: { fontSize: 14, fontWeight: "500" },
  remainingValue: { fontSize: 16, fontWeight: "700" },
  alertDangerBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 12,
    marginTop: 12,
  },
  alertDangerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
  },
  sectionHint: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  alertWarnBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 12,
    marginTop: 12,
  },
  alertWarnText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 19, fontWeight: "700" },
  goalsRow: { marginBottom: 24 },
  goalCard: {
    borderRadius: 20,
    padding: 16,
    width: 165,
    marginRight: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  goalTitle: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 8,
  },
  goalAmount: { fontSize: 18, fontWeight: "700" },
  goalTarget: { fontSize: 12, marginBottom: 12 },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: { height: "100%", borderRadius: 3 },
  emptyCard: {
    borderRadius: 18,
    padding: 20,
    alignItems: "center",
    marginBottom: 24,
  },
  emptyText: { fontSize: 14, textAlign: "center" },
  transactionsList: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  txIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  txInfo: { flex: 1 },
  txTitle: { fontSize: 15, fontWeight: "600" },
  txDate: { fontSize: 12, marginTop: 2 },
  txAmount: { fontSize: 16, fontWeight: "700" },
  fab: {
    position: "absolute",
    right: 22,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: { borderRadius: 24, padding: 24 },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 6,
  },
  modalSubtitle: { fontSize: 14, marginBottom: 16 },
  modalInput: {
    borderRadius: 14,
    padding: 14,
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 20,
  },
  modalButtons: { flexDirection: "row", gap: 12 },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  modalBtnCancelText: { fontSize: 16, fontWeight: "600" },
  modalBtnSaveText: { fontSize: 16, fontWeight: "600", color: "#FFFFFF" },
});
