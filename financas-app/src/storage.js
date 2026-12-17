// Única camada que fala com o armazenamento. Para trocar AsyncStorage por expo-sqlite,
// basta reimplementar loadData/saveData mantendo estas assinaturas.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { migrate, emptyData } from './logic';

const KEY = '@financas:v1'; // a versão do formato fica dentro do JSON (campo "version")
const CORRUPT_KEY = '@financas:corrompido';

export async function loadData() {
  let raw = null;
  try {
    raw = await AsyncStorage.getItem(KEY);
    return migrate(raw ? JSON.parse(raw) : null);
  } catch {
    // JSON ilegível: guarda uma cópia para recuperação e começa vazio
    if (raw) AsyncStorage.setItem(CORRUPT_KEY, raw).catch(() => {});
    return emptyData();
  }
}

export const saveData = (data) => AsyncStorage.setItem(KEY, JSON.stringify(data));

// Preferências deste aparelho (ficam fora do backup, pois notificações são por aparelho).
const SETTINGS_KEY = '@financas:config';
export const DEFAULT_SETTINGS = { remind: false, daysBefore: 1, hour: 9 };

export async function loadSettings() {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    return { ...DEFAULT_SETTINGS, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
export const saveSettings = (settings) => AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
