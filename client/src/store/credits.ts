import { create } from 'zustand';
import type { CreditTransaction } from '@shared/schema';

interface CreditState {
  available: number;
  used: number;
  recentTransactions: CreditTransaction[];
  isLoading: boolean;
}

interface CreditActions {
  fetchCredits: (workspaceId: string, token: string) => Promise<void>;
  fetchTransactions: (workspaceId: string, token: string) => Promise<void>;
  updateCredits: (available: number, used: number) => void;
}

export const useCreditStore = create<CreditState & CreditActions>((set, get) => ({
  available: 0,
  used: 0,
  recentTransactions: [],
  isLoading: false,

  fetchCredits: async (workspaceId: string, token: string) => {
    set({ isLoading: true });
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/credits`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const { credits, recentTransactions } = await response.json();
        set({ 
          available: credits.available,
          used: credits.used,
          recentTransactions,
          isLoading: false 
        });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Failed to fetch credits:', error);
      set({ isLoading: false });
    }
  },

  fetchTransactions: async (workspaceId: string, token: string) => {
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/credits/transactions`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const transactions = await response.json();
        set({ recentTransactions: transactions });
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
    }
  },

  updateCredits: (available: number, used: number) => {
    set({ available, used });
  },
}));
