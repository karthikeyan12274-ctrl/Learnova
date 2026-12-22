import { Component, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { LearningItem } from '../services/platform.service';
import { FileVaultService, FormatInfo } from '../services/file-vault.service';

@Component({
  selector: 'app-doc-viewer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="doc-backdrop" *ngIf="item" (click)="closeViewer()">
      <div class="doc-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" [attr.aria-label]="item.name">
        <header class="doc-modal-head">
          <div class="doc-meta">
            <span class="fmt-badge" [class]="format.badgeClass">{{ format.label }}</span>
            <div class="doc-title-group">
              <strong [title]="item.name">{{ item.name }}</strong>
              <small>
                {{ item.kind }}
                <span *ngIf="item.size"> · {{ vault.formatSize(item.size) }}</span>
                <span> · {{ sourceLabel }}</span>
              </small>
            </div>
          </div>
          <div class="doc-actions">
            <a *ngIf="externalViewUrl" class="button outline small-btn" [href]="externalViewUrl" target="_blank" rel="noopener">
              Open in tab
            </a>
            <button type="button" class="button soft small-btn" *ngIf="canDownload" (click)="download()">
              Download
            </button>
            <button type="button" class="doc-close" (click)="closeViewer()" aria-label="Close document viewer">×</button>
          </div>
        </header>

        <div class="doc-modal-body">
          <div class="doc-state" *ngIf="loading">
            <p class="muted">Loading document preview...</p>
          </div>

          <div class="doc-state" *ngIf="!loading && errorMessage">
            <span class="fmt-badge large" [class]="format.badgeClass">{{ format.label }}</span>
            <h3>Preview unavailable</h3>
            <p class="muted">{{ errorMessage }}</p>
            <button type="button" class="button small-btn" *ngIf="canDownload" (click)="download()">
              Download {{ format.label }}
            </button>
          </div>

          <!-- PDF inline viewer -->
          <iframe
            *ngIf="!loading && !errorMessage && format.previewMode === 'pdf' && safeResourceUrl"
            class="doc-frame"
            [src]="safeResourceUrl"
            [title]="item.name">
          </iframe>

          <!-- Image viewer -->
          <div class="doc-image-wrap" *ngIf="!loading && !errorMessage && format.previewMode === 'image' && rawObjectUrl">
            <img [src]="rawObjectUrl" [alt]="item.name">
          </div>

          <!-- Video viewer -->
          <div class="doc-media-wrap" *ngIf="!loading && !errorMessage && format.previewMode === 'video' && rawObjectUrl">
            <video [src]="rawObjectUrl" controls preload="metadata"></video>
          </div>

          <!-- Audio viewer -->
          <div class="doc-state" *ngIf="!loading && !errorMessage && format.previewMode === 'audio' && rawObjectUrl">
            <span class="fmt-badge large" [class]="format.badgeClass">{{ format.label }}</span>
            <h3>{{ item.name }}</h3>
            <audio [src]="rawObjectUrl" controls style="width:min(480px,90%);margin-top:12px"></audio>
          </div>

          <!-- Plain text / Markdown / CSV / Code viewer -->
          <pre class="doc-text-view" *ngIf="!loading && !errorMessage && format.previewMode === 'text'">{{ textPreview }}</pre>

          <!-- Office documents (DOC/DOCX/PPT/PPTX/XLS/XLSX) -->
          <div class="doc-state" *ngIf="!loading && !errorMessage && format.previewMode === 'office'">
            <span class="fmt-badge large" [class]="format.badgeClass">{{ format.label }}</span>
            <h3>{{ item.name }}</h3>
            <p class="muted" style="max-width:480px">
              {{ format.label }} files cannot be rendered natively inside the browser when stored locally.
              Download to open it in Microsoft Office, LibreOffice, or Google Docs.
            </p>
            <div class="doc-state-actions">
              <button type="button" class="button" *ngIf="canDownload" (click)="download()">
                Download {{ format.label }}
              </button>
              <a *ngIf="googleDocsUrl" class="button outline" [href]="googleDocsUrl" target="_blank" rel="noopener">
                View in Google Docs
              </a>
            </div>
          </div>

          <!-- Fallback for other formats -->
          <div class="doc-state" *ngIf="!loading && !errorMessage && format.previewMode === 'other'">
            <span class="fmt-badge large" [class]="format.badgeClass">{{ format.label }}</span>
            <h3>{{ item.name }}</h3>
            <p class="muted">This format does not have an inline preview. Download the file to open it on your device.</p>
            <button type="button" class="button" *ngIf="canDownload" (click)="download()">Download file</button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DocViewerComponent implements OnChanges, OnDestroy {
  @Input() item: LearningItem | null = null;
  @Output() closed = new EventEmitter<void>();

  vault = inject(FileVaultService);
  private sanitizer = inject(DomSanitizer);

  format: FormatInfo = this.vault.describe('');
  loading = false;
  errorMessage = '';
  rawObjectUrl: string | null = null;
  safeResourceUrl: SafeResourceUrl | null = null;
  externalViewUrl: string | null = null;
  googleDocsUrl: string | null = null;
  textPreview = '';
  canDownload = false;
  sourceLabel = 'File';
  private revokedUrl: string | null = null;
  private activeBlob: Blob | null = null;

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.item) this.closeViewer();
  }

  ngOnChanges() {
    this.cleanup();
    if (!this.item) return;
    this.format = this.vault.describe(this.item.name, this.item.mimeType);
    void this.loadContent(this.item);
  }

  ngOnDestroy() {
    this.cleanup();
  }

  closeViewer() {
    this.cleanup();
    this.closed.emit();
  }

  private async loadContent(item: LearningItem) {
    this.loading = true;
    this.errorMessage = '';

    // 1. Try local IndexedDB blob first (works offline / without backend)
    if (item.localId) {
      this.sourceLabel = 'Stored in browser';
      try {
        const blob = await this.vault.getFile(item.localId);
        if (!blob) {
          this.errorMessage = 'This file was removed or is only available on the device/browser where the Admin uploaded it.';
          this.loading = false;
          return;
        }
        await this.bindBlob(blob, item);
        this.loading = false;
        return;
      } catch {
        this.errorMessage = 'Could not read this file from local browser storage.';
        this.loading = false;
        return;
      }
    }

    // 2. Otherwise use the server/remote URL
    if (item.url) {
      this.sourceLabel = 'Server file';
      this.canDownload = true;
      const inlineUrl = this.withInlineParam(item.url);
      this.externalViewUrl = inlineUrl;

      if (this.isPublicHttpUrl(item.url) && this.format.previewMode === 'office') {
        this.googleDocsUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(item.url)}`;
      }

      if (this.format.previewMode === 'pdf') {
        this.safeResourceUrl = this.sanitizer.bypassSecurityTrustResourceUrl(inlineUrl);
        this.loading = false;
        return;
      }
      if (this.format.previewMode === 'image' || this.format.previewMode === 'video' || this.format.previewMode === 'audio') {
        this.rawObjectUrl = inlineUrl;
        this.loading = false;
        return;
      }
      if (this.format.previewMode === 'text') {
        try {
          const resp = await fetch(inlineUrl);
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          this.textPreview = await resp.text();
        } catch {
          this.errorMessage = 'Could not load text preview from server. Use Download or Open in tab.';
        }
        this.loading = false;
        return;
      }
      this.loading = false;
      return;
    }

    // 3. Legacy entry without URL or local blob
    this.sourceLabel = 'No file data';
    this.errorMessage = 'Only the file name was saved previously (no file bytes or URL). Please re-upload this file from the Admin Content Studio to enable Docs viewing and downloading.';
    this.loading = false;
  }

  private async bindBlob(blob: Blob, item: LearningItem) {
    const needsTypedMime = !blob.type || blob.type === 'application/octet-stream';
    const typedBlob = needsTypedMime ? new Blob([blob], { type: this.format.mimeType }) : blob;
    this.activeBlob = typedBlob;
    this.canDownload = true;

    if (this.format.previewMode === 'text') {
      const text = await typedBlob.text();
      this.textPreview = text.length > 250_000 ? `${text.slice(0, 250_000)}\n\n… (truncated preview, click Download for full file)` : text;
      const url = URL.createObjectURL(typedBlob);
      this.revokedUrl = url;
      this.externalViewUrl = url;
      return;
    }

    if (this.format.previewMode === 'pdf' || this.format.previewMode === 'image' || this.format.previewMode === 'video' || this.format.previewMode === 'audio') {
      const url = URL.createObjectURL(typedBlob);
      this.revokedUrl = url;
      this.rawObjectUrl = url;
      this.externalViewUrl = url;
      this.safeResourceUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
      return;
    }

    // Office / other — keep download ready
    const url = URL.createObjectURL(typedBlob);
    this.revokedUrl = url;
    this.rawObjectUrl = url;
    if (item.url && this.isPublicHttpUrl(item.url)) {
      this.googleDocsUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(item.url)}`;
    }
  }

  download() {
    if (!this.item) return;
    if (this.activeBlob) {
      const url = URL.createObjectURL(this.activeBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = this.item.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    if (this.item.url) {
      const a = document.createElement('a');
      a.href = this.item.url;
      a.download = this.item.name;
      a.target = '_blank';
      a.click();
    }
  }

  private withInlineParam(url: string): string {
    if (!url.includes('/api/files/')) return url;
    return url.includes('?') ? `${url}&inline=true` : `${url}?inline=true`;
  }

  private isPublicHttpUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      return (parsed.protocol === 'https:' || parsed.protocol === 'http:')
        && !['localhost', '127.0.0.1'].includes(parsed.hostname);
    } catch {
      return false;
    }
  }

  private cleanup() {
    if (this.revokedUrl) {
      URL.revokeObjectURL(this.revokedUrl);
      this.revokedUrl = null;
    }
    this.rawObjectUrl = null;
    this.safeResourceUrl = null;
    this.externalViewUrl = null;
    this.googleDocsUrl = null;
    this.textPreview = '';
    this.activeBlob = null;
    this.canDownload = false;
    this.errorMessage = '';
    this.loading = false;
  }
}
