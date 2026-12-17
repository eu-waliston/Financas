import React, { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Segmented } from '../components/ui';
import AccountsView from './AccountsView';
import CardsView from './CardsView';

const TABS = [{ id: 'accounts', label: 'Contas' }, { id: 'cards', label: 'Cartões' }];

export default function Wallet() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [tab, setTab] = useState('accounts');
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.head}><Segmented options={TABS} value={tab} onChange={setTab} /></View>
      {tab === 'accounts' ? <AccountsView /> : <CardsView />}
    </SafeAreaView>
  );
}
const makeStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.paper },
  head: { paddingHorizontal: 20, paddingTop: 12 },
});
