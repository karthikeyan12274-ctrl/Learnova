import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgIf } from '@angular/common';
import { AuthService } from '../services/auth.service';

@Component({
  standalone: true,
  imports: [RouterLink, FormsModule, NgIf],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <a routerLink="/" class="back">← Back to home</a>
        <div class="auth-brand brand">
          <span class="brand-mark">L</span>
          <b>learnova <small>STUDIO</small></b>
        </div>
        <span class="eyebrow">Admin portal · Authorized only</span>
        <h1>Admin sign in</h1>
        <p class="muted">Upload courses, manage students, materials, channels, and exams.</p>

        <form (ngSubmit)="submit()">
          <label>
            Admin username or email
            <input type="text" name="username" [(ngModel)]="username" autocomplete="username" placeholder="admin" required>
          </label>
          <label>
            Password
            <input type="password" name="password" [(ngModel)]="password" autocomplete="current-password" placeholder="Enter password" required>
          </label>
          <p class="error" *ngIf="error">{{ error }}</p>
          <button type="submit" class="button full" [disabled]="loading">
            {{ loading ? 'Signing in...' : 'Sign in to Admin Portal' }}
          </button>
        </form>

        <div class="demo-hint">
          <span><b>Demo credentials:</b> <code>admin</code> / <code>admin</code></span>
          <small>Local preview login. Email accounts authenticate via the backend API.</small>
        </div>

        <p class="auth-foot">
          Students should use the <a routerLink="/student/login">Student sign in</a> page.
        </p>
      </div>
    </div>
  `
})
export class AdminLoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  username = '';
  password = '';
  error = '';
  loading = false;

  constructor() {
    if (this.auth.isAdmin()) {
      void this.router.navigateByUrl('/admin');
    } else if (this.auth.isStudent()) {
      void this.router.navigateByUrl('/student');
    }
  }

  submit() {
    this.error = '';
    this.loading = true;
    this.auth.login('ADMIN', this.username, this.password).subscribe(res => {
      this.loading = false;
      if (res.ok) {
        void this.router.navigateByUrl('/admin');
      } else {
        this.error = res.error || 'Sign in failed.';
      }
    });
  }
}
