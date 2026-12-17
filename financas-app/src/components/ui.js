// Peças de interface reutilizadas nos formulários e telas.
import React, { useMemo, useRef } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { formatBRL, isoToBR, isoToDate, dateToISO } from '../utils';

function useStyles() {
  const C = useTheme();
  return [C, useMemo(() => makeStyles(C), [C])];
}

export function Segmented({ options, value, onChange }) {
  const [C, s] = useStyles();
  return (
    <View style={s.seg} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <TouchableOpacity
            key={o.id} style={[s.segBtn, on && { backgroundColor: o.color || C.primary }]} onPress={() => onChange(o.id)}
            accessibilityRole="radio" accessibilityState={{ selected: on }}
          >
            <Text style={[s.segTxt, on && { color: C.onColor }]} numberOfLines={1}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Chips({ options, value, onChange, color }) {
  const [C, s] = useStyles();
  const tint = color || C.primary;
  return (
    <View style={s.chips}>
      {options.map((o) => {
        const on = value === o.id;
        return (
          <TouchableOpacity
            key={o.id} style={[s.chip, on && { backgroundColor: tint, borderColor: tint }]} onPress={() => onChange(o.id)}
            accessibilityRole="radio" accessibilityState={{ selected: on }}
          >
            {o.icon ? <Ionicons name={o.icon} size={16} color={on ? C.onColor : C.ink} /> : null}
            <Text style={[s.chipTxt, on && { color: C.onColor }]}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function ProgressBar({ pct, color }) {
  const [C, s] = useStyles();
  return (
    <View style={s.track} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}>
      <View style={[s.fill, { width: `${Math.max(0, Math.min(1, pct)) * 100}%`, backgroundColor: color || C.primary }]} />
    </View>
  );
}

export function Button({ label, onPress, variant = 'primary', color, icon, style }) {
  const [C, s] = useStyles();
  const tint = color || (variant === 'danger' ? C.out : C.primary);
  const filled = variant === 'primary';
  return (
    <TouchableOpacity
      style={[s.btn, filled ? { backgroundColor: tint } : { borderWidth: 1, borderColor: tint }, style]}
      onPress={onPress} accessibilityRole="button"
    >
      {icon ? <Ionicons name={icon} size={18} color={filled ? C.onColor : tint} /> : null}
      <Text style={[s.btnTxt, { color: filled ? C.onColor : tint }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function TextField({ label, hint, ...props }) {
  const [C, s] = useStyles();
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <TextInput style={s.input} placeholderTextColor={C.muted} accessibilityLabel={label} {...props} />
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

// Campo de valor: o usuário digita só números e os centavos entram sozinhos.
export function MoneyField({ label = 'Valor', cents, onChange, color, autoFocus, hint = 'Digite os números; os centavos entram sozinhos.' }) {
  const [C, s] = useStyles();
  const ref = useRef(null);
  return (
    <View>
      <Pressable onPress={() => ref.current?.focus()} accessibilityRole="button" accessibilityLabel={`${label}: ${formatBRL(cents)}. Toque para digitar.`}>
        <Text style={s.label}>{label}</Text>
        <Text style={[s.amount, { color: color || C.ink }]}>{formatBRL(cents)}</Text>
      </Pressable>
      <TextInput
        ref={ref} style={s.hidden} keyboardType="number-pad" value={cents ? String(cents) : ''} autoFocus={autoFocus}
        onChangeText={(v) => onChange(parseInt(v.replace(/\D/g, '').slice(0, 11) || '0', 10))}
        accessibilityLabel={`Digite ${label.toLowerCase()}`}
      />
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

export function DateField({ label = 'Data', value, onChange }) {
  const [C, s] = useStyles();
  const open = () =>
    DateTimePickerAndroid.open({
      value: isoToDate(value), mode: 'date',
      onChange: (e, d) => { if (e.type === 'set' && d) onChange(dateToISO(d)); },
    });
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <TouchableOpacity style={[s.input, s.dateRow]} onPress={open} accessibilityRole="button" accessibilityLabel={`${label}: ${isoToBR(value)}. Toque para alterar.`}>
        <Text style={s.dateTxt}>{isoToBR(value)}</Text>
        <Ionicons name="calendar-outline" size={20} color={C.muted} />
      </TouchableOpacity>
    </View>
  );
}

export const Label = ({ children }) => {
  const [, s] = useStyles();
  return <Text style={s.label}>{children}</Text>;
};

// Folha de formulário em tela cheia, com botão Salvar no fim e área opcional de ações extras (excluir etc.)
export function Sheet({ visible, title, onClose, onSave, saveLabel = 'Salvar', saveColor, children, footer }) {
  const [C, s] = useStyles();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
        <View style={s.header}>
          <TouchableOpacity style={s.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar">
            <Ionicons name="close" size={26} color={C.ink} />
          </TouchableOpacity>
          <Text style={s.hTitle} accessibilityRole="header" numberOfLines={1}>{title}</Text>
          <View style={{ width: 48 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {children}
          {onSave ? <Button label={saveLabel} onPress={onSave} color={saveColor} style={{ marginTop: 8 }} /> : null}
          {footer}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const makeStyles = (C) => StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: C.line, borderRadius: 12, padding: 4 },
  segBtn: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 9, paddingHorizontal: 4 },
  segTxt: { fontWeight: '700', color: C.ink, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  chipTxt: { fontSize: 13, fontWeight: '600', color: C.ink },
  track: { height: 8, backgroundColor: C.line, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  btn: { flexDirection: 'row', gap: 8, minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, borderRadius: 12 },
  btnTxt: { fontWeight: '700', fontSize: 15 },
  label: { fontSize: 13, color: C.muted, marginBottom: 6, fontWeight: '600' },
  hint: { fontSize: 12, color: C.muted, marginTop: 4 },
  input: { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 14, fontSize: 16, color: C.ink },
  amount: { fontSize: 38, fontWeight: '800' },
  hidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  dateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateTxt: { fontSize: 16, color: C.ink },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 8, paddingTop: 8 },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  hTitle: { fontSize: 17, fontWeight: '700', color: C.ink, flex: 1, textAlign: 'center' },
});
