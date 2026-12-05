import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export type ExportResult = 'exported' | 'canceled';

/**
 * Export a text file (.json or .csv).
 * On the Android APK it writes to the app cache and opens the native Share/Save sheet.
 * In browsers it triggers a standard Blob download.
 * Returns 'canceled' when the user dismisses the native sheet (not an error).
 */
export async function exportTextFile(
  filename: string,
  content: string,
  mimeType: string,
): Promise<ExportResult> {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    try {
      await Share.share({
        title: filename,
        files: [written.uri],
        dialogTitle: 'Guardar o compartir respaldo',
      });
      return 'exported';
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/cancel/i.test(message)) return 'canceled';
      throw err;
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return 'exported';
}
