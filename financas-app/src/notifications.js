// Única camada que fala com o expo-notifications (notificações locais, sem servidor).
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CHANNEL = 'faturas';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

async function ensureChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Vencimento de faturas',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

// No Android 13+ o canal precisa existir antes de pedir a permissão.
export async function ensureNotificationPermission() {
  await ensureChannel();
  let p = await Notifications.getPermissionsAsync();
  if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
  return !!p.granted;
}

// Substitui tudo o que estava agendado pelo plano atual. Os ids são fixos (cartão + mês),
// então repetir a sincronização nunca duplica um aviso.
export async function syncReminders(plan) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!plan.length) return;
  const p = await Notifications.getPermissionsAsync();
  if (!p.granted) return;
  await ensureChannel();
  for (const r of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body, data: { cardId: r.cardId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
    });
  }
}
