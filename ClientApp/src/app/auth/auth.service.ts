import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

export interface UserProfile {
  id: number | string;
  fullName: string;
  email: string;
  role?: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
  message: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

const STORAGE_KEY = 'bhangerwale_auth';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly _session = signal<AuthResponse | null>(this.loadStoredSession());

  readonly currentUser = computed(() => this._session()?.user ?? null);
  readonly token = computed(() => this._session()?.token ?? null);
  readonly isAuthenticated = computed(() => this._session() !== null);

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', payload).pipe(
      tap((response) => this.persistSession(response, payload.rememberMe)),
    );
  }

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/register', payload).pipe(
      tap((response) => this.persistSession(response, true)),
    );
  }

  logout(): void {
    this._session.set(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  static extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0 || err.status === 504) {
        return 'Unable to reach the server. Please verify the API is running.';
      }
      const body = err.error;
      if (body && typeof body === 'object') {
        if ('message' in body && typeof body.message === 'string') {
          return body.message;
        }
        if ('errors' in body && body.errors && typeof body.errors === 'object') {
          const firstError = Object.values(body.errors as Record<string, string[]>).flat()[0];
          if (firstError) {
            return firstError;
          }
        }
      }
    }
    return fallback;
  }

  private persistSession(session: AuthResponse, rememberMe: boolean): void {
    this._session.set(session);
    if (typeof window === 'undefined') {
      return;
    }

    const serialized = JSON.stringify(session);
    if (rememberMe) {
      window.localStorage.setItem(STORAGE_KEY, serialized);
      window.sessionStorage.removeItem(STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(STORAGE_KEY, serialized);
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }

  private loadStoredSession(): AuthResponse | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const raw =
      window.localStorage.getItem(STORAGE_KEY) ?? window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as AuthResponse;
      if (parsed?.token && parsed?.user?.email) {
        return parsed;
      }
    } catch {
      // Ignore corrupted session data and clear it below.
    }

    window.localStorage.removeItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}
