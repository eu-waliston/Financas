import { useColorScheme } from 'react-native';

export const LIGHT = {
  dark: false, ink: '#12212B', muted: '#5B6872', paper: '#F4F6F7', card: '#FFFFFF', line: '#E3E8EA',
  primary: '#2F4BFF', in: '#0E9F6E', out: '#D93B45', warn: '#C98F00', onColor: '#FFFFFF',
  hero: '#12212B', heroMuted: '#9FB0BA', heroIn: '#7BE0B5', heroOut: '#FFB4B8',
  alertBg: '#FFF6DB', alertText: '#6B4E00',
};
export const DARK = {
  dark: true, ink: '#E8EEF2', muted: '#9AA8B1', paper: '#0E161C', card: '#17222A', line: '#27343D',
  primary: '#8FA2FF', in: '#34D399', out: '#FF6B73', warn: '#F5B800', onColor: '#0E161C',
  hero: '#1D2B35', heroMuted: '#9FB0BA', heroIn: '#7BE0B5', heroOut: '#FFB4B8',
  alertBg: '#3A3016', alertText: '#F5D675',
};
export const useTheme = () => (useColorScheme() === 'dark' ? DARK : LIGHT);

export const CATEGORIES = {
  out: [
    { id: 'moradia', nome: 'Moradia', icon: 'home-outline' },
    { id: 'mercado', nome: 'Mercado', icon: 'cart-outline' },
    { id: 'alimentacao', nome: 'Alimentação', icon: 'restaurant-outline' },
    { id: 'transporte', nome: 'Transporte', icon: 'car-outline' },
    { id: 'saude', nome: 'Saúde', icon: 'medkit-outline' },
    { id: 'educacao', nome: 'Educação', icon: 'school-outline' },
    { id: 'lazer', nome: 'Lazer', icon: 'game-controller-outline' },
    { id: 'contas', nome: 'Contas', icon: 'receipt-outline' },
    { id: 'outros', nome: 'Outros', icon: 'ellipsis-horizontal' },
  ],
  in: [
    { id: 'salario', nome: 'Salário', icon: 'briefcase-outline' },
    { id: 'freela', nome: 'Freelance', icon: 'cash-outline' },
    { id: 'investimentos', nome: 'Investimentos', icon: 'trending-up-outline' },
    { id: 'presente', nome: 'Presente', icon: 'gift-outline' },
    { id: 'outros_in', nome: 'Outros', icon: 'ellipsis-horizontal' },
  ],
};
export const ALL_CATEGORIES = [...CATEGORIES.out, ...CATEGORIES.in];
// Categorias automáticas (não aparecem para escolha manual)
const SPECIAL = [
  { id: 'fatura', nome: 'Pagamento de fatura', icon: 'card-outline' },
  { id: 'meta', nome: 'Meta de economia', icon: 'flag-outline' },
];
export const catById = (id) => ALL_CATEGORIES.find((c) => c.id === id) || SPECIAL.find((c) => c.id === id) || CATEGORIES.out[8];

export const ACCOUNT_TYPES = [
  { id: 'checking', nome: 'Conta corrente', icon: 'business-outline' },
  { id: 'savings', nome: 'Poupança', icon: 'shield-checkmark-outline' },
  { id: 'wallet', nome: 'Dinheiro', icon: 'cash-outline' },
  { id: 'investment', nome: 'Investimentos', icon: 'trending-up-outline' },
];
export const accountTypeById = (id) => ACCOUNT_TYPES.find((t) => t.id === id) || ACCOUNT_TYPES[0];
