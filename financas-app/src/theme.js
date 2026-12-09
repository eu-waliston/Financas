export const C = {
  ink: '#12212B', muted: '#66737C', paper: '#F4F6F7', card: '#FFFFFF', line: '#E3E8EA',
  primary: '#2F4BFF', in: '#0E9F6E', out: '#E5484D', warn: '#E0A100',
};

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
export const catById = (id) => ALL_CATEGORIES.find((c) => c.id === id) || CATEGORIES.out[8];
