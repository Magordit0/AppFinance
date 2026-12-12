import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  CreditCard as CardIcon,
  Plus,
  CheckCircle2,
  Circle,
  Sparkles,
  Bell,
  Calendar,
  ShieldCheck,
} from "lucide-react-native";
import { useFinanceStore } from "../store/useFinanceStore";
import { CreditCard } from "../types/finance";
import { AddCardModal } from "../components/AddCardModal";
import { AddTransactionModal } from "../components/AddTransactionModal";
import {
  formatMoney,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

export const CardsScreen: React.FC = () => {
  const colors = useAppColors();
  const { t, lang } = useTranslation();

  const isPro = useFinanceStore((state) => state.isPro);
  const setIsPro = useFinanceStore((state) => state.setIsPro);
  const currency = useFinanceStore((state) => state.currency);
  const selectedMonth = useFinanceStore((state) => state.selectedMonth);
  const getCardStatementsForMonth = useFinanceStore(
    (state) => state.getCardStatementsForMonth,
  );
  const toggleCardStatementPaid = useFinanceStore(
    (state) => state.toggleCardStatementPaid,
  );
  const deleteCreditCard = useFinanceStore((state) => state.deleteCreditCard);

  const [cardModalVisible, setCardModalVisible] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
  const [txModalVisible, setTxModalVisible] = useState(false);

  const statements = getCardStatementsForMonth(selectedMonth);
  const totalMonthCards = statements.reduce((acc, s) => acc + s.totalDue, 0);
  const pendingMonthCards = statements
    .filter((s) => !s.isPaid)
    .reduce((acc, s) => acc + s.totalDue, 0);

  const formattedMonthLabel = (() => {
    const [yearStr, monthStr] = selectedMonth.split("-");
    const date = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10) - 1, 1);
    const raw = date.toLocaleDateString(lang, {
      month: "long",
      year: "numeric",
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  })();

  const handleToggleStatement = (cardId: string, cardName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const result = toggleCardStatementPaid(cardId);
    if (result.becameNegative) {
      Alert.alert(
        t("cardsNegativeBalanceTitle"),
        `${cardName}: ${formatMoney(result.newBalance, currency)}`,
      );
    }
  };

  const confirmDeleteCard = (card: CreditCard) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(
      t("cardsDeleteTitle"),
      t("cardsDeleteConfirm", { name: card.name }),
      [
        { text: t("commonCancel"), style: "cancel" },
        {
          text: t("commonDelete"),
          style: "destructive",
          onPress: () => {
            deleteCreditCard(card.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ],
    );
  };

  if (!isPro) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.bg }]}
        edges={["top"]}
      >
        <ScrollView contentContainerStyle={styles.paywallContainer}>
          <View
            style={[styles.proBadge, { backgroundColor: colors.primarySoft }]}
          >
            <Sparkles size={16} color={colors.primary} />
            <Text style={[styles.proBadgeText, { color: colors.primary }]}>
              {t("cardsProBadge")}
            </Text>
          </View>

          <Text style={[styles.paywallTitle, { color: colors.text }]}>
            {t("cardsPaywallTitle")}
          </Text>
          <Text
            style={[styles.paywallSubtitle, { color: colors.textSecondary }]}
          >
            {t("cardsPaywallSubtitle")}
          </Text>

          <View style={[styles.featureList, { backgroundColor: colors.card }]}>
            <View style={styles.featureRow}>
              <Calendar size={22} color={colors.primary} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: colors.text }]}>
                  {t("cardsFeat1Title")}
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.textSecondary }]}
                >
                  {t("cardsFeat1Desc")}
                </Text>
              </View>
            </View>

            <View style={styles.featureRow}>
              <ShieldCheck size={22} color={colors.success} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: colors.text }]}>
                  {t("cardsFeat2Title")}
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.textSecondary }]}
                >
                  {t("cardsFeat2Desc")}
                </Text>
              </View>
            </View>

            <View style={styles.featureRow}>
              <Bell size={22} color={colors.warning} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: colors.text }]}>
                  {t("cardsFeat3Title")}
                </Text>
                <Text
                  style={[styles.featureDesc, { color: colors.textSecondary }]}
                >
                  {t("cardsFeat3Desc")}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.unlockBtn,
              {
                backgroundColor: colors.primary,
                shadowColor: colors.primary,
              },
            ]}
            activeOpacity={0.85}
            onPress={() => {
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success,
              );
              setIsPro(true);
            }}
          >
            <Text style={styles.unlockBtnText}>{t("cardsUnlockBtn")}</Text>
          </TouchableOpacity>
        </ScrollView>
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
        <View style={styles.header}>
          <View>
            <Text
              style={[styles.headerSubtitle, { color: colors.textSecondary }]}
            >
              {formattedMonthLabel}
            </Text>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {t("cardsTitle")}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primarySoft }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setEditingCard(null);
              setCardModalVisible(true);
            }}
          >
            <Plus size={16} color={colors.primary} />
            <Text style={[styles.addBtnText, { color: colors.primary }]}>
              {t("cardsNewBtn")}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tarjeta resumen del mes */}
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
            {t("cardsPendingMonth")}
          </Text>
          <Text style={[styles.summaryAmount, { color: colors.text }]}>
            {formatMoney(pendingMonthCards, currency)}
          </Text>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.summaryBottom}>
            <Text
              style={[styles.summarySubLabel, { color: colors.textSecondary }]}
            >
              {t("cardsTotalCycle")}
            </Text>
            <Text style={[styles.summarySubValue, { color: colors.text }]}>
              {formatMoney(totalMonthCards, currency)}
            </Text>
          </View>
        </View>

        {statements.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <CardIcon
              size={32}
              color={colors.textSecondary}
              style={{ marginBottom: 10 }}
            />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t("cardsEmptyTitle")}
            </Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t("cardsEmptyDesc")}
            </Text>
          </View>
        ) : (
          statements.map((item) => {
            const { card } = item;
            return (
              <View
                key={card.id}
                style={[styles.statementCard, { backgroundColor: colors.card }]}
              >
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[
                    styles.cardBanner,
                    { backgroundColor: card.color || "#1C1C1E" },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setEditingCard(card);
                    setCardModalVisible(true);
                  }}
                  onLongPress={() => confirmDeleteCard(card)}
                >
                  <View>
                    <Text style={styles.cardName}>{card.name}</Text>
                    <Text style={styles.cardCycle}>
                      {t("cardsCutoff")} {card.cutoffDay} · {t("cardsPayment")}{" "}
                      {card.paymentDay}
                    </Text>
                  </View>
                  <CardIcon size={24} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={styles.statementBody}>
                  <View style={styles.payRow}>
                    <TouchableOpacity
                      style={styles.checkArea}
                      disabled={item.totalDue === 0 && !item.isPaid}
                      onPress={() => handleToggleStatement(card.id, card.name)}
                    >
                      {item.isPaid ? (
                        <CheckCircle2 size={26} color={colors.success} />
                      ) : (
                        <Circle
                          size={26}
                          color={
                            item.totalDue > 0
                              ? colors.primary
                              : colors.textSecondary
                          }
                        />
                      )}
                      <View>
                        <Text
                          style={[
                            styles.payStatusTitle,
                            { color: colors.text },
                            item.isPaid && {
                              textDecorationLine: "line-through",
                              color: colors.textSecondary,
                            },
                          ]}
                        >
                          {item.isPaid ? t("cardsPaid") : t("cardsMarkPaid")}
                        </Text>
                        <Text
                          style={[
                            styles.payStatusSub,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {item.isPaid
                            ? t("cardsPaidSub")
                            : item.totalDue > 0
                              ? t("cardsTapToPaySub")
                              : t("cardsNoBalanceSub")}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <Text
                      style={[
                        styles.statementTotal,
                        {
                          color: item.isPaid
                            ? colors.textSecondary
                            : colors.text,
                        },
                      ]}
                    >
                      {formatMoney(item.totalDue, currency)}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.breakdownBox,
                      { backgroundColor: colors.cardSecondary },
                    ]}
                  >
                    <View style={styles.breakdownRow}>
                      <Text
                        style={[
                          styles.breakdownLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {t("cardsMonthInstallments")}
                      </Text>
                      <Text
                        style={[styles.breakdownVal, { color: colors.text }]}
                      >
                        {formatMoney(item.installmentsTotal, currency)}
                      </Text>
                    </View>
                    {item.managementFee > 0 && (
                      <View style={styles.breakdownRow}>
                        <Text
                          style={[
                            styles.breakdownLabel,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {t("cardsMgmtFee")}
                        </Text>
                        <Text
                          style={[styles.breakdownVal, { color: colors.text }]}
                        >
                          {formatMoney(item.managementFee, currency)}
                        </Text>
                      </View>
                    )}
                    {item.insurance > 0 && (
                      <View style={styles.breakdownRow}>
                        <Text
                          style={[
                            styles.breakdownLabel,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {t("cardsInsurance")}
                        </Text>
                        <Text
                          style={[styles.breakdownVal, { color: colors.text }]}
                        >
                          {formatMoney(item.insurance, currency)}
                        </Text>
                      </View>
                    )}
                  </View>

                  {item.activePurchases.length > 0 && (
                    <View
                      style={[
                        styles.purchasesSection,
                        { borderTopColor: colors.border },
                      ]}
                    >
                      <Text
                        style={[
                          styles.purchasesTitle,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {t("cardsPurchasesTitle")}
                      </Text>
                      {item.activePurchases.map((p) => (
                        <View key={p.transaction.id} style={styles.purchaseRow}>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.purchaseName,
                                { color: colors.text },
                              ]}
                            >
                              {p.transaction.note || t("cardsPurchaseFallback")}
                            </Text>
                            <Text
                              style={[
                                styles.purchaseMeta,
                                { color: colors.textSecondary },
                              ]}
                            >
                              {t("cardsInstallmentOf", {
                                c: p.currentInstallment,
                                t: p.totalInstallments,
                              })}{" "}
                              · {formatMoney(p.transaction.amount, currency)}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.purchaseMonthly,
                              { color: colors.text },
                            ]}
                          >
                            {formatMoney(p.monthlyAmount, currency)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <AddCardModal
        visible={cardModalVisible}
        cardToEdit={editingCard}
        onClose={() => {
          setCardModalVisible(false);
          setEditingCard(null);
        }}
      />

      <TouchableOpacity
        style={[
          styles.fab,
          { backgroundColor: colors.primary, shadowColor: colors.primary },
        ]}
        activeOpacity={0.85}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          if (statements.length === 0) {
            Alert.alert(
              t("cardsNoCardsAlertTitle"),
              t("cardsNoCardsAlertDesc"),
              [
                { text: t("commonCancel"), style: "cancel" },
                {
                  text: t("cardsAddCardBtn"),
                  onPress: () => {
                    setEditingCard(null);
                    setCardModalVisible(true);
                  },
                },
              ],
            );
            return;
          }
          setTxModalVisible(true);
        }}
      >
        <Plus size={28} color="#FFFFFF" strokeWidth={2.5} />
      </TouchableOpacity>

      <AddTransactionModal
        visible={txModalVisible}
        mode="card"
        onClose={() => setTxModalVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 100 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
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
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  addBtnText: { fontSize: 14, fontWeight: "700" },
  summaryCard: {
    borderRadius: 24,
    padding: 22,
    marginBottom: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  summaryLabel: { fontSize: 15, fontWeight: "500" },
  summaryAmount: {
    fontSize: 38,
    fontWeight: "800",
    letterSpacing: -1,
    marginVertical: 6,
  },
  divider: { height: 1, marginVertical: 12 },
  summaryBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summarySubLabel: { fontSize: 14, fontWeight: "500" },
  summarySubValue: { fontSize: 16, fontWeight: "700" },
  emptyCard: {
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  statementCard: {
    borderRadius: 22,
    overflow: "hidden",
    marginBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  cardBanner: {
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardName: { fontSize: 19, fontWeight: "700", color: "#FFFFFF" },
  cardCycle: {
    fontSize: 13,
    fontWeight: "600",
    color: "rgba(255,255,255,0.85)",
    marginTop: 4,
  },
  statementBody: { padding: 18 },
  payRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  checkArea: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  payStatusTitle: { fontSize: 15, fontWeight: "700" },
  payStatusSub: { fontSize: 12, marginTop: 2 },
  statementTotal: { fontSize: 18, fontWeight: "800" },
  breakdownBox: {
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  breakdownLabel: { fontSize: 13, fontWeight: "500" },
  breakdownVal: { fontSize: 13, fontWeight: "700" },
  purchasesSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  purchasesTitle: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 8,
  },
  purchaseRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  purchaseName: { fontSize: 14, fontWeight: "600" },
  purchaseMeta: { fontSize: 12, marginTop: 1 },
  purchaseMonthly: { fontSize: 14, fontWeight: "700" },
  paywallContainer: {
    padding: 24,
    paddingTop: 32,
  },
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
  proBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 6,
    marginBottom: 16,
  },
  proBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  paywallTitle: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  paywallSubtitle: {
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 26,
  },
  featureList: {
    borderRadius: 22,
    padding: 20,
    gap: 20,
    marginBottom: 28,
  },
  featureRow: {
    flexDirection: "row",
    gap: 14,
    alignItems: "flex-start",
  },
  featureText: { flex: 1 },
  featureTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 3,
  },
  featureDesc: {
    fontSize: 14,
    lineHeight: 19,
  },
  unlockBtn: {
    paddingVertical: 17,
    borderRadius: 16,
    alignItems: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  unlockBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
  },
});
