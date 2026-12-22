import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';

export type PortalRole = 'STUDENT' | 'ADMIN';

export interface LoginResult {
  ok: boolean;
  role?: PortalRole;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  currentRole(): PortalRole | null {
    const token = localStorage.getItem('learnova_token') || '';
    if (token) {
      const roles = this.decodeJwtRoles(token);
      if (roles.some(r => r === 'ADMIN' || r === 'ROLE_ADMIN')) return 'ADMIN';
      if (roles.some(r => r === 'STUDENT' || r === 'ROLE_STUDENT')) return 'STUDENT';
    }
    const stored = (localStorage.getItem('learnova_role') || '').toUpperCase();
    if (stored === 'ADMIN' || stored === 'STUDENT') return stored;
    return null;
  }

  currentUser(): string {
    return localStorage.getItem('learnova_user') || (this.currentRole() === 'ADMIN' ? 'admin' : 'student');
  }

  isAdmin(): boolean {
    return this.currentRole() === 'ADMIN';
  }

  isStudent(): boolean {
    return this.currentRole() === 'STUDENT';
  }

  login(portal: PortalRole, rawUsername: string, rawPassword: string): Observable<LoginResult> {
    const username = (rawUsername || '').trim();
    const password = rawPassword || '';
    if (!username || !password) {
      return of({ ok: false, error: 'Please enter both username and password.' });
    }

    // Development / demo credentials requested for the two portals
    if (portal === 'ADMIN' && username.toLowerCase() === 'admin' && password === 'admin') {
      localStorage.removeItem('learnova_token');
      localStorage.setItem('learnova_role', 'ADMIN');
      localStorage.setItem('learnova_user', 'admin');
      return of({ ok: true, role: 'ADMIN' });
    }
    if (portal === 'STUDENT' && username.toLowerCase() === 'student' && password === 'student') {
      localStorage.removeItem('learnova_token');
      localStorage.setItem('learnova_role', 'STUDENT');
      localStorage.setItem('learnova_user', 'student');
      return of({ ok: true, role: 'STUDENT' });
    }

    // Prevent cross-portal demo login with clear guidance
    if (portal === 'ADMIN' && username.toLowerCase() === 'student') {
      return of({ ok: false, error: 'Student accounts cannot access the Admin portal.' });
    }
    if (portal === 'STUDENT' && username.toLowerCase() === 'admin') {
      return of({ ok: false, error: 'Please use the Admin login page for admin accounts.' });
    }

    // If an email is entered, try the Spring Boot JWT auth endpoint
    if (username.includes('@')) {
      return this.http.post<{ token: string; email: string; role: string }>(
        `${this.api}/auth/login`,
        { email: username, password }
      ).pipe(
        map(res => {
          const normalized = (res.role || '').toUpperCase();
          const role: PortalRole | null = normalized.includes('ADMIN')
            ? 'ADMIN'
            : normalized.includes('STUDENT')
              ? 'STUDENT'
              : null;
          if (role !== portal) {
            return { ok: false, error: `This account is not authorized for the ${portal.toLowerCase()} portal.` };
          }
          localStorage.setItem('learnova_token', res.token);
          localStorage.setItem('learnova_role', role);
          localStorage.setItem('learnova_user', res.email);
          return { ok: true, role };
        }),
        catchError(() => of({ ok: false, error: 'Invalid credentials or backend server unavailable.' }))
      );
    }

    return of({
      ok: false,
      error: portal === 'ADMIN'
        ? 'Invalid admin username or password.'
        : 'Invalid student username or password.'
    });
  }

  logout(): void {
    localStorage.removeItem('learnova_token');
    localStorage.removeItem('learnova_role');
    localStorage.removeItem('learnova_user');
  }

  private decodeJwtRoles(token: string): string[] {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return [];
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64)) as Record<string, unknown>;
      const raw = payload['roles'] ?? payload['role'] ?? payload['authorities'];
      if (typeof raw === 'string') return [raw.toUpperCase()];
      if (Array.isArray(raw)) return raw.map(r => String(r).toUpperCase());
      return [];
    } catch {
      return [];
    }
  }
}
