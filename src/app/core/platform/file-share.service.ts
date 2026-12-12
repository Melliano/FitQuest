import { Injectable } from '@angular/core';

/** How a file left the app: the share sheet, a download, or the person closed the sheet. */
export type SaveFileResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Saves and reads small text files. On an iPhone the share sheet is the way to put a file in
 * Files or iCloud Drive; elsewhere it falls back to a normal download.
 */
@Injectable({ providedIn: 'root' })
export class FileShareService {
  async saveTextFile(fileName: string, text: string): Promise<SaveFileResult> {
    const file = new File([text], fileName, { type: 'application/json' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: fileName });
        return 'shared';
      } catch (error: unknown) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return 'cancelled';
        }
        // Sharing failed for another reason: fall through to a download.
      }
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    return 'downloaded';
  }

  readTextFile(file: File): Promise<string> {
    return file.text();
  }
}
