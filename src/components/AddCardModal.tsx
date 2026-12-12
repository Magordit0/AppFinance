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
import { X, CreditCard as CardIcon } from "lucide-react-native";
import { useFinanceStore } from "../store/useFinanceStore";
import { CreditCard } from "../types/finance";
import {
  ALL_CURRENCIES,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

interface Props {
  visible: boolean;
  onClose: () => void;
  cardToEdit?: CreditCard | null;
}

const CARD_COLORS = [
  "#1C1C1E",
  "#5856D6",
  "#007AFF",
  "#FF2D55",
  "#FF9500",
  "#34C759",
];

export const AddCardModal: React.FC<Props> = ({
  visible,
  onClose,
  cardToEdit,
}) => {
  const colors = useAppColors();
  const { t, lang } = useTranslation();

  const addCreditCard = useFinanceStore((state) => state.addCreditCard);
  const updateCreditCard = useFinanceStore((state) => state.updateCreditCard);
  const currency = useFinanceStore((state) => state.currency);

  const currencySymbol =
    ALL_CURRENCIES.find((c) => c.code === currency)?.symbol || "$";

  const [name, setName] = useState("");
  const [cutoffDay, setCutoffDay] = useState("15");
  const [paymentDay, setPaymentDay] = useState("5");
  const [managementFee, setManagementFee] = useState("");
  const [insurance, setInsurance] = useState("");
  const [color, setColor] = useState(CARD_COLORS[0]);

  useEffect(() => {
    if (visible && cardToEdit) {
      setName(cardToEdit.name);
      setCutoffDay(String(cardToEdit.cutoffDay));
      setPaymentDay(String(cardToEdit.paymentDay));
      setManagementFee(
        cardToEdit.managementFee > 0
          ? Math.round(cardToEdit.managementFee).toLocaleString(lang)
          : "",
      );
      setInsurance(
        cardToEdit.insurance > 0
          ? Math.round(cardToEdit.insurance).toLocaleString(lang)
          : "",
      );
      setColor(cardToEdit.color || CARD_COLORS[0]);
    } else if (visible && !cardToEdit) {
      setName("");
      setCutoffDay("15");
      setPaymentDay("5");
      setManagementFee("");
      setInsurance("");
      setColor(CARD_COLORS[0]);
    }
  }, [visible, cardToEdit, lang]);

  const formatDigits = (text: string): string => {
    const digits = text.replace(/\D/g, "");
    return digits ? parseInt(digits, 10).toLocaleString(lang) : "";
  };

  const clampDay = (raw: string): number => {
    const num = parseInt(raw.replace(/\D/g, ""), 10);
    if (isNaN(num)) return 1;
    return Math.min(31, Math.max(1, num));
  };

  const parsedCutoff = parseInt(cutoffDay, 10);
  const parsedPayment = parseInt(paymentDay, 10);
  const isValid =
    name.trim().length > 0 &&
    parsedCutoff >= 1 &&
    parsedCutoff <= 31 &&
    parsedPayment >= 1 &&
    parsedPayment <= 31;

  const handleSave = () => {
    if (!isValid) return;

    const payload = {
      name: name.trim(),
      cutoffDay: clampDay(cutoffDay),
      paymentDay: clampDay(paymentDay),
      managementFee: parseFloat(managementFee.replace(/\D/g, "")) || 0,
      insurance: parseFloat(insurance.replace(/\D/g, "")) || 0,
      color,
    };

    if (cardToEdit) {
      updateCreditCard(cardToEdit.id, payload);
    } else {
      addCreditCard(payload);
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
            {cardToEdit ? t("modalCardEditTitle") : t("modalCardNewTitle")}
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
          <View style={[styles.previewCard, { backgroundColor: color }]}>
            <View style={styles.previewTop}>
              <Text style={styles.previewName}>
                {name.trim() || t("modalCardPreviewName")}
              </Text>
              <CardIcon size={22} color="#FFFFFF" />
            </View>
            <Text style={styles.previewDates}>
              {t("modalCardPreviewDates", {
                cutoff: parsedCutoff || "15",
                payment: parsedPayment || "5",
              })}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t("modalCardNameLabel")}
            </Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.card, color: colors.text },
              ]}
              placeholder={t("modalCardNamePlaceholder")}
              placeholderTextColor={colors.textSecondary}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.section, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t("modalCardCutoffLabel")}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
                keyboardType="numeric"
                maxLength={2}
                placeholder="15"
                placeholderTextColor={colors.textSecondary}
                value={cutoffDay}
                onChangeText={(txt) => setCutoffDay(txt.replace(/\D/g, ""))}
              />
            </View>
            <View style={[styles.section, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t("modalCardPaymentLabel")}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
                keyboardType="numeric"
                maxLength={2}
                placeholder="5"
                placeholderTextColor={colors.textSecondary}
                value={paymentDay}
                onChangeText={(txt) => setPaymentDay(txt.replace(/\D/g, ""))}
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.section, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t("modalCardMgmtFeeLabel")}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
                keyboardType="numeric"
                placeholder={`${currencySymbol}0`}
                placeholderTextColor={colors.textSecondary}
                value={managementFee}
                onChangeText={(txt) => setManagementFee(formatDigits(txt))}
              />
            </View>
            <View style={[styles.section, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t("modalCardInsuranceLabel")}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: colors.card, color: colors.text },
                ]}
                keyboardType="numeric"
                placeholder={`${currencySymbol}0`}
                placeholderTextColor={colors.textSecondary}
                value={insurance}
                onChangeText={(txt) => setInsurance(formatDigits(txt))}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t("modalCardColorLabel")}
            </Text>
            <View style={styles.colorRow}>
              {CARD_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c },
                    color === c && [
                      styles.colorDotSelected,
                      { borderColor: colors.text },
                    ],
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setColor(c);
                  }}
                />
              ))}
            </View>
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
              {cardToEdit ? t("modalCardSaveBtn") : t("modalCardCreateBtn")}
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
  scrollContent: { padding: 20, paddingBottom: 40 },
  previewCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 22,
    justifyContent: "space-between",
    minHeight: 110,
  },
  previewTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  previewName: { fontSize: 20, fontWeight: "700", color: "#FFFFFF" },
  previewDates: {
    fontSize: 13,
    fontWeight: "600",
    color: "rgba(255,255,255,0.85)",
    marginTop: 24,
  },
  section: { marginBottom: 16 },
  row: { flexDirection: "row", gap: 12 },
  label: { fontSize: 13, fontWeight: "600", marginBottom: 8 },
  input: {
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontWeight: "600",
  },
  colorRow: { flexDirection: "row", gap: 14 },
  colorDot: { width: 36, height: 36, borderRadius: 18 },
  colorDotSelected: { borderWidth: 3, transform: [{ scale: 1.08 }] },
  saveBtn: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
  },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
});
