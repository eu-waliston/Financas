import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, catById } from '../theme';
import { useFinance } from '../store';
import MonthPicker from '../components/MonthPicker';
import TxRow from '../components/TxRow';

const FILTERS = [['all', 'Todos'], ['in', 'Entradas'], ['out', 'Saídas']];

export default function Transactions() {
  const { monthTx } = useFinance();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const data = useMemo(() => {
    const term = q.trim().toLowerCase();
    return monthTx.filter(
      (t) => (filter === 'all' || t.type === filter) && (!term || `${t.description} ${catById(t.category).nome}`.toLowerCase().includes(term))
    );
  }, [monthTx, filter, q]);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={{ paddingHorizontal: 20 }}>
        <MonthPicker />
        <TextInput style={s.search} value={q} onChangeText={setQ} placeholder="Buscar por descrição ou categoria" placeholderTextColor={C.muted} />
        <View style={s.filters}>
          {FILTERS.map(([k, l]) => (
            <TouchableOpacity key={k} onPress={() => setFilter(k)} style={[s.f, filter === k && s.fOn]}>
              <Text style={[s.fTxt, filter === k && { color: '#fff' }]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <FlatList
        data={data}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => <TxRow tx={item} />}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}
        ListEmptyComponent={<Text style={s.empty}>Nada encontrado. Segure um lançamento para excluir; toque para editar.</Text>}
      />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.paper },
  search: { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 12, fontSize: 15, color: C.ink },
  filters: { flexDirection: 'row', gap: 8, marginVertical: 12 },
  f: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 18, backgroundColor: C.line },
  fOn: { backgroundColor: C.primary },
  fTxt: { fontWeight: '600', color: C.ink, fontSize: 13 },
  empty: { color: C.muted, marginTop: 20, lineHeight: 20 },
});
