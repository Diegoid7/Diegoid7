import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  ActivityIndicator,
  Alert
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as api from '../../src/services/api';
import { useAuthStore } from '../../src/store/authStore';

const statusColors: Record<string, string> = {
  pending: '#FFA726',
  confirmed: '#42A5F5',
  preparing: '#7E57C2',
  ready: '#26A69A',
  picked_up: '#5C6BC0',
  on_the_way: '#0984E3',
  delivered: '#66BB6A',
  cancelled: '#EF5350',
};

const statusLabels: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  preparing: 'Preparando',
  ready: 'Listo para recoger',
  picked_up: 'Recogido',
  on_the_way: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

const statusSteps = ['confirmed', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered'];

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    loadOrder();
    const interval = setInterval(loadOrder, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, [id]);

  const loadOrder = async () => {
    try {
      const response = await api.getOrder(id as string);
      setOrder(response.data);
    } catch (error) {
      console.error('Error loading order:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    try {
      await api.updateOrderStatus(id as string, newStatus);
      loadOrder();
      Alert.alert('Éxito', 'Estado actualizado');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Error al actualizar');
    }
  };

  const getCurrentStepIndex = () => {
    if (!order) return 0;
    return statusSteps.indexOf(order.status);
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <Text>Pedido no encontrado</Text>
      </View>
    );
  }

  const currentStep = getCurrentStepIndex();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a2e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pedido #{order.id.slice(0, 8)}</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Status */}
        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, { backgroundColor: statusColors[order.status] + '20' }]}>
            <Text style={[styles.statusText, { color: statusColors[order.status] }]}>
              {statusLabels[order.status]}
            </Text>
          </View>

          {order.status !== 'cancelled' && order.status !== 'delivered' && (
            <View style={styles.progressContainer}>
              {statusSteps.map((step, index) => (
                <View key={step} style={styles.progressStep}>
                  <View style={[
                    styles.progressDot,
                    index <= currentStep && styles.progressDotActive
                  ]}>
                    {index < currentStep && (
                      <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    )}
                  </View>
                  {index < statusSteps.length - 1 && (
                    <View style={[
                      styles.progressLine,
                      index < currentStep && styles.progressLineActive
                    ]} />
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Business Info */}
        <View style={styles.section}>
          <View style={styles.businessRow}>
            <View style={styles.businessIcon}>
              <Ionicons name="restaurant" size={24} color="#FF6B35" />
            </View>
            <View style={styles.businessInfo}>
              <Text style={styles.businessName}>{order.business_name}</Text>
              <Text style={styles.orderDate}>
                {new Date(order.created_at).toLocaleDateString('es-MX', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </Text>
            </View>
          </View>
        </View>

        {/* Delivery Person */}
        {order.delivery_person_name && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Repartidor</Text>
            <View style={styles.deliveryRow}>
              <View style={styles.deliveryAvatar}>
                <Ionicons name="bicycle" size={20} color="#0984E3" />
              </View>
              <View style={styles.deliveryInfo}>
                <Text style={styles.deliveryName}>{order.delivery_person_name}</Text>
                <Text style={styles.deliveryStatus}>En camino a ti</Text>
              </View>
              <TouchableOpacity style={styles.callButton}>
                <Ionicons name="call" size={20} color="#00B894" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Delivery Address */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Entrega en</Text>
          <View style={styles.addressRow}>
            <Ionicons name="location" size={20} color="#FF6B35" />
            <Text style={styles.addressText}>{order.delivery_address}</Text>
          </View>
        </View>

        {/* Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Productos</Text>
          {order.items.map((item: any, index: number) => (
            <View key={index} style={styles.itemRow}>
              <Text style={styles.itemQuantity}>{item.quantity}x</Text>
              <Text style={styles.itemName}>{item.product_name}</Text>
              <Text style={styles.itemPrice}>
                {item.price > 0 ? `$${(item.price * item.quantity).toFixed(2)}` : 'Gratis'}
              </Text>
            </View>
          ))}
        </View>

        {/* Summary */}
        <View style={styles.section}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>${order.subtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Envío</Text>
            <Text style={styles.summaryValue}>${order.delivery_fee.toFixed(2)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>${order.total.toFixed(2)}</Text>
          </View>
        </View>

        {/* Actions for delivery/business */}
        {(user?.role === 'delivery' || user?.role === 'business' || user?.role === 'admin') && 
         order.status !== 'delivered' && order.status !== 'cancelled' && (
          <View style={styles.actionsSection}>
            <Text style={styles.sectionTitle}>Acciones</Text>
            <View style={styles.actionsRow}>
              {order.status === 'confirmed' && (
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: '#7E57C2' }]}
                  onPress={() => handleUpdateStatus('preparing')}
                >
                  <Text style={styles.actionButtonText}>Preparando</Text>
                </TouchableOpacity>
              )}
              {order.status === 'preparing' && (
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: '#26A69A' }]}
                  onPress={() => handleUpdateStatus('ready')}
                >
                  <Text style={styles.actionButtonText}>Listo</Text>
                </TouchableOpacity>
              )}
              {order.status === 'ready' && (
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: '#5C6BC0' }]}
                  onPress={() => handleUpdateStatus('picked_up')}
                >
                  <Text style={styles.actionButtonText}>Recogido</Text>
                </TouchableOpacity>
              )}
              {order.status === 'picked_up' && (
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: '#0984E3' }]}
                  onPress={() => handleUpdateStatus('on_the_way')}
                >
                  <Text style={styles.actionButtonText}>En camino</Text>
                </TouchableOpacity>
              )}
              {order.status === 'on_the_way' && (
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: '#66BB6A' }]}
                  onPress={() => handleUpdateStatus('delivered')}
                >
                  <Text style={styles.actionButtonText}>Entregado</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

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
  statusSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: 20,
  },
  progressStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E5E5E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDotActive: {
    backgroundColor: '#66BB6A',
  },
  progressLine: {
    width: 30,
    height: 3,
    backgroundColor: '#E5E5E5',
  },
  progressLineActive: {
    backgroundColor: '#66BB6A',
  },
  section: {
    backgroundColor: '#FFFFFF',
    marginTop: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 12,
  },
  businessRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  businessIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFF5F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  businessInfo: {
    marginLeft: 12,
  },
  businessName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  orderDate: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  deliveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveryAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deliveryInfo: {
    flex: 1,
    marginLeft: 12,
  },
  deliveryName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  deliveryStatus: {
    fontSize: 13,
    color: '#666',
  },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  addressText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    marginLeft: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  itemQuantity: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF6B35',
    width: 30,
  },
  itemName: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  itemPrice: {
    fontSize: 14,
    color: '#666',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    color: '#333',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FF6B35',
  },
  actionsSection: {
    backgroundColor: '#FFFFFF',
    marginTop: 12,
    padding: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
