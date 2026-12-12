import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Modal,
  TextInput,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Bell,
  Sparkles,
  Palette,
  Coins,
  Globe,
  ChevronRight,
  Check,
  X,
} from "lucide-react-native";
import { useFinanceStore } from "../store/useFinanceStore";
import { ThemePreference } from "../types/finance";
import {
  ALL_CURRENCIES,
  SUPPORTED_LANGUAGES,
  useAppColors,
  useTranslation,
} from "../utils/preferences";

export const SettingsScreen: React.FC = () => {
  const colors = useAppColors();
  const { t } = useTranslation();

  const isPro = useFinanceStore((s) => s.isPro);
  const setIsPro = useFinanceStore((s) => s.setIsPro);
  const notificationsEnabled = useFinanceStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useFinanceStore(
    (s) => s.setNotificationsEnabled,
  );
  const theme = useFinanceStore((s) => s.theme);
  const setTheme = useFinanceStore((s) => s.setTheme);
  const currency = useFinanceStore((s) => s.currency);
  const setCurrency = useFinanceStore((s) => s.setCurrency);
  const language = useFinanceStore((s) => s.language);
  const setLanguage = useFinanceStore((s) => s.setLanguage);

  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [currencySearch, setCurrencySearch] = useState("");

  const filteredCurrencies = useMemo(() => {
    const q = currencySearch.trim().toLowerCase();
    if (!q) return ALL_CURRENCIES;
    return ALL_CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q),
    );
  }, [currencySearch]);

  const currentCurrencyObj =
    ALL_CURRENCIES.find((c) => c.code === currency) || ALL_CURRENCIES[0];

  const getLanguageLabel = (code: string, fallback: string) =>
    code === "system" ? t("langSystem") : fallback;

  const currentLanguageLabel =
    language === "system"
      ? t("langSystem")
      : SUPPORTED_LANGUAGES.find((l) => l.code === language)?.label ||
        t("langSystem");

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.bg }]}
      edges={["top"]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
          {t("settingsSubtitle")}
        </Text>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t("settingsTitle")}
        </Text>

        {/* Tarjeta Plan Pro y Notificaciones */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.row}>
            <View
              style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}
            >
              <Sparkles size={20} color={colors.primary} />
            </View>
            <View style={styles.info}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t("proTitle")}
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>
                {t("proDesc")}
              </Text>
            </View>
            <Switch
              value={isPro}
              trackColor={{ false: colors.border, true: colors.success }}
              onValueChange={(val) => {
                Haptics.selectionAsync();
                setIsPro(val);
              }}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: "#FFF4E5" }]}>
              <Bell size={20} color={colors.warning} />
            </View>
            <View style={styles.info}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t("notifTitle")}
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>
                {t("notifDesc")}
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              trackColor={{ false: colors.border, true: colors.success }}
              onValueChange={(val) => {
                Haptics.selectionAsync();
                setNotificationsEnabled(val);
              }}
            />
          </View>
        </View>

        {/* Tarjeta Apariencia, Moneda e Idioma */}
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
          {t("appearanceSection")}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {/* Tema */}
          <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: "#F2E5FF" }]}>
              <Palette size={20} color="#AF52DE" />
            </View>
            <View style={styles.info}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t("themeLabel")}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.themeSegment,
              { backgroundColor: colors.cardSecondary },
            ]}
          >
            {(
              [
                { id: "system", label: t("themeSystem") },
                { id: "light", label: t("themeLight") },
                { id: "dark", label: t("themeDark") },
              ] as { id: ThemePreference; label: string }[]
            ).map((opt) => {
              const active = theme === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[
                    styles.themeBtn,
                    active && { backgroundColor: colors.card },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setTheme(opt.id);
                  }}
                >
                  <Text
                    style={[
                      styles.themeBtnText,
                      {
                        color: active ? colors.text : colors.textSecondary,
                        fontWeight: active ? "700" : "600",
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Moneda */}
          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              Haptics.selectionAsync();
              setCurrencySearch("");
              setCurrencyModalVisible(true);
            }}
          >
            <View style={[styles.iconBox, { backgroundColor: "#E8F8EE" }]}>
              <Coins size={20} color={colors.success} />
            </View>
            <View style={styles.info}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t("currencyLabel")}
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>
                {currentCurrencyObj.code} · {currentCurrencyObj.name}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Idioma */}
          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              Haptics.selectionAsync();
              setLanguageModalVisible(true);
            }}
          >
            <View
              style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}
            >
              <Globe size={20} color={colors.primary} />
            </View>
            <View style={styles.info}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t("languageLabel")}
              </Text>
              <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>
                {currentLanguageLabel}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Modal Selector de Moneda */}
      <Modal
        visible={currencyModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCurrencyModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.bg }]}>
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: colors.card,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t("currencyLabel")}
            </Text>
            <TouchableOpacity onPress={() => setCurrencyModalVisible(false)}>
              <X size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={{ padding: 16 }}>
            <TextInput
              style={[
                styles.searchInput,
                { backgroundColor: colors.card, color: colors.text },
              ]}
              placeholder={t("searchCurrency")}
              placeholderTextColor={colors.textSecondary}
              value={currencySearch}
              onChangeText={setCurrencySearch}
              autoFocus
            />
          </View>

          <FlatList
            data={filteredCurrencies}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const selected = item.code === currency;
              return (
                <TouchableOpacity
                  style={[
                    styles.listItem,
                    {
                      backgroundColor: colors.card,
                      borderBottomColor: colors.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setCurrency(item.code);
                    setCurrencyModalVisible(false);
                  }}
                >
                  <View>
                    <Text style={[styles.listTitle, { color: colors.text }]}>
                      {item.code} ({item.symbol})
                    </Text>
                    <Text
                      style={[
                        styles.listSubtitle,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {item.name}
                    </Text>
                  </View>
                  {selected && <Check size={20} color={colors.primary} />}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>

      {/* Modal Selector de Idioma */}
      <Modal
        visible={languageModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setLanguageModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.bg }]}>
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: colors.card,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t("languageLabel")}
            </Text>
            <TouchableOpacity onPress={() => setLanguageModalVisible(false)}>
              <X size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={SUPPORTED_LANGUAGES}
            keyExtractor={(item) => item.code}
            renderItem={({ item }) => {
              const selected = item.code === language;
              return (
                <TouchableOpacity
                  style={[
                    styles.listItem,
                    {
                      backgroundColor: colors.card,
                      borderBottomColor: colors.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setLanguage(item.code);
                    setLanguageModalVisible(false);
                  }}
                >
                  <Text style={[styles.listTitle, { color: colors.text }]}>
                    {getLanguageLabel(item.code, item.label)}
                  </Text>
                  {selected && <Check size={20} color={colors.primary} />}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>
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
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    marginTop: 22,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 20,
    padding: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  info: { flex: 1 },
  rowTitle: { fontSize: 16, fontWeight: "700" },
  rowDesc: { fontSize: 13, marginTop: 2 },
  divider: { height: 1, marginVertical: 12 },
  themeSegment: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    marginTop: 10,
  },
  themeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 9,
  },
  themeBtnText: { fontSize: 13 },
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: "700" },
  searchInput: {
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
  },
  listItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  listTitle: { fontSize: 16, fontWeight: "600" },
  listSubtitle: { fontSize: 13, marginTop: 2 },
});
