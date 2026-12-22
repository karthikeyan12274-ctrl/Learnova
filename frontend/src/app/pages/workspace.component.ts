import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgFor, NgIf } from '@angular/common';
import { PlatformService, LearningItem } from '../services/platform.service';
import { FileVaultService } from '../services/file-vault.service';
import { DocViewerComponent } from '../components/doc-viewer.component';

type FormatFilter = 'all' | 'pdf' | 'docs' | 'images' | 'media' | 'other';

@Component({
  standalone: true,
  imports: [RouterLink, FormsModule, NgFor, NgIf, DocViewerComponent],
  template: `
    <div class="portal">
      <aside class="sidebar">
        <a routerLink="/" class="brand"><span class="brand-mark">L</span><b>learnova</b></a>
        <span class="side-label">Workspace</span>
        <a routerLink="/student" class="side-link">HOME <span>Overview</span></a>
        <a routerLink="/student/courses" class="side-link">BOOK <span>My Learning</span></a>
        <a routerLink="/student/assignments" class="side-link">TASK <span>Assignments</span></a>
        <a routerLink="/student/examinations" class="side-link" [class.active]="section === 'examinations'">TEST <span>Examinations</span></a>
        <a routerLink="/student/results" class="side-link">SCORE <span>My performance</span></a>
        <a routerLink="/student/library" class="side-link" [class.active]="section === 'library'">FILES <span>Digital Library</span></a>
        <a routerLink="/student/categories" class="side-link" [class.active]="section === 'categories'">TAG <span>Categories</span></a>
        <a routerLink="/student/materials" class="side-link" [class.active]="section === 'materials'">DOCS <span>Materials</span></a>
        <a routerLink="/student/settings" class="side-link">SET <span>Settings</span></a>
        <a routerLink="/student" class="logout">EXIT <span>Student home</span></a>
      </aside>

      <section class="portal-main">
        <header class="portal-bar">
          <b>Student portal</b>
          <div class="bar-actions"><span>Alerts</span><span class="avatar">JD</span></div>
        </header>

        <main class="portal-content">
          <div class="welcome">
            <div>
              <span class="eyebrow">Student portal</span>
              <h1>{{ title }}</h1>
              <p class="muted">
                {{ isDocSection
                  ? 'View PDFs, Word docs, slides, spreadsheets, images, text notes, and media directly in the Docs viewer.'
                  : 'Content added by the Admin portal is available here.' }}
              </p>
            </div>
            <a routerLink="/student" class="button">Back to overview</a>
          </div>

          <section class="panel" *ngIf="items.length">
            <div class="panel-head doc-toolbar">
              <h2>{{ title }}</h2>
              <div class="doc-toolbar-controls" *ngIf="isDocSection">
                <input class="search doc-search" type="search" placeholder="Search files..." [(ngModel)]="searchTerm">
                <span class="pill">{{ filteredItems().length }} / {{ items.length }}</span>
              </div>
              <span class="pill" *ngIf="!isDocSection">Admin content</span>
            </div>

            <div class="filter-pills" *ngIf="isDocSection">
              <button type="button" class="pill-btn" [class.active]="formatFilter === 'all'" (click)="formatFilter = 'all'">All</button>
              <button type="button" class="pill-btn" [class.active]="formatFilter === 'pdf'" (click)="formatFilter = 'pdf'">PDF</button>
              <button type="button" class="pill-btn" [class.active]="formatFilter === 'docs'" (click)="formatFilter = 'docs'">Docs &amp; Text</button>
              <button type="button" class="pill-btn" [class.active]="formatFilter === 'images'" (click)="formatFilter = 'images'">Images</button>
              <button type="button" class="pill-btn" [class.active]="formatFilter === 'media'" (click)="formatFilter = 'media'">Audio / Video</button>
              <button type="button" class="pill-btn" [class.active]="formatFilter === 'other'" (click)="formatFilter = 'other'">Other</button>
            </div>

            <div class="doc-row" *ngFor="let item of filteredItems()">
              <span class="fmt-badge" [class]="vault.describe(item.name, item.mimeType).badgeClass">
                {{ vault.describe(item.name, item.mimeType).label }}
              </span>
              <div class="doc-row-info">
                <b>{{ item.name }}</b>
                <small>
                  {{ item.kind }}
                  <span *ngIf="item.size"> · {{ vault.formatSize(item.size) }}</span>
                  <span *ngIf="item.url"> · Server file</span>
                  <span *ngIf="!item.url && item.localId"> · Ready in Docs viewer</span>
                  <span *ngIf="isDocSection && !item.url && !item.localId" class="warning-text">
                    · File unavailable (ask Admin to re-upload)
                  </span>
                </small>
              </div>
              <div class="doc-row-actions">
                <button
                  type="button"
                  class="button soft small-btn"
                  *ngIf="isDocSection"
                  (click)="previewItem = item">
                  View doc
                </button>
                <a
                  class="button outline small-btn"
                  *ngIf="item.url"
                  [href]="item.url"
                  target="_blank"
                  rel="noopener">
                  Download
                </a>
                <button
                  type="button"
                  class="button outline small-btn"
                  *ngIf="!item.url && item.localId"
                  (click)="downloadLocal(item)">
                  Download
                </button>
              </div>
            </div>

            <p class="muted empty-hint" *ngIf="isDocSection && !filteredItems().length">
              No files match your filter.
            </p>
          </section>

          <section class="panel empty-state" *ngIf="!items.length">
            <span class="empty-icon">L</span>
            <h2>No {{ title.toLowerCase() }} yet</h2>
            <p class="muted">When the Admin uploads PDFs, docs, or materials, they will appear here automatically.</p>
          </section>
        </main>
      </section>
    </div>

    <app-doc-viewer [item]="previewItem" (closed)="previewItem = null"></app-doc-viewer>
  `
})
export class WorkspaceComponent {
  private route = inject(ActivatedRoute);
  private service = inject(PlatformService);
  vault = inject(FileVaultService);

