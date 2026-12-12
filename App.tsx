import React, { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Home, CreditCard, BarChart3, Settings } from "lucide-react-native";
import { useFinanceStore } from "./src/store/useFinanceStore";
import { HomeScreen } from "./src/screens/HomeScreen";
import { CardsScreen } from "./src/screens/CardsScreen";
import { StatsScreen } from "./src/screens/StatsScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { useAppColors, useTranslation } from "./src/utils/preferences";

const Tab = createBottomTabNavigator();

export default function App() {
  const loadInitialData = useFinanceStore((state) => state.loadInitialData);
  const isLoaded = useFinanceStore((state) => state.isLoaded);
  const colors = useAppColors();
  const { t } = useTranslation();

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  if (!isLoaded) {
    return null;
  }

  const navTheme = {
    ...(colors.isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(colors.isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.bg,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };
  return (
    <SafeAreaProvider>
      <StatusBar style={colors.isDark ? "light" : "dark"} />
      <NavigationContainer theme={navTheme}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textSecondary,
            tabBarStyle: {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              borderTopWidth: 0.5,
              paddingTop: 6,
            },
            tabBarLabelStyle: {
              fontSize: 10,
              fontWeight: "600",
            },
          }}
        >
          <Tab.Screen
            name="Inicio"
            component={HomeScreen}
            options={{
              tabBarLabel: t("tabHome"),
              tabBarIcon: ({ color, size }) => (
                <Home size={size - 2} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="Tarjetas"
            component={CardsScreen}
            options={{
              tabBarLabel: t("tabCards"),
              tabBarIcon: ({ color, size }) => (
                <CreditCard size={size - 2} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="Estadisticas"
            component={StatsScreen}
            options={{
              tabBarLabel: t("tabStats"),
              tabBarIcon: ({ color, size }) => (
                <BarChart3 size={size - 2} color={color} />
              ),
            }}
          />
          <Tab.Screen
            name="Ajustes"
            component={SettingsScreen}
            options={{
              tabBarLabel: t("tabSettings"),
              tabBarIcon: ({ color, size }) => (
                <Settings size={size - 2} color={color} />
              ),
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
