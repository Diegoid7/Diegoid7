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
import * as api from '../../src/services/api';

const statusColors: Record<string, string> = {
  searching: '#FFA726',
  driver_assigned: '#42A5F5',
  driver_arriving: '#26A69A',
  in_progress: '#7E57C2',
  completed: '#66BB6A',
  cancelled: '#EF5350',
};

const statusLabels: Record<string, string> = {
  searching: 'Buscando chofer',
  driver_assigned: 'Chofer asignado',
  driver_arriving: 'Chofer en camino',
  in_progress: 'En viaje',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

export default function TripsScreen() {
  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  const loadTrips = async () => {
    try {
      const response = await api.getTrips();
      setTrips(response.data);
    } catch (error) {
      console.error('Error loading trips:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadTrips();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Mis Viajes</Text>
        <TouchableOpacity 
          style={styles.newTripButton}
          onPress={() => router.push('/trip/new')}
        >
          <Ionicons name="add" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0984E3']} />
        }
      >
        {loading ? (
          <ActivityIndicator size="large" color="#0984E3" style={styles.loader} />
        ) : trips.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="car" size={48} color="#CCC" />
            </View>
            <Text style={styles.emptyTitle}>Sin viajes aún</Text>
            <Text style={styles.emptyText}>Solicita tu primer viaje y llégate a donde necesites</Text>
            <TouchableOpacity 
              style={styles.newTripButtonLarge}
              onPress={() => router.push('/trip/new')}
            >
              <Ionicons name="car" size={20} color="#FFFFFF" />
              <Text style={styles.newTripButtonText}>Solicitar viaje</Text>
            </TouchableOpacity>
          </View>
        ) : (
          trips.map((trip) => (
            <TouchableOpacity
              key={trip.id}
              style={styles.tripCard}
              onPress={() => router.push(`/trip/${trip.id}`)}
            >
              <View style={styles.tripHeader}>
                <View style={[styles.statusBadge, { backgroundColor: statusColors[trip.status] + '20' }]}>
                  <View style={[styles.statusDot, { backgroundColor: statusColors[trip.status] }]} />
                  <Text style={[styles.statusText, { color: statusColors[trip.status] }]}>
                    {statusLabels[trip.status]}
                  </Text>
                </View>
                <Text style={styles.tripPrice}>${trip.estimated_price?.toFixed(2)}</Text>
              </View>

              <View style={styles.tripRoute}>
                <View style={styles.routePoint}>
                  <View style={styles.routeDotGreen} />
                  <Text style={styles.routeText} numberOfLines={1}>{trip.pickup_address}</Text>
                </View>
                <View style={styles.routeLine} />
                <View style={styles.routePoint}>
                  <View style={styles.routeDotRed} />
                  <Text style={styles.routeText} numberOfLines={1}>{trip.destination_address}</Text>
                </View>
              </View>

              {trip.driver_name && (
                <View style={styles.driverInfo}>
                  <View style={styles.driverAvatar}>
                    <Ionicons name="person" size={16} color="#666" />
                  </View>
                  <View style={styles.driverDetails}>
                    <Text style={styles.driverName}>{trip.driver_name}</Text>
                    <Text style={styles.vehicleInfo}>{trip.vehicle_info}</Text>
                  </View>
                </View>
              )}

              <View style={styles.tripFooter}>
                <Text style={styles.tripDate}>
                  {new Date(trip.created_at).toLocaleDateString('es-MX', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </Text>
                <Text style={styles.tripDistance}>{trip.distance_km} km</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  newTripButton: {
    backgroundColor: '#0984E3',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
  },
  loader: {
    marginVertical: 40,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  newTripButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0984E3',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  newTripButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
  tripCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tripPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  tripRoute: {
    marginBottom: 16,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routeDotGreen: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#00B894',
    marginRight: 12,
  },
  routeDotRed: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FF6B35',
    marginRight: 12,
  },
  routeLine: {
    width: 2,
    height: 20,
    backgroundColor: '#E5E5E5',
    marginLeft: 4,
    marginVertical: 4,
  },
  routeText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  driverAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E5E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverDetails: {
    marginLeft: 12,
  },
  driverName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  vehicleInfo: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  tripFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tripDate: {
    fontSize: 12,
    color: '#999',
  },
  tripDistance: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
});
