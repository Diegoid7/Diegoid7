import { create } from 'zustand';

interface CartItem {
  product_id: string;
  product_name: string;
  price: number;
  quantity: number;
  business_id: string;
  business_name: string;
}

interface CartState {
  items: CartItem[];
  businessId: string | null;
  businessName: string | null;
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getDeliveryFee: () => number;
  getGrandTotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  businessId: null,
  businessName: null,

  addItem: (item) => {
    const state = get();
    
    // If cart has items from different business, clear it
    if (state.businessId && state.businessId !== item.business_id) {
      set({ items: [], businessId: null, businessName: null });
    }
    
    const existingItem = state.items.find((i) => i.product_id === item.product_id);
    
    if (existingItem) {
      set({
        items: state.items.map((i) =>
          i.product_id === item.product_id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        ),
      });
    } else {
      set({
        items: [...state.items, { ...item, quantity: 1 }],
        businessId: item.business_id,
        businessName: item.business_name,
      });
    }
  },

  removeItem: (productId) => {
    const state = get();
    const newItems = state.items.filter((i) => i.product_id !== productId);
    set({
      items: newItems,
      businessId: newItems.length > 0 ? state.businessId : null,
      businessName: newItems.length > 0 ? state.businessName : null,
    });
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(productId);
      return;
    }
    set((state) => ({
      items: state.items.map((i) =>
        i.product_id === productId ? { ...i, quantity } : i
      ),
    }));
  },

  clearCart: () => {
    set({ items: [], businessId: null, businessName: null });
  },

  getTotal: () => {
    return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  },

  getDeliveryFee: () => 25,

  getGrandTotal: () => {
    return get().getTotal() + get().getDeliveryFee();
  },
}));
