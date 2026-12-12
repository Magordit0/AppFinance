import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import * as Haptics from "expo-haptics";
import { X, AlertCircle, Target } from "lucide-react-native";
import { useFinanceStore } from "../store/useFinanceStore";
import { Goal } from "../types/finance";
import {
  ALL_CURRENCIES,
  formatMoney,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

interface Props {
  visible: boolean;
  goal: Goal | null;
  onClose: () => void;
}

export const GoalContributionModal: React.FC<Props> = ({
  visible,
  goal,
  onClose,
}) => {
  const colors = useAppColors();
  const { t, lang } = useTranslation();

  const addTransaction = useFinanceStore((state) => state.addTransaction);
  const getRemainingBalance = useFinanceStore(
    (state) => state.getRemainingBalance,
  );
  const currency = useFinanceStore((state) => state.currency);

  const currencySymbol =
    ALL_CURRENCIES.find((c) => c.code === currency)?.symbol || "$";

  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (visible) {
      setAmount("");
      setNote("");
    }
  }, [visible, goal]);

  if (!goal) return null;

  const handleAmountChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, "");
    if (!digitsOnly) {
      setAmount("");
      return;
    }
    setAmount(parseInt(digitsOnly, 10).toLocaleString(lang));
  };

  const numericAmount = parseFloat(amount.replace(/\D/g, "")) || 0;
  const remainingBalance = Math.max(0, getRemainingBalance());
  const remainingGoal = Math.max(0, goal.targetAmount - goal.currentAmount);
  const monthlyQuota =
    goal.estimatedMonths && goal.estimatedMonths > 0
      ? Math.ceil(remainingGoal / goal.estimatedMonths)
      : 0;

  const exceedsBalance = numericAmount > remainingBalance;
  const isValid = numericAmount > 0 && !exceedsBalance;

  const handleSave = () => {
    if (!isValid) return;

    addTransaction({
      type: "goal_contribution",
      amount: numericAmount,
      goalId: goal.id,
      note: note.trim() || t("modalContribFallback", { title: goal.title }),
    });

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onClose();
  };

  const goalColor = goal.color || colors.primary;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={[styles.container, { backgroundColor: colors.bg }]}
      >
        <View
          style={[
            styles.header,
            { backgroundColor: colors.card, borderBottomColor: colors.border },
          ]}
        >
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {t("modalContribTitle")}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.goalSummaryCard,
              {
                backgroundColor: colors.card,
                borderLeftColor: goalColor,
              },
            ]}
          >
            <View style={styles.goalHeaderRow}>
              <Target size={18} color={goalColor} />
              <Text style={[styles.goalName, { color: colors.text }]}>
                {goal.title}
              </Text>
            </View>
            <Text
              style={[styles.goalProgressText, { color: colors.textSecondary }]}
            >
              {t("modalContribProgress", {
                current: formatMoney(goal.currentAmount, currency),
                target: formatMoney(goal.targetAmount, currency),
              })}
            </Text>
          </View>

          <View style={styles.amountContainer}>
            <Text
              style={[styles.currencySymbol, { color: colors.textSecondary }]}
            >
              {currencySymbol}
            </Text>
            <TextInput
              style={[
                styles.amountInput,
                { color: colors.text },
                amount.length > 10
                  ? { fontSize: 34 }
                  : amount.length > 7
                    ? { fontSize: 40 }
                    : null,
              ]}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
              maxLength={15}
              autoFocus
              value={amount}
              onChangeText={handleAmountChange}
            />
          </View>

          {monthlyQuota > 0 && monthlyQuota <= remainingBalance && (
            <TouchableOpacity
              style={[
                styles.quickChip,
                {
                  borderColor: goalColor,
                  backgroundColor: `${goalColor}18`,
                },
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                setAmount(monthlyQuota.toLocaleString(lang));
              }}
            >
              <Text style={[styles.quickChipText, { color: goalColor }]}>
                {t("modalContribQuickChip", {
                  amount: formatMoney(monthlyQuota, currency),
                })}
              </Text>
            </TouchableOpacity>
          )}

          <View
            style={[
              styles.balanceBanner,
              {
                backgroundColor: exceedsBalance
                  ? colors.isDark
                    ? "#FF453A22"
                    : "#FFE5E5"
                  : colors.cardSecondary,
              },
            ]}
          >
            {exceedsBalance && <AlertCircle size={16} color={colors.danger} />}
            <Text
              style={[
                styles.balanceBannerText,
                {
                  color: exceedsBalance ? colors.danger : colors.textSecondary,
                },
              ]}
            >
              {exceedsBalance
                ? t("modalTxExceedsCash", {
                    amount: formatMoney(remainingBalance, currency),
                  })
                : t("modalTxAvailableCash", {
                    amount: formatMoney(remainingBalance, currency),
                  })}
            </Text>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            {t("modalTxNoteLabel")}
          </Text>
          <TextInput
            style={[
              styles.noteInput,
              { backgroundColor: colors.card, color: colors.text },
            ]}
            placeholder={t("modalContribNotePlaceholder")}
            placeholderTextColor={colors.textSecondary}
            value={note}
            onChangeText={setNote}
          />

          <TouchableOpacity
            style={[
              styles.saveBtn,
              { backgroundColor: goalColor },
              !isValid && styles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            disabled={!isValid}
          >
            <Text style={styles.saveBtnText}>
              {t("modalContribConfirmBtn")}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  closeBtn: { padding: 4 },
  scrollContent: { padding: 20, paddingBottom: 48 },
  goalSummaryCard: {
    borderRadius: 14,
    padding: 14,
    borderLeftWidth: 4,
    marginBottom: 20,
  },
  goalHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  goalName: { fontSize: 16, fontWeight: "700" },
  goalProgressText: { fontSize: 13, fontWeight: "500" },
  amountContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    paddingHorizontal: 12,
  },
  currencySymbol: { fontSize: 32, fontWeight: "700", marginRight: 4 },
  amountInput: {
    fontSize: 48,
    fontWeight: "800",
    minWidth: 80,
    maxWidth: "88%",
    flexShrink: 1,
    textAlign: "center",
  },
  quickChip: {
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 14,
  },
  quickChipText: { fontSize: 13, fontWeight: "700" },
  balanceBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 18,
  },
  balanceBannerText: { fontSize: 13, fontWeight: "600" },
  sectionLabel: { fontSize: 14, fontWeight: "600", marginBottom: 8 },
  noteInput: {
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    marginBottom: 20,
  },
  saveBtn: { paddingVertical: 16, borderRadius: 14, alignItems: "center" },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
});
