import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private supabase: SupabaseClient;
  private currentUser = signal<User | null>(null);

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => !!this.currentUser());
  readonly isLoading = signal(true);

  /** Resolves when the initial session check is complete */
  readonly ready: Promise<void>;

  constructor(private router: Router) {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseAnonKey,
    );

    this.ready = this.initSession();

    this.supabase.auth.onAuthStateChange((event, session) => {
      const prevUser = this.currentUser();
      this.currentUser.set(session?.user ?? null);

      // Auto-redirect on sign in (e.g. after Google OAuth callback)
      if (!prevUser && session?.user && event === 'SIGNED_IN') {
        this.router.navigate(['/dashboard']);
      }
    });
  }

  private async initSession(): Promise<void> {
    try {
      const { data } = await this.supabase.auth.getSession();
      this.currentUser.set(data.session?.user ?? null);
    } finally {
      this.isLoading.set(false);
    }
  }

  async signUp(email: string, password: string) {
    const { data, error } = await this.supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  }

  async signIn(email: string, password: string) {
    const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async signInWithGoogle() {
    const { error } = await this.supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) throw error;
  }

  async signOut() {
    await this.supabase.auth.signOut();
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  async getAccessToken(): Promise<string | null> {
    const { data } = await this.supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }
}
