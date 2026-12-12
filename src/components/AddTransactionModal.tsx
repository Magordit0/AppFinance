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
import {
  Utensils,
  Cookie,
  Car,
  Sparkles,
  Receipt,
  CircleDollarSign,
  X,
  AlertCircle,
} from "lucide-react-native";
import { useFinanceStore } from "../store/useFinanceStore";
import { CategoryId, Transaction } from "../types/finance";
import {
  ALL_CURRENCIES,
  formatMoney,
  TranslationKey,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

interface Props {
  visible: boolean;
  onClose: () => void;
  transactionToEdit?: Transaction | null;
  mode?: "cash" | "card";
}

const CATEGORIES: {
  id: CategoryId;
  labelKey: TranslationKey;
  icon: any;
  color: string;
}[] = [
  { id: "food", labelKey: "cat_food", icon: Utensils, color: "#FF9500" },
  { id: "cravings", labelKey: "cat_cravings", icon: Cookie, color: "#FF2D55" },
  { id: "transport", labelKey: "cat_transport", icon: Car, color: "#007AFF" },
  { id: "outings", labelKey: "cat_outings", icon: Sparkles, color: "#AF52DE" },
  { id: "bills", labelKey: "cat_bills", icon: Receipt, color: "#5856D6" },
  {
    id: "other",
    labelKey: "cat_other",
    icon: CircleDollarSign,
    color: "#8E8E93",
  },
];

const QUICK_INSTALLMENTS = [1, 2, 3, 6, 12, 24];

export const AddTransactionModal: React.FC<Props> = ({
  visible,
  onClose,
  transactionToEdit,
  mode = "cash",
}) => {
  const colors = useAppColors();
  const { t, lang } = useTranslation();

  const addTransaction = useFinanceStore((state) => state.addTransaction);
  const updateTransaction = useFinanceStore((state) => state.updateTransaction);
  const getRemainingBalance = useFinanceStore(
    (state) => state.getRemainingBalance,
  );
  const getPendingCardsTotal = useFinanceStore(
    (state) => state.getPendingCardsTotal,
  );
  const creditCards = useFinanceStore((state) => state.creditCards);
  const currency = useFinanceStore((state) => state.currency);

  const currencySymbol =
    ALL_CURRENCIES.find((c) => c.code === currency)?.symbol || "$";

  const isCardMode = mode === "card";

  const [type, setType] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<CategoryId>("food");
  const [note, setNote] = useState("");
  const [selectedCardId, setSelectedCardId] = useState<string>("");
  const [installmentsInput, setInstallmentsInput] = useState<string>("1");

  useEffect(() => {
    if (visible && transactionToEdit) {
      setType(
        !isCardMode && transactionToEdit.type === "income"
          ? "income"
          : "expense",
      );
      setAmount(Math.round(transactionToEdit.amount).toLocaleString(lang));
      setCategory(transactionToEdit.category || "food");
      setNote(transactionToEdit.note || "");
      setSelectedCardId(
        transactionToEdit.creditCardId || creditCards[0]?.id || "",
      );
      setInstallmentsInput(String(transactionToEdit.installments || 1));
    } else if (visible && !transactionToEdit) {
      setType("expense");
      setAmount("");
      setCategory("food");
      setNote("");
      setSelectedCardId(creditCards[0]?.id || "");
      setInstallmentsInput("1");
    }
  }, [visible, transactionToEdit, creditCards, isCardMode, lang]);

  const handleAmountChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, "");
    if (!digitsOnly) {
      setAmount("");
      return;
    }
    setAmount(parseInt(digitsOnly, 10).toLocaleString(lang));
  };

  const numericAmount = parseFloat(amount.replace(/\D/g, "")) || 0;
  const parsedInstallments = Math.max(
    1,
    parseInt(installmentsInput.replace(/\D/g, ""), 10) || 1,
  );

  const remainingBalance = getRemainingBalance();
  const pendingCards = getPendingCardsTotal();

  const maxAllowedCashExpense =
    remainingBalance +
    (transactionToEdit &&
    transactionToEdit.type !== "income" &&
    !transactionToEdit.creditCardId
      ? transactionToEdit.amount
      : 0);

  const exceedsCashBalance =
    !isCardMode &&
    type === "expense" &&
    numericAmount > Math.max(0, maxAllowedCashExpense);

  const monthlyInstallmentValue =
    numericAmount > 0 ? Math.round(numericAmount / parsedInstallments) : 0;

  const cardExceedsSafetyBuffer =
    isCardMode &&
    numericAmount > 0 &&
    remainingBalance < pendingCards + monthlyInstallmentValue;

  const isValid =
    numericAmount > 0 &&
    !exceedsCashBalance &&
    (!isCardMode || Boolean(selectedCardId));

  const handleSave = () => {
    if (!isValid) return;

    const effectiveType = isCardMode ? "expense" : type;
    const catItem = CATEGORIES.find((c) => c.id === category);

    const payload = {
      type: effectiveType,
      amount: numericAmount,
      category: effectiveType === "expense" ? category : undefined,
      goalId: undefined,
      creditCardId: isCardMode ? selectedCardId : undefined,
      installments: isCardMode ? parsedInstallments : undefined,
      note:
        note.trim() ||
        (effectiveType === "income"
          ? t("modalTxExtraIncomeFallback")
          : catItem
            ? t(catItem.labelKey)
            : t("modalTxExpense")),
    };

    if (transactionToEdit) {
      updateTransaction(transactionToEdit.id, payload);
    } else {
      addTransaction(payload);
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onClose();
  };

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
            {isCardMode
              ? transactionToEdit
                ? t("modalTxCardEditTitle")
                : t("modalTxCardNewTitle")
              : transactionToEdit
                ? t("modalTxEditTitle")
                : t("modalTxNewTitle")}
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
          {!isCardMode && (
            <View
              style={[
                styles.segmentContainer,
                { backgroundColor: colors.cardSecondary },
              ]}
            >
              {[
                { id: "expense", label: t("modalTxExpense") },
                { id: "income", label: t("modalTxIncome") },
              ].map((tab) => {
                const active = type === tab.id;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    style={[
                      styles.segmentBtn,
                      active && { backgroundColor: colors.card },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setType(tab.id as "expense" | "income");
                    }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: colors.textSecondary },
                        active && { color: colors.text, fontWeight: "700" },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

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
                amount.length > 12
                  ? { fontSize: 30 }
                  : amount.length > 9
                    ? { fontSize: 36 }
                    : amount.length > 7
                      ? { fontSize: 42 }
                      : null,
              ]}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
              maxLength={15}
              autoFocus={!transactionToEdit}
              value={amount}
              onChangeText={handleAmountChange}
            />
          </View>

          {!isCardMode && type === "expense" && (
            <View
              style={[
                styles.balanceBanner,
                {
                  backgroundColor: exceedsCashBalance
                    ? colors.isDark
                      ? "#FF453A22"
                      : "#FFE5E5"
                    : colors.cardSecondary,
                },
              ]}
            >
              {exceedsCashBalance && (
                <AlertCircle size={16} color={colors.danger} />
              )}
              <Text
                style={[
                  styles.balanceBannerText,
                  {
                    color: exceedsCashBalance
                      ? colors.danger
                      : colors.textSecondary,
                  },
                ]}
              >
                {exceedsCashBalance
                  ? t("modalTxExceedsCash", {
                      amount: formatMoney(
                        Math.max(0, maxAllowedCashExpense),
                        currency,
                      ),
                    })
                  : t("modalTxAvailableCash", {
                      amount: formatMoney(
                        Math.max(0, maxAllowedCashExpense),
                        currency,
                      ),
                    })}
              </Text>
            </View>
          )}

          {isCardMode && (
            <View
              style={[
                styles.balanceBanner,
                {
                  backgroundColor: cardExceedsSafetyBuffer
                    ? colors.isDark
                      ? "#FF9F0A22"
                      : "#FFF4E5"
                    : colors.primarySoft,
                },
              ]}
            >
              <AlertCircle
                size={16}
                color={
                  cardExceedsSafetyBuffer ? colors.warning : colors.primary
                }
              />
              <Text
                style={[
                  styles.balanceBannerText,
                  {
                    color: cardExceedsSafetyBuffer
                      ? colors.isDark
                        ? colors.warning
                        : "#B25E00"
                      : colors.primary,
                  },
                ]}
              >
                {cardExceedsSafetyBuffer
                  ? t("modalTxCardWarn", {
                      amount: formatMoney(monthlyInstallmentValue, currency),
                    })
                  : t("modalTxCardInfo", {
                      amount: formatMoney(monthlyInstallmentValue, currency),
                    })}
              </Text>
            </View>
          )}

          {isCardMode && (
            <View style={styles.section}>
              <Text
                style={[styles.sectionLabel, { color: colors.textSecondary }]}
              >
                {t("modalTxSelectCard")}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 14 }}
              >
                {creditCards.map((card) => {
                  const selected = selectedCardId === card.id;
                  return (
                    <TouchableOpacity
                      key={card.id}
                      style={[
                        styles.cardPill,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                        },
                        selected && {
                          backgroundColor: card.color,
                          borderColor: card.color,
                        },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setSelectedCardId(card.id);
                      }}
                    >
                      <Text
                        style={[
                          styles.cardPillText,
                          { color: colors.text },
                          selected && { color: "#FFFFFF" },
                        ]}
                      >
                        {card.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text
                style={[styles.sectionLabel, { color: colors.textSecondary }]}
              >
                {t("modalTxInstallmentsLabel")}
              </Text>
              <View style={styles.installmentsRow}>
                {QUICK_INSTALLMENTS.map((q) => {
                  const active = parsedInstallments === q;
                  return (
                    <TouchableOpacity
                      key={q}
                      style={[
                        styles.instChip,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                        },
                        active && {
                          backgroundColor: colors.primary,
                          borderColor: colors.primary,
                        },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setInstallmentsInput(String(q));
                      }}
                    >
                      <Text
                        style={[
                          styles.instChipText,
                          { color: colors.text },
                          active && { color: "#FFFFFF" },
                        ]}
                      >
                        {q === 1 ? t("modalTxOneInstallment") : `${q}x`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <TextInput
                  style={[
                    styles.instCustomInput,
                    {
                      backgroundColor: colors.card,
                      color: colors.text,
                      borderColor: colors.border,
                    },
                  ]}
                  keyboardType="numeric"
                  maxLength={2}
                  value={installmentsInput}
                  onChangeText={(txt) =>
                    setInstallmentsInput(txt.replace(/\D/g, ""))
                  }
                />
              </View>
            </View>
          )}

          {(isCardMode || type === "expense") && (
            <View style={styles.section}>
              <Text
                style={[styles.sectionLabel, { color: colors.textSecondary }]}
              >
                {t("modalRecCategoryLabel")}
              </Text>
              <View style={styles.grid}>
                {CATEGORIES.map((item) => {
                  const Icon = item.icon;
                  const isSelected = category === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.catCard,
                        { backgroundColor: colors.card },
                        isSelected && {
                          borderColor: item.color,
                          backgroundColor: `${item.color}18`,
                        },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setCategory(item.id);
                      }}
                    >
                      <Icon
                        size={24}
                        color={isSelected ? item.color : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.catLabel,
                          { color: colors.text },
                          isSelected && {
                            color: item.color,
                            fontWeight: "600",
                          },
                        ]}
                      >
                        {t(item.labelKey)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <Text
              style={[styles.sectionLabel, { color: colors.textSecondary }]}
            >
              {t("modalTxNoteLabel")}
            </Text>
            <TextInput
              style={[
                styles.noteInput,
                { backgroundColor: colors.card, color: colors.text },
              ]}
              placeholder={
                !isCardMode && type === "income"
                  ? t("modalTxNoteIncomePlaceholder")
                  : t("modalTxNoteExpensePlaceholder")
              }
              placeholderTextColor={colors.textSecondary}
              value={note}
              onChangeText={setNote}
            />
          </View>

          <TouchableOpacity
            style={[
              styles.saveBtn,
              { backgroundColor: colors.primary },
              !isValid && styles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            disabled={!isValid}
          >
            <Text style={styles.saveBtnText}>
              {transactionToEdit
                ? t("modalTxSaveChanges")
                : isCardMode
                  ? t("modalTxSaveCard")
                  : type === "income"
                    ? t("modalTxSaveIncome")
                    : t("modalTxSaveExpense")}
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
  segmentContainer: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    borderRadius: 9,
  },
  segmentText: { fontSize: 14, fontWeight: "600" },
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
  balanceBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 20,
  },
  balanceBannerText: { fontSize: 13, fontWeight: "600", flexShrink: 1 },
  section: { marginBottom: 20 },
  sectionLabel: { fontSize: 14, fontWeight: "600", marginBottom: 10 },
  cardPill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    marginRight: 8,
    borderWidth: 1.5,
  },
  cardPillText: { fontSize: 14, fontWeight: "700" },
  installmentsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
  },
  instChip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  instChipText: { fontSize: 13, fontWeight: "600" },
  instCustomInput: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    width: 52,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "700",
    borderWidth: 1.5,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  catCard: {
    width: "31%",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  catLabel: { fontSize: 12, marginTop: 6 },
  noteInput: { borderRadius: 12, padding: 14, fontSize: 16 },
  saveBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 6,
  },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
});
