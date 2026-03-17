import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from '../services/api';

interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: string;
  wallet_balance: number;
  profile_image?: string;
  is_active: boolean;
  is_verified: boolean;
  rating: number;
  total_trips: number;
  total_deliveries: number;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; name: string; phone: string; role?: string }) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email: string, password: string) => {
    const response = await api.login(email, password);
    const { access_token, user } = response.data;
    
    await AsyncStorage.setItem('token', access_token);
    set({ user, token: access_token, isAuthenticated: true });
  },

  register: async (data) => {
    const response = await api.register(data);
    const { access_token, user } = response.data;
    
    await AsyncStorage.setItem('token', access_token);
    set({ user, token: access_token, isAuthenticated: true });
  },

  logout: async () => {
    await AsyncStorage.removeItem('token');
    set({ user: null, token: null, isAuthenticated: false });
  },

  loadUser: async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        const response = await api.getMe();
        set({ user: response.data, token, isAuthenticated: true, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      await AsyncStorage.removeItem('token');
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  },

  updateUser: (data) => {
    const currentUser = get().user;
    if (currentUser) {
      set({ user: { ...currentUser, ...data } });
    }
  },

  refreshUser: async () => {
    try {
      const response = await api.getMe();
      set({ user: response.data });
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  },
}));
