import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'https://iovoi-preview.preview.emergentagent.com';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const login = (email: string, password: string) =>
  api.post('/auth/login', { email, password });

export const register = (data: {
  email: string;
  password: string;
  name: string;
  phone: string;
  role?: string;
}) => api.post('/auth/register', data);

export const getMe = () => api.get('/auth/me');

export const updateMe = (data: { name?: string; phone?: string; profile_image?: string }) =>
  api.put('/auth/me', data);

// Businesses
export const getBusinesses = (category?: string, search?: string) => {
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (search) params.append('search', search);
  return api.get(`/businesses?${params.toString()}`);
};

export const getBusiness = (id: string) => api.get(`/businesses/${id}`);

export const getBusinessProducts = (id: string) => api.get(`/businesses/${id}/products`);

// Products
export const getProducts = (category?: string) => {
  const params = category ? `?category=${category}` : '';
  return api.get(`/products${params}`);
};

// Orders
export const createOrder = (data: {
  business_id: string;
  items: { product_id: string; product_name: string; quantity: number; price: number }[];
  delivery_address: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  notes?: string;
}) => api.post('/orders', data);

export const getOrders = () => api.get('/orders');

export const getOrder = (id: string) => api.get(`/orders/${id}`);

export const updateOrderStatus = (id: string, status: string) =>
  api.put(`/orders/${id}/status?status=${status}`);

// Trips
export const createTrip = (data: {
  pickup_address: string;
  pickup_latitude?: number;
  pickup_longitude?: number;
  destination_address: string;
  destination_latitude?: number;
  destination_longitude?: number;
}) => api.post('/trips', data);

export const getTrips = () => api.get('/trips');

export const getTrip = (id: string) => api.get(`/trips/${id}`);

export const updateTripStatus = (id: string, status: string) =>
  api.put(`/trips/${id}/status?status=${status}`);

export const rateTrip = (id: string, rating: number) =>
  api.put(`/trips/${id}/rate?rating=${rating}`);

// Wallet
export const getWalletBalance = () => api.get('/wallet/balance');

export const getTransactions = () => api.get('/wallet/transactions');

export const deposit = (amount: number) => api.post('/wallet/deposit', { amount });

export const transfer = (recipient_email: string, amount: number, note?: string) =>
  api.post('/wallet/transfer', { recipient_email, amount, note });

// Admin
export const getAdminStats = () => api.get('/admin/stats');

export const getAdminUsers = () => api.get('/admin/users');

export const toggleUserActive = (id: string) => api.put(`/admin/users/${id}/toggle-active`);

// Seed
export const seedData = () => api.post('/seed');

// Payments
export const getPaymentConfig = () => api.get('/payments/config');

export const createPaymentOrder = (amount: number, payment_method: string, description?: string) =>
  api.post('/payments/create-order', { amount, payment_method, description });

export const confirmPayment = (payment_id: string) =>
  api.post(`/payments/confirm/${payment_id}`);

export const getPendingPayments = () => api.get('/payments/pending');

export default api;
