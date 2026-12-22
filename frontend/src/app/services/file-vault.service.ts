import { Injectable } from '@angular/core';

export type PreviewMode = 'pdf' | 'image' | 'video' | 'audio' | 'text' | 'office' | 'other';

export interface FormatInfo {
  ext: string;
  label: string;
  badgeClass: string;
  category: 'pdf' | 'docs' | 'images' | 'media' | 'other';
  previewMode: PreviewMode;
  mimeType: string;
}

const DB_NAME = 'learnova_files_db';
const DB_VERSION = 1;
const STORE_NAME = 'files';

const TEXT_EXTENSIONS = new Set([
  'txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'xml', 'log',
  'js', 'ts', 'jsx', 'tsx', 'html', 'htm', 'css', 'scss',
  'java', 'py', 'sql', 'yml', 'yaml', 'sh', 'ini'
]);

const OFFICE_EXTENSIONS = new Set(['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'odp', 'ods', 'rtf']);
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg']);
const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'ogg', 'mov', 'm4v']);
const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'm4a', 'aac', 'flac', 'oga']);

@Injectable({ providedIn: 'root' })
export class FileVaultService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private openDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return this.dbPromise;
  }

  async saveFile(id: string, file: Blob): Promise<void> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(file, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async getFile(id: string): Promise<Blob | null> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
  }

  async deleteFile(id: string): Promise<void> {
    const db = await this.openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  extensionOf(fileName: string): string {
    const clean = (fileName || '').split('?')[0].split('#')[0];
    const idx = clean.lastIndexOf('.');
    return idx >= 0 ? clean.slice(idx + 1).toLowerCase() : '';
  }

  describe(fileName: string, mimeType?: string): FormatInfo {
    const ext = this.extensionOf(fileName);
    const mime = (mimeType || '').toLowerCase();

    if (ext === 'pdf' || mime === 'application/pdf') {
      return { ext: ext || 'pdf', label: 'PDF', badgeClass: 'fmt-pdf', category: 'pdf', previewMode: 'pdf', mimeType: 'application/pdf' };
    }
    if (OFFICE_EXTENSIONS.has(ext) || mime.includes('wordprocessingml') || mime.includes('presentationml') || mime.includes('spreadsheetml') || mime === 'application/msword') {
      const label = (ext || 'doc').toUpperCase();
      const cls = ext.startsWith('ppt') ? 'fmt-ppt' : ext.startsWith('xls') || ext === 'ods' ? 'fmt-xls' : 'fmt-doc';
      return { ext, label, badgeClass: cls, category: 'docs', previewMode: 'office', mimeType: mimeType || 'application/octet-stream' };
    }
    if (IMAGE_EXTENSIONS.has(ext) || mime.startsWith('image/')) {
      return { ext: ext || 'img', label: (ext || 'IMG').toUpperCase(), badgeClass: 'fmt-img', category: 'images', previewMode: 'image', mimeType: mimeType || `image/${ext === 'jpg' ? 'jpeg' : ext || 'png'}` };
    }
    if (VIDEO_EXTENSIONS.has(ext) || mime.startsWith('video/')) {
      return { ext: ext || 'mp4', label: (ext || 'VID').toUpperCase(), badgeClass: 'fmt-media', category: 'media', previewMode: 'video', mimeType: mimeType || `video/${ext || 'mp4'}` };
    }
    if (AUDIO_EXTENSIONS.has(ext) || mime.startsWith('audio/')) {
      return { ext: ext || 'mp3', label: (ext || 'AUD').toUpperCase(), badgeClass: 'fmt-media', category: 'media', previewMode: 'audio', mimeType: mimeType || `audio/${ext || 'mpeg'}` };
    }
    if (TEXT_EXTENSIONS.has(ext) || mime.startsWith('text/') || mime === 'application/json' || mime === 'application/xml') {
      return { ext: ext || 'txt', label: (ext || 'TXT').toUpperCase(), badgeClass: 'fmt-txt', category: 'docs', previewMode: 'text', mimeType: mimeType || 'text/plain' };
    }
    return { ext: ext || 'file', label: (ext || 'FILE').toUpperCase(), badgeClass: 'fmt-other', category: 'other', previewMode: 'other', mimeType: mimeType || 'application/octet-stream' };
  }

  formatSize(bytes?: number): string {
    if (bytes === undefined || bytes === null || Number.isNaN(bytes) || bytes < 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
}
