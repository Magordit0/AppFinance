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
} from "lucide-react-native";
import { useFinanceStore } from "../store/useFinanceStore";
import { CategoryId, RecurringPayment } from "../types/finance";
import {
  TranslationKey,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

interface Props {
  visible: boolean;
  onClose: () => void;
  recurringToEdit?: RecurringPayment | null;
}

const CATEGORIES: {
  id: CategoryId;
  labelKey: TranslationKey;
  icon: any;
  color: string;
}[] = [
  { id: "bills", labelKey: "cat_bills", icon: Receipt, color: "#5856D6" },
  { id: "food", labelKey: "cat_food", icon: Utensils, color: "#FF9500" },
  { id: "transport", labelKey: "cat_transport", icon: Car, color: "#007AFF" },
  { id: "outings", labelKey: "cat_outings", icon: Sparkles, color: "#AF52DE" },
  { id: "cravings", labelKey: "cat_cravings", icon: Cookie, color: "#FF2D55" },
  {
    id: "other",
    labelKey: "cat_other",
    icon: CircleDollarSign,
    color: "#8E8E93",
  },
];

export const AddRecurringModal: React.FC<Props> = ({
  visible,
  onClose,
  recurringToEdit,
}) => {
  const colors = useAppColors();
  const { t, lang } = useTranslation();

  const addRecurringPayment = useFinanceStore(
    (state) => state.addRecurringPayment,
  );
  const updateRecurringPayment = useFinanceStore(
    (state) => state.updateRecurringPayment,
  );

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<CategoryId>("bills");
  const [dueDay, setDueDay] = useState("");

  useEffect(() => {
    if (visible && recurringToEdit) {
      setTitle(recurringToEdit.title);
      setAmount(Math.round(recurringToEdit.amount).toLocaleString(lang));
      setCategory((recurringToEdit.category as CategoryId) || "bills");
      setDueDay(
        recurringToEdit.dueDay ? recurringToEdit.dueDay.toString() : "",
      );
    } else if (visible && !recurringToEdit) {
      setTitle("");
      setAmount("");
      setCategory("bills");
      setDueDay("");
    }
  }, [visible, recurringToEdit, lang]);

  const handleAmountChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, "");
    if (!digitsOnly) {
      setAmount("");
      return;
    }
    setAmount(parseInt(digitsOnly, 10).toLocaleString(lang));
  };

  const handleDueDayChange = (text: string) => {
    const digits = text.replace(/\D/g, "");
    if (!digits) {
      setDueDay("");
      return;
    }
    const dayNum = Math.min(31, Math.max(1, parseInt(digits, 10)));
    setDueDay(dayNum.toString());
  };

  const handleSave = () => {
    const numericAmount = parseFloat(amount.replace(/\D/g, ""));
    if (!title.trim() || !numericAmount || numericAmount <= 0) return;

    const parsedDay = dueDay ? parseInt(dueDay, 10) : undefined;

    if (recurringToEdit) {
      updateRecurringPayment(recurringToEdit.id, {
        title: title.trim(),
        amount: numericAmount,
        category,
        dueDay: parsedDay,
      });
    } else {
      addRecurringPayment({
        title: title.trim(),
        amount: numericAmount,
        category,
        dueDay: parsedDay,
      });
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
            {recurringToEdit ? t("modalRecEditTitle") : t("modalRecNewTitle")}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {t("modalRecConceptLabel")}
          </Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.card, color: colors.text },
            ]}
            placeholder={t("modalRecConceptPlaceholder")}
            placeholderTextColor={colors.textSecondary}
            value={title}
            onChangeText={setTitle}
            autoFocus={!recurringToEdit}
          />

          <View style={styles.rowInputs}>
            <View style={{ flex: 2 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t("modalRecAmountLabel")}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
                keyboardType="numeric"
                placeholder={t("modalRecAmountPlaceholder")}
                placeholderTextColor={colors.textSecondary}
                maxLength={15}
                value={amount}
                onChangeText={handleAmountChange}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t("modalRecDueDayLabel")}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
                keyboardType="numeric"
                placeholder={t("modalRecDueDayPlaceholder")}
                placeholderTextColor={colors.textSecondary}
                maxLength={2}
                value={dueDay}
                onChangeText={handleDueDayChange}
              />
            </View>
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>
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
                    size={22}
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

          <TouchableOpacity
            style={[
              styles.saveBtn,
              { backgroundColor: colors.primary },
              (!title.trim() || !amount) && styles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            disabled={!title.trim() || !amount}
          >
            <Text style={styles.saveBtnText}>
              {recurringToEdit ? t("modalRecSaveBtn") : t("modalRecCreateBtn")}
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
  content: { padding: 20, paddingBottom: 48 },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  rowInputs: { flexDirection: "row", gap: 12 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 4,
  },
  catCard: {
    width: "31%",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  catLabel: { fontSize: 12, marginTop: 6 },
  saveBtn: {
    marginTop: 20,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
});
