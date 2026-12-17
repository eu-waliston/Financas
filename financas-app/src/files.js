import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { migrate } from './logic';
import { todayISO } from './utils';

async function shareText(name, text, mimeType) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartilhamento indisponível neste aparelho.');
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

// BOM no início para o Excel abrir os acentos corretamente
export const shareCSV = (month, csv) => shareText(`financas-${month}.csv`, '\uFEFF' + csv, 'text/csv');
export const shareBackup = (data) => shareText(`financas-backup-${todayISO()}.json`, JSON.stringify(data), 'application/json');

export async function pickBackup() {
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (res.canceled) return null;
  const text = await new File(res.assets[0].uri).text();
  return migrate(JSON.parse(text));
}
