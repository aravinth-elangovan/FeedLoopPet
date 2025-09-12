import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Workspace } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';

interface AuthState {
  user: User | null;
  token: string | null;
  currentWorkspace: Workspace | null;
  workspaces: Workspace[];
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthActions {
  login: (email: string, password: string) => Promise<void>;
  register: (userData: { email: string; username: string; password: string; firstName?: string; lastName?: string }) => Promise<void>;
  logout: () => void;
  setCurrentWorkspace: (workspace: Workspace) => void;
  fetchWorkspaces: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      currentWorkspace: null,
      workspaces: [],
      isAuthenticated: false,
      isLoading: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          const response = await apiRequest('POST', '/api/auth/login', { email, password });
          const { user, token } = await response.json();
          
          set({ 
            user, 
            token, 
            isAuthenticated: true,
            isLoading: false 
          });

          // Set Authorization header for future requests
          await get().fetchWorkspaces();
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      register: async (userData) => {
        set({ isLoading: true });
        try {
          const response = await apiRequest('POST', '/api/auth/register', userData);
          const { user, token } = await response.json();
          
          set({ 
            user, 
            token, 
            isAuthenticated: true,
            isLoading: false 
          });

          // Set Authorization header and fetch workspaces
          await get().fetchWorkspaces();
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          currentWorkspace: null,
          workspaces: [],
          isAuthenticated: false,
          isLoading: false
        });
      },

      setCurrentWorkspace: (workspace: Workspace) => {
        set({ currentWorkspace: workspace });
      },

      fetchWorkspaces: async () => {
        const { token } = get();
        if (!token) return;

        try {
          const response = await fetch('/api/workspaces', {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          if (response.ok) {
            const workspaces = await response.json();
            set({ 
              workspaces,
              currentWorkspace: workspaces[0] || null
            });
          }
        } catch (error) {
          console.error('Failed to fetch workspaces:', error);
        }
      },

      refreshUser: async () => {
        const { token } = get();
        if (!token) return;

        try {
          const response = await fetch('/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          if (response.ok) {
            const { user } = await response.json();
            set({ user });
          } else if (response.status === 401) {
            // Token expired, logout
            get().logout();
          }
        } catch (error) {
          console.error('Failed to refresh user:', error);
        }
      },
    }),
    {
      name: 'feedloop-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        currentWorkspace: state.currentWorkspace,
        workspaces: state.workspaces,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
