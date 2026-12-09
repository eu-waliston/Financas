# Finanças – app Android em JavaScript (React Native + Expo)

## Como rodar
```bash
npx create-expo-app@latest financas --template blank
cd financas
npx expo install @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context @react-native-async-storage/async-storage @expo/vector-icons
# copie App.js e a pasta src/ deste projeto por cima dos arquivos gerados
npx expo start --android      # emulador ou Expo Go no celular
```

## Gerar o APK
```bash
npm i -g eas-cli && eas login
eas build:configure
eas build -p android --profile preview   # gera um .apk instalável
```

## Recursos
- Lançamentos de entrada/saída (criar, editar, excluir com toque longo)
- Resumo mensal com saldo, entradas, saídas e alertas de orçamento
- Navegação por mês, busca e filtro por tipo
- Orçamento por categoria com barra de progresso (verde, amarelo a 80%, vermelho ao estourar)
- Relatórios: 6 meses de entradas x saídas, gastos por categoria, exportação CSV
- Dados salvos no aparelho (AsyncStorage), funciona offline
