import React, { useMemo } from 'react';
import { View, Text, Switch, StyleSheet, Alert, Linking } from 'react-native';
import { useTheme } from '../theme';
import { useFinance } from '../store';
import { ensureNotificationPermission } from '../notifications';
import { Chips, Label } from './ui';

const DAYS = [{ id: 0, label: 'No dia' }, { id: 1, label: '1 dia antes' }, { id: 3, label: '3 dias antes' }];
const HOURS = [8, 9, 12, 18].map((h) => ({ id: h, label: `${h}h` }));

export default function ReminderSettings() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const { settings, updateSettings } = useFinance();

  const toggle = async (on) => {
    if (!on) return updateSettings({ remind: false });
    try {
      if (await ensureNotificationPermission()) return updateSettings({ remind: true });
    } catch {
      /* cai no aviso abaixo */
    }
    Alert.alert('Permissão necessária', 'Para receber os lembretes, permita as notificações do app nas configurações do Android.', [
      { text: 'Agora não', style: 'cancel' },
      { text: 'Abrir configurações', onPress: () => Linking.openSettings() },
    ]);
  };

  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Lembrar do vencimento</Text>
          <Text style={s.sub}>Aviso no celular quando uma fatura em aberto estiver perto de vencer.</Text>
        </View>
        <Switch
          value={settings.remind} onValueChange={toggle} accessibilityLabel="Lembrar do vencimento das faturas"
          trackColor={{ true: C.primary, false: C.line }} thumbColor="#FFFFFF"
        />
      </View>
      {settings.remind ? (
        <View style={s.opts}>
          <View><Label>Avisar</Label><Chips options={DAYS} value={settings.daysBefore} onChange={(v) => updateSettings({ daysBefore: v })} /></View>
          <View><Label>Horário</Label><Chips options={HOURS} value={settings.hour} onChange={(v) => updateSettings({ hour: v })} /></View>
          <Text style={s.sub}>Faturas pagas não geram aviso. Se o celular economiza bateria de forma agressiva, o aviso pode chegar com alguns minutos de atraso.</Text>
        </View>
      ) : null}
    </View>
  );
}
const makeStyles = (C) => StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 16, padding: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: C.ink, fontWeight: '700', fontSize: 15 },
  sub: { color: C.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  opts: { marginTop: 14, gap: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.line },
});
