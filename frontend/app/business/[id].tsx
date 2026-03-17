import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as api from '../../src/services/api';
import { useCartStore } from '../../src/store/cartStore';
import ProductCard from '../../src/components/ProductCard';

const getCategoryColor = (category: string): string => {
  switch (category) {
    case 'restaurant': return '#FF6B35';
    case 'pharmacy': return '#00B894';
    case 'store': return '#6C5CE7';
    default: return '#0984E3';
  }
};

export default function BusinessDetailScreen() {
  const { id } = useLocalSearchParams();
  const [business, setBusiness] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { items, addItem, removeItem, businessId, getGrandTotal } = useCartStore();
  const insets = useSafeAreaInsets();

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const [bizRes, prodsRes] = await Promise.all([
        api.getBusiness(id as string),
        api.getBusinessProducts(id as string)
      ]);
      setBusiness(bizRes.data);
      setProducts(prodsRes.data);
    } catch (error) {
      console.error('Error loading business:', error);
    } finally {
      setLoading(false);
    }
  };

  const getProductQuantity = (productId: string) => {
    const item = items.find(i => i.product_id === productId);
    return item?.quantity || 0;
  };

  const handleAddProduct = (product: any) => {
    addItem({
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      business_id: business.id,
      business_name: business.name,
    });
  };

  const handleRemoveProduct = (productId: string) => {
    const item = items.find(i => i.product_id === productId);
    if (item && item.quantity > 1) {
      // Decrease quantity - need to implement in store
    } else {
      removeItem(productId);
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  if (!business) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <Text>Negocio no encontrado</Text>
      </View>
    );
  }

  const categoryColor = getCategoryColor(business.category);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a2e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{business.name}</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Business Info */}
        <View style={styles.businessInfo}>
          <View style={[styles.businessIcon, { backgroundColor: categoryColor + '20' }]}>
            <Ionicons 
              name={business.category === 'restaurant' ? 'restaurant' : 
                   business.category === 'pharmacy' ? 'medical' : 'storefront'} 
              size={40} 
              color={categoryColor} 
            />
          </View>
          <Text style={styles.businessName}>{business.name}</Text>
          <Text style={styles.businessDesc}>{business.description}</Text>
          
          <View style={styles.businessMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="star" size={16} color="#FFD93D" />
              <Text style={styles.metaText}>{business.rating.toFixed(1)}</Text>
            </View>
            <View style={styles.metaDot} />
            <View style={styles.metaItem}>
              <Ionicons name="location" size={16} color="#999" />
              <Text style={styles.metaText}>{business.address}</Text>
            </View>
          </View>

          {!business.is_open && (
            <View style={styles.closedBanner}>
              <Text style={styles.closedText}>Cerrado actualmente</Text>
            </View>
          )}
        </View>

        {/* Products */}
        <View style={styles.productsSection}>
          <Text style={styles.productsTitle}>Menú / Productos</Text>
          {products.length === 0 ? (
            <Text style={styles.noProducts}>No hay productos disponibles</Text>
          ) : (
            products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                quantity={getProductQuantity(product.id)}
                onAdd={() => handleAddProduct(product)}
                onRemove={() => handleRemoveProduct(product.id)}
              />
            ))
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Cart Footer */}
      {cartCount > 0 && businessId === business.id && (
        <View style={[styles.cartFooter, { paddingBottom: insets.bottom + 10 }]}>
          <TouchableOpacity 
            style={styles.cartButton}
            onPress={() => router.push('/order/checkout')}
          >
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
            <Text style={styles.cartButtonText}>Ver carrito</Text>
            <Text style={styles.cartTotal}>${getGrandTotal().toFixed(2)}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a2e',
    textAlign: 'center',
  },
  placeholder: {
    width: 32,
  },
  businessInfo: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  businessIcon: {
    width: 80,
    height: 80,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  businessName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a2e',
    textAlign: 'center',
  },
  businessDesc: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  businessMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 4,
  },
  metaDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CCC',
    marginHorizontal: 12,
  },
  closedBanner: {
    backgroundColor: '#FF6B6B20',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 16,
  },
  closedText: {
    color: '#FF6B6B',
    fontWeight: '600',
  },
  productsSection: {
    padding: 20,
  },
  productsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 16,
  },
  noProducts: {
    textAlign: 'center',
    color: '#999',
    paddingVertical: 40,
  },
  cartFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  cartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B35',
    padding: 16,
    borderRadius: 12,
  },
  cartBadge: {
    backgroundColor: '#FFFFFF',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: '#FF6B35',
    fontSize: 12,
    fontWeight: '700',
  },
  cartButtonText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
  cartTotal: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
