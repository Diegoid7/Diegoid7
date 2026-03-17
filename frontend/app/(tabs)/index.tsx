import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { useCartStore } from '../../src/store/cartStore';
import * as api from '../../src/services/api';
import BusinessCard from '../../src/components/BusinessCard';

const categories = [
  { id: 'restaurant', name: 'Restaurantes', icon: 'restaurant', color: '#FF6B35' },
  { id: 'pharmacy', name: 'Farmacias', icon: 'medical', color: '#00B894' },
  { id: 'store', name: 'Tiendas', icon: 'storefront', color: '#6C5CE7' },
];

export default function HomeScreen() {
  const { user, refreshUser } = useAuthStore();
  const { items } = useCartStore();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const loadData = async () => {
    try {
      const response = await api.getBusinesses();
      setBusinesses(response.data);
    } catch (error) {
      console.error('Error loading businesses:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
    refreshUser();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
    refreshUser();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hola, {user?.name?.split(' ')[0] || 'Usuario'}</Text>
          <Text style={styles.location}>
            <Ionicons name="location" size={12} color="#FF6B35" /> Chihuahua, México
          </Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity 
            style={styles.walletButton}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <Ionicons name="wallet" size={18} color="#6C5CE7" />
            <Text style={styles.walletText}>${(user?.wallet_balance || 0).toFixed(0)}</Text>
          </TouchableOpacity>
          {cartCount > 0 && (
            <TouchableOpacity 
              style={styles.cartButton}
              onPress={() => router.push('/order/checkout')}
            >
              <Ionicons name="cart" size={22} color="#FF6B35" />
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#FF6B35']} />
        }
      >
        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity 
            style={[styles.quickAction, { backgroundColor: '#0984E320' }]}
            onPress={() => router.push('/trip/new')}
          >
            <Ionicons name="car" size={28} color="#0984E3" />
            <Text style={styles.quickActionText}>Pedir viaje</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.quickAction, { backgroundColor: '#FF6B3520' }]}
            onPress={() => router.push('/(tabs)/explore')}
          >
            <Ionicons name="restaurant" size={28} color="#FF6B35" />
            <Text style={styles.quickActionText}>Pedir comida</Text>
          </TouchableOpacity>
        </View>

        {/* Categories */}
        <Text style={styles.sectionTitle}>Categorías</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryCard, { backgroundColor: cat.color + '15' }]}
              onPress={() => router.push({ pathname: '/(tabs)/explore', params: { category: cat.id } })}
            >
              <View style={[styles.categoryIcon, { backgroundColor: cat.color + '30' }]}>
                <Ionicons name={cat.icon as any} size={24} color={cat.color} />
              </View>
              <Text style={[styles.categoryName, { color: cat.color }]}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Featured Businesses */}
        <Text style={styles.sectionTitle}>Populares cerca de ti</Text>
        {loading ? (
          <ActivityIndicator size="large" color="#FF6B35" style={styles.loader} />
        ) : (
          <View style={styles.businessList}>
            {businesses.slice(0, 5).map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                onPress={() => router.push(`/business/${business.id}`)}
              />
            ))}
          </View>
        )}

        {/* Admin Button */}
        {user?.role === 'admin' && (
          <TouchableOpacity 
            style={styles.adminButton}
            onPress={() => router.push('/admin/dashboard')}
          >
            <Ionicons name="settings" size={20} color="#FFFFFF" />
            <Text style={styles.adminButtonText}>Panel de Administración</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  greeting: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  location: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6C5CE710',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  walletText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
    color: '#6C5CE7',
  },
  cartButton: {
    marginLeft: 12,
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#FF6B35',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
  quickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderRadius: 16,
  },
  quickActionText: {
    marginLeft: 12,
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  categoriesScroll: {
    paddingLeft: 20,
    marginBottom: 24,
  },
  categoryCard: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 16,
    marginRight: 12,
    minWidth: 100,
  },
  categoryIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '600',
  },
  businessList: {
    paddingHorizontal: 20,
  },
  loader: {
    marginVertical: 40,
  },
  adminButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a2e',
    marginHorizontal: 20,
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
  },
  adminButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
});
