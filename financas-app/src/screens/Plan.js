import React, { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Segmented } from '../components/ui';
import BudgetsView from './BudgetsView';
import GoalsView from './GoalsView';
import RecurringView from './RecurringView';

const TABS = [{ id: 'budgets', label: 'Orçamentos' }, { id: 'goals', label: 'Metas' }, { id: 'recurring', label: 'Recorrentes' }];

export default function Plan() {
  const C = useTheme();
  const s = useMemo(() => makeStyles(C), [C]);
  const [tab, setTab] = useState('budgets');
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.head}><Segmented options={TABS} value={tab} onChange={setTab} /></View>
      {tab === 'budgets' && <BudgetsView />}
      {tab === 'goals' && <GoalsView />}
      {tab === 'recurring' && <RecurringView />}
    </SafeAreaView>
  );
}
const makeStyles = (C) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.paper },
  head: { paddingHorizontal: 20, paddingTop: 12 },
});
