import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import * as api from '../../src/services/api';

export default function AdminDashboardScreen() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (user?.role !== 'admin') {
      Alert.alert('Acceso denegado', 'Solo administradores pueden acceder');
      router.back();
      return;
    }
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers()
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleToggleUser = async (userId: string) => {
    try {
      await api.toggleUserActive(userId);
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Error al actualizar');
    }
  };

  const handleSeedData = async () => {
    Alert.alert(
      'Regenerar datos',
      '¿Estás seguro? Esto borrará todos los datos existentes y creará nuevos datos de prueba.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Confirmar', 
          style: 'destructive',
          onPress: async () => {
            try {
              await api.seedData();
              Alert.alert('Éxito', 'Datos de prueba regenerados');
              loadData();
            } catch (error) {
              Alert.alert('Error', 'Error al regenerar datos');
            }
          }
        }
      ]
    );
  };

  const getRoleIcon = (role: string): keyof typeof Ionicons.glyphMap => {
    switch (role) {
      case 'admin': return 'shield';
      case 'delivery': return 'bicycle';
      case 'driver': return 'car';
      case 'business': return 'storefront';
      default: return 'person';
    }
  };

  const getRoleColor = (role: string): string => {
    switch (role) {
      case 'admin': return '#1a1a2e';
      case 'delivery': return '#FF6B35';
      case 'driver': return '#0984E3';
      case 'business': return '#6C5CE7';
      default: return '#00B894';
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#1a1a2e" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Panel de Admin</Text>
        <TouchableOpacity onPress={handleSeedData} style={styles.seedButton}>
          <Ionicons name="refresh" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1a1a2e']} />
        }
      >
        {/* Stats Overview */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: '#FF6B35' }]}>
            <Ionicons name="people" size={28} color="#FFFFFF" />
            <Text style={styles.statValue}>{stats?.total_users || 0}</Text>
            <Text style={styles.statLabel}>Usuarios</Text>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: '#0984E3' }]}>
            <Ionicons name="storefront" size={28} color="#FFFFFF" />
            <Text style={styles.statValue}>{stats?.total_businesses || 0}</Text>
            <Text style={styles.statLabel}>Negocios</Text>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: '#00B894' }]}>
            <Ionicons name="receipt" size={28} color="#FFFFFF" />
            <Text style={styles.statValue}>{stats?.total_orders || 0}</Text>
            <Text style={styles.statLabel}>Pedidos</Text>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: '#6C5CE7' }]}>
            <Ionicons name="car" size={28} color="#FFFFFF" />
            <Text style={styles.statValue}>{stats?.total_trips || 0}</Text>
            <Text style={styles.statLabel}>Viajes</Text>
          </View>
        </View>

        {/* Revenue */}
        <View style={styles.revenueCard}>
          <Text style={styles.revenueTitle}>Ingresos Totales</Text>
          <Text style={styles.revenueAmount}>${(stats?.total_revenue || 0).toFixed(2)}</Text>
          <View style={styles.revenueBreakdown}>
            <View style={styles.revenueItem}>
              <Ionicons name="restaurant" size={16} color="#FF6B35" />
              <Text style={styles.revenueItemText}>Pedidos: ${(stats?.total_order_revenue || 0).toFixed(2)}</Text>
            </View>
            <View style={styles.revenueItem}>
              <Ionicons name="car" size={16} color="#0984E3" />
              <Text style={styles.revenueItemText}>Viajes: ${(stats?.total_trip_revenue || 0).toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* Users List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Usuarios ({users.length})</Text>
          
          {users.map((u) => (
            <View key={u.id} style={styles.userCard}>
              <View style={[styles.userIcon, { backgroundColor: getRoleColor(u.role) + '20' }]}>
                <Ionicons name={getRoleIcon(u.role)} size={20} color={getRoleColor(u.role)} />
              </View>
              
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{u.name}</Text>
                <Text style={styles.userEmail}>{u.email}</Text>
                <View style={styles.userMeta}>
                  <View style={[styles.roleBadge, { backgroundColor: getRoleColor(u.role) + '20' }]}>
                    <Text style={[styles.roleText, { color: getRoleColor(u.role) }]}>{u.role}</Text>
                  </View>
                  <Text style={styles.userBalance}>${u.wallet_balance.toFixed(2)}</Text>
                </View>
              </View>
              
              <TouchableOpacity 
                style={[
                  styles.toggleButton,
                  !u.is_active && styles.toggleButtonInactive
                ]}
                onPress={() => handleToggleUser(u.id)}
              >
                <Ionicons 
                  name={u.is_active ? 'checkmark' : 'close'} 
                  size={18} 
                  color={u.is_active ? '#00B894' : '#EF5350'} 
                />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Credentials Info */}
        <View style={styles.credentialsCard}>
          <Text style={styles.credentialsTitle}>Credenciales de Prueba</Text>
          <View style={styles.credentialItem}>
            <Text style={styles.credentialRole}>Admin:</Text>
            <Text style={styles.credentialText}>admin@iovoi.mx / admin123</Text>
          </View>
          <View style={styles.credentialItem}>
            <Text style={styles.credentialRole}>Comercio:</Text>
            <Text style={styles.credentialText}>comercio@iovoi.mx / comercio123</Text>
          </View>
          <View style={styles.credentialItem}>
            <Text style={styles.credentialRole}>Cliente:</Text>
            <Text style={styles.credentialText}>cliente@iovoi.mx / cliente123</Text>
          </View>
          <View style={styles.credentialItem}>
            <Text style={styles.credentialRole}>Bots:</Text>
            <Text style={styles.credentialText}>Todos tienen contraseña: bot123</Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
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
    backgroundColor: '#1a1a2e',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  seedButton: {
    padding: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  statCard: {
    width: '47%',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  revenueCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  revenueTitle: {
    fontSize: 14,
    color: '#666',
  },
  revenueAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#1a1a2e',
    marginTop: 4,
  },
  revenueBreakdown: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 24,
  },
  revenueItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  revenueItemText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 6,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: 16,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  userIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  userEmail: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  roleText: {
    fontSize: 10,
    fontWeight: '600',
  },
  userBalance: {
    fontSize: 12,
    color: '#666',
  },
  toggleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleButtonInactive: {
    backgroundColor: '#FFEBEE',
  },
  credentialsCard: {
    backgroundColor: '#FFF8E1',
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFE082',
  },
  credentialsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F57C00',
    marginBottom: 12,
  },
  credentialItem: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  credentialRole: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    width: 70,
  },
  credentialText: {
    fontSize: 12,
    color: '#666',
    flex: 1,
  },
});
