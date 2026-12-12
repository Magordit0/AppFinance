import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { CreditCard, RecurringPayment } from "../types/finance";

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
    if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("payment-reminders", {
            name: "Recordatorios de pago",
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
        });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === "granted") return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
}

function getNextTriggerDate(dueDay: number): Date {
    const now = new Date();
    let year = now.getFullYear();
    let month = now.getMonth();

    const getValidDate = (y: number, m: number, d: number): Date => {
        const lastDayOfMonth = new Date(y, m + 1, 0).getDate();
        const clampedDay = Math.min(Math.max(1, d), lastDayOfMonth);
        return new Date(y, m, clampedDay, 8, 30, 0, 0);
    };

    let triggerDate = getValidDate(year, month, dueDay);
    if (triggerDate <= now) {
        month += 1;
        if (month > 11) {
            month = 0;
            year += 1;
        }
        triggerDate = getValidDate(year, month, dueDay);
    }

    return triggerDate;
}

const formatCOP = (val: number): string =>
    `$${Math.round(val).toLocaleString("es-CO")}`;

export async function syncAllPaymentNotifications(
    enabled: boolean,
    recurringPayments: RecurringPayment[],
    creditCards: CreditCard[],
    isPro: boolean,
): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!enabled) return;

    const granted = await requestNotificationPermissions();
    if (!granted) return;

    // 1. Notificaciones de Pagos Recurrentes
    for (const item of recurringPayments) {
        if (!item.dueDay) continue;
        const triggerDate = getNextTriggerDate(item.dueDay);

        await Notifications.scheduleNotificationAsync({
            identifier: `recurring_${item.id}`,
            content: {
                title: "Recordatorio de pago fijo",
                body: `Hoy vence "${item.title}" por ${formatCOP(item.amount)}.`,
                sound: true,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: triggerDate,
            },
        });
    }

    // 2. Notificaciones de Tarjetas de Crédito (si es Pro)
    if (isPro) {
        for (const card of creditCards) {
            const triggerDate = getNextTriggerDate(card.paymentDay);

            await Notifications.scheduleNotificationAsync({
                identifier: `card_${card.id}`,
                content: {
                    title: `Pago de tarjeta ${card.name}`,
                    body: `Hoy es la fecha límite de pago de tu tarjeta ${card.name}. Revisa tu extracto del mes.`,
                    sound: true,
                },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: triggerDate,
                },
            });
        }
    }
}