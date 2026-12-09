# Finanças

App de finanças pessoais para Android, feito com **React Native + Expo** e JavaScript puro. Registre entradas e saídas, acompanhe o saldo do mês, defina orçamentos por categoria e veja relatórios, tudo offline e sem cadastro.

![Plataforma](https://img.shields.io/badge/plataforma-Android-3DDC84?logo=android&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-Expo-2F4BFF?logo=expo&logoColor=white)
![Linguagem](https://img.shields.io/badge/linguagem-JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Licença](https://img.shields.io/badge/licença-MIT-blue)

## Recursos

- **Lançamentos:** criação, edição (toque) e exclusão (toque longo) de entradas e saídas, com categoria, descrição e data.
- **Resumo mensal:** saldo, total de entradas e saídas, últimos lançamentos e alerta quando uma categoria passa de 80% do orçamento.
- **Navegação por mês:** todas as telas respondem ao mês selecionado.
- **Busca e filtros:** por descrição, categoria e tipo (entrada ou saída).
- **Orçamentos:** limite por categoria de gasto, com barra de progresso (verde, amarela a partir de 80%, vermelha ao estourar).
- **Relatórios:** comparativo de entradas e saídas dos últimos 6 meses, gastos por categoria em percentual e exportação do mês em CSV.
- **Offline:** os dados ficam salvos no aparelho com AsyncStorage.

## Tecnologias

| Uso | Biblioteca |
| --- | --- |
| Framework | React Native com Expo |
| Navegação | React Navigation (bottom tabs) |
| Persistência | `@react-native-async-storage/async-storage` |
| Ícones | `@expo/vector-icons` (Ionicons) |
| Estado | Context API + `useReducer` |

## Estrutura

```
.
├── App.js                      # Navegação por abas, botão de novo lançamento
└── src/
    ├── store.js                # Estado global, persistência e totais do mês
    ├── theme.js                # Cores e categorias
    ├── utils.js                # Formatação de moeda e datas
    ├── components/
    │   ├── MonthPicker.js
    │   ├── TransactionForm.js  # Formulário de criar e editar
    │   └── TxRow.js
    └── screens/
        ├── Dashboard.js        # Resumo
        ├── Transactions.js     # Lançamentos
        ├── Budgets.js          # Orçamentos
        └── Reports.js          # Relatórios
```

## Como rodar

**Pré-requisitos:** [Node.js](https://nodejs.org) LTS e, para testar, o app Expo Go no celular ou um emulador Android.

```bash
# 1. Crie o projeto base
npx create-expo-app@latest financas --template blank
cd financas

# 2. Instale as dependências
npx expo install @react-navigation/native @react-navigation/bottom-tabs \
  react-native-screens react-native-safe-area-context \
  @react-native-async-storage/async-storage @expo/vector-icons

# 3. Copie App.js e a pasta src/ deste repositório por cima dos arquivos gerados

# 4. Inicie
npx expo start --android
```

Se você clonou este repositório já com `package.json`, basta rodar `npm install` e `npx expo start --android`.

## Gerar o APK

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```

O perfil `preview` gera um `.apk` instalável direto no aparelho. Para publicar na Play Store, use o perfil `production`, que gera um `.aab`.

## Como usar

1. Toque no botão **+** para registrar uma entrada ou saída.
2. Digite apenas os números do valor; os centavos entram sozinhos.
3. Em **Lançamentos**, toque para editar e segure para excluir.
4. Em **Orçamentos**, defina o limite mensal de cada categoria.
5. Em **Relatórios**, compartilhe o mês em CSV ou apague todos os dados.

## Roadmap

- [ ] Lançamentos recorrentes e parcelados
- [ ] Contas e cartões de crédito
- [ ] Metas de economia
- [ ] Seletor de data em calendário
- [ ] Backup e sincronização em nuvem
- [ ] Tema escuro

## Contribuindo

Contribuições são bem-vindas.

1. Faça um fork do projeto.
2. Crie uma branch: `git checkout -b feature/minha-melhoria`
3. Faça o commit: `git commit -m "Adiciona minha melhoria"`
4. Envie: `git push origin feature/minha-melhoria`
5. Abra um Pull Request.

## Licença

Distribuído sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.
