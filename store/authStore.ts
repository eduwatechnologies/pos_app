import { create } from 'zustand';

type AuthState = {
  employeeName: string | null;
  login: (employeeName: string) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  employeeName: null,
  login: (employeeName) => set({ employeeName: employeeName.trim() || null }),
  logout: () => set({ employeeName: null }),
}));