  section = '';
  title = 'Workspace';
  items: LearningItem[] = [];
  searchTerm = '';
  formatFilter: FormatFilter = 'all';
  previewItem: LearningItem | null = null;

  private labels: Record<string, string> = {
    assignments: 'Assignments',
    examinations: 'Examinations',
    exams: 'Examinations',
    library: 'Digital Library',
    settings: 'Settings',
    profile: 'My Profile',
    students: 'Students',
    categories: 'Categories',
    materials: 'Learning Materials',
    questions: 'Question Bank',
    analytics: 'Reports and Analytics',
    certificates: 'Certificate Management',
    announcements: 'Announcements'
  };

  constructor() {
    this.route.url.subscribe(segments => {
      this.section = segments[segments.length - 1]?.path || '';
      this.title = this.labels[this.section] || 'Workspace';
      this.searchTerm = '';
      this.formatFilter = 'all';
      this.loadItems();
    });
  }

  get isDocSection(): boolean {
    return this.section === 'library' || this.section === 'materials';
  }

  private loadItems() {
    const targetKind = this.section === 'library'
      ? 'LIBRARY'
      : this.section === 'materials'
        ? 'MATERIAL'
        : this.section === 'examinations' || this.section === 'exams'
          ? 'EXAM'
          : '';

    if (!targetKind) {
      this.items = [];
      return;
    }

    const localItems = this.service.studentMaterials().filter(item => item.kind === targetKind);
    this.items = localItems;

    if (this.isDocSection) {
      this.service.files(targetKind).subscribe({
        next: serverFiles => {
          const mapped: LearningItem[] = serverFiles.map(f => ({
            id: f.id,
            name: f.fileName,
            kind: f.kind,
            url: this.service.toAbsoluteUrl(f.url),
            mimeType: f.contentType,
            size: f.size,
            createdAt: f.createdAt
          }));
          const seenIds = new Set(mapped.map(m => m.id));
          const merged = [
            ...mapped,
            ...localItems.filter(l => !l.id || !seenIds.has(l.id))
          ];
          this.items = merged;
        },
        error: () => {
          // Keep local items when backend API isn't running
        }
      });
    }
  }

  filteredItems(): LearningItem[] {
    const term = this.searchTerm.trim().toLowerCase();
    return this.items.filter(item => {
      const info = this.vault.describe(item.name, item.mimeType);
      const matchesFormat = this.formatFilter === 'all' || info.category === this.formatFilter;
      const matchesSearch = !term || item.name.toLowerCase().includes(term) || info.label.toLowerCase().includes(term);
      return matchesFormat && matchesSearch;
    });
  }

  async downloadLocal(item: LearningItem) {
    if (!item.localId) return;
    const blob = await this.vault.getFile(item.localId);
    if (!blob) {
      this.previewItem = item;
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
