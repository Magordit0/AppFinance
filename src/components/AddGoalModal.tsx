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
import { X, Calendar } from "lucide-react-native";
import { useFinanceStore } from "../store/useFinanceStore";
import { Goal } from "../types/finance";
import {
  formatMoney,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

interface Props {
  visible: boolean;
  onClose: () => void;
  goalToEdit?: Goal | null;
}

const GOAL_COLORS = [
  "#007AFF",
  "#34C759",
  "#FF9500",
  "#AF52DE",
  "#FF2D55",
  "#5856D6",
];

export const AddGoalModal: React.FC<Props> = ({
  visible,
  onClose,
  goalToEdit,
}) => {
  const colors = useAppColors();
  const { t, lang } = useTranslation();

  const addGoal = useFinanceStore((state) => state.addGoal);
  const updateGoal = useFinanceStore((state) => state.updateGoal);
  const currency = useFinanceStore((state) => state.currency);

  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [estimatedMonths, setEstimatedMonths] = useState("");
  const [selectedColor, setSelectedColor] = useState(GOAL_COLORS[0]);

  useEffect(() => {
    if (visible && goalToEdit) {
      setTitle(goalToEdit.title);
      setTargetAmount(Math.round(goalToEdit.targetAmount).toLocaleString(lang));
      setEstimatedMonths(
        goalToEdit.estimatedMonths ? goalToEdit.estimatedMonths.toString() : "",
      );
      setSelectedColor(goalToEdit.color || GOAL_COLORS[0]);
    } else if (visible && !goalToEdit) {
      setTitle("");
      setTargetAmount("");
      setEstimatedMonths("");
      setSelectedColor(GOAL_COLORS[0]);
    }
  }, [visible, goalToEdit, lang]);

  const handleAmountChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, "");
    if (!digitsOnly) {
      setTargetAmount("");
      return;
    }
    setTargetAmount(parseInt(digitsOnly, 10).toLocaleString(lang));
  };

  const handleMonthsChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, "");
    if (!digitsOnly) {
      setEstimatedMonths("");
      return;
    }
    const clamped = Math.min(120, Math.max(1, parseInt(digitsOnly, 10)));
    setEstimatedMonths(clamped.toString());
  };

  const numericTarget = parseFloat(targetAmount.replace(/\D/g, "")) || 0;
  const numericMonths = parseInt(estimatedMonths, 10) || 0;
  const alreadySaved = goalToEdit ? goalToEdit.currentAmount : 0;
  const remainingTarget = Math.max(0, numericTarget - alreadySaved);
  const suggestedMonthly =
    numericTarget > 0 && numericMonths > 0
      ? Math.ceil(remainingTarget / numericMonths)
      : 0;

  const handleCreate = () => {
    if (!title.trim() || numericTarget <= 0) return;

    const monthsValue = numericMonths > 0 ? numericMonths : undefined;

    if (goalToEdit) {
      updateGoal(goalToEdit.id, {
        title: title.trim(),
        targetAmount: numericTarget,
        color: selectedColor,
        estimatedMonths: monthsValue,
      });
    } else {
      addGoal({
        title: title.trim(),
        targetAmount: numericTarget,
        currentAmount: 0,
        color: selectedColor,
        estimatedMonths: monthsValue,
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
            {goalToEdit ? t("modalGoalEditTitle") : t("modalGoalNewTitle")}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {t("modalGoalNameLabel")}
          </Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.card, color: colors.text },
            ]}
            placeholder={t("modalGoalNamePlaceholder")}
            placeholderTextColor={colors.textSecondary}
            value={title}
            onChangeText={setTitle}
            autoFocus={!goalToEdit}
          />

          <View style={styles.rowInputs}>
            <View style={{ flex: 2 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t("modalGoalTargetLabel")}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
                keyboardType="numeric"
                placeholder={t("modalGoalTargetPlaceholder")}
                placeholderTextColor={colors.textSecondary}
                maxLength={15}
                value={targetAmount}
                onChangeText={handleAmountChange}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t("modalGoalMonthsLabel")}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
                keyboardType="numeric"
                placeholder={t("modalGoalMonthsPlaceholder")}
                placeholderTextColor={colors.textSecondary}
                maxLength={3}
                value={estimatedMonths}
                onChangeText={handleMonthsChange}
              />
            </View>
          </View>

          {suggestedMonthly > 0 && (
            <View
              style={[
                styles.quotaCard,
                {
                  borderColor: `${selectedColor}40`,
                  backgroundColor: `${selectedColor}15`,
                },
              ]}
            >
              <Calendar size={18} color={selectedColor} />
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.quotaLabel, { color: colors.textSecondary }]}
                >
                  {numericMonths === 1
                    ? t("modalGoalQuotaOne")
                    : t("modalGoalQuotaMany", { n: numericMonths })}
                </Text>
                <Text style={[styles.quotaAmount, { color: selectedColor }]}>
                  {t("modalGoalPerMonth", {
                    amount: formatMoney(suggestedMonthly, currency),
                  })}
                </Text>
              </View>
            </View>
          )}

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {t("modalGoalColorLabel")}
          </Text>
          <View style={styles.colorRow}>
            {GOAL_COLORS.map((color) => (
              <TouchableOpacity
                key={color}
                style={[
                  styles.colorCircle,
                  { backgroundColor: color },
                  selectedColor === color && [
                    styles.colorCircleSelected,
                    { borderColor: colors.text },
                  ],
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedColor(color);
                }}
              />
            ))}
          </View>

          <TouchableOpacity
            style={[
              styles.saveBtn,
              { backgroundColor: selectedColor },
              (!title.trim() || !targetAmount) && styles.saveBtnDisabled,
            ]}
            onPress={handleCreate}
            disabled={!title.trim() || !targetAmount}
          >
            <Text style={styles.saveBtnText}>
              {goalToEdit ? t("modalGoalSaveBtn") : t("modalGoalCreateBtn")}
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
    marginTop: 14,
  },
  input: {
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  rowInputs: { flexDirection: "row", gap: 12 },
  quotaCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 14,
  },
  quotaLabel: { fontSize: 12, fontWeight: "600" },
  quotaAmount: { fontSize: 17, fontWeight: "800", marginTop: 2 },
  colorRow: { flexDirection: "row", gap: 14, marginTop: 6, marginBottom: 24 },
  colorCircle: { width: 38, height: 38, borderRadius: 19 },
  colorCircleSelected: { borderWidth: 3, transform: [{ scale: 1.1 }] },
  saveBtn: { paddingVertical: 16, borderRadius: 14, alignItems: "center" },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
});
