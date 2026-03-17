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
  searching: '#FFA726',
  driver_assigned: '#42A5F5',
  driver_arriving: '#26A69A',
  in_progress: '#7E57C2',
  completed: '#66BB6A',
  cancelled: '#EF5350',
};

const statusLabels: Record<string, string> = {
  searching: 'Buscando chofer...',
  driver_assigned: 'Chofer asignado',
  driver_arriving: 'Chofer en camino',
  in_progress: 'En viaje',
  completed: 'Viaje completado',
  cancelled: 'Viaje cancelado',
};

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams();
  const [trip, setTrip] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const { user, refreshUser } = useAuthStore();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    loadTrip();
    const interval = setInterval(loadTrip, 5000);
    return () => clearInterval(interval);
  }, [id]);

  const loadTrip = async () => {
    try {
      const response = await api.getTrip(id as string);
      setTrip(response.data);
    } catch (error) {
      console.error('Error loading trip:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    try {
      await api.updateTripStatus(id as string, newStatus);
      loadTrip();
      refreshUser();
      if (newStatus === 'completed') {
        Alert.alert('¡Viaje completado!', 'Gracias por viajar con Iovoi');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Error al actualizar');
    }
  };

  const handleRate = async (stars: number) => {
    setRating(stars);
    try {
      await api.rateTrip(id as string, stars);
      Alert.alert('Gracias', '¡Tu calificación ha sido registrada!');
    } catch (error) {
      console.error('Error rating trip:', error);
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#0984E3" />
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <Text>Viaje no encontrado</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a2e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Viaje #{trip.id.slice(0, 8)}</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Status */}
        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, { backgroundColor: statusColors[trip.status] + '20' }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColors[trip.status] }]} />
            <Text style={[styles.statusText, { color: statusColors[trip.status] }]}>
              {statusLabels[trip.status]}
            </Text>
          </View>
          
          <Text style={styles.price}>${trip.estimated_price?.toFixed(2)}</Text>
        </View>

        {/* Map Placeholder */}
        <View style={styles.mapPlaceholder}>
          <Ionicons name="map" size={48} color="#0984E3" />
          <Text style={styles.mapText}>Ruta del viaje</Text>
          <Text style={styles.distanceText}>{trip.distance_km} km</Text>
        </View>

        {/* Route */}
        <View style={styles.section}>
          <View style={styles.routeContainer}>
            <View style={styles.routeIndicator}>
              <View style={styles.pickupDot} />
              <View style={styles.routeLine} />
              <View style={styles.destinationDot} />
            </View>
            
            <View style={styles.routeAddresses}>
              <View style={styles.routeAddress}>
                <Text style={styles.routeLabel}>Recogida</Text>
                <Text style={styles.routeText}>{trip.pickup_address}</Text>
              </View>
              <View style={styles.routeAddress}>
                <Text style={styles.routeLabel}>Destino</Text>
                <Text style={styles.routeText}>{trip.destination_address}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Driver Info */}
        {trip.driver_name && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tu chofer</Text>
            <View style={styles.driverCard}>
              <View style={styles.driverAvatar}>
                <Ionicons name="person" size={28} color="#0984E3" />
              </View>
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{trip.driver_name}</Text>
                <Text style={styles.vehicleInfo}>{trip.vehicle_info}</Text>
                <View style={styles.driverRating}>
                  <Ionicons name="star" size={14} color="#FFD93D" />
                  <Text style={styles.driverRatingText}>4.9</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.callButton}>
                <Ionicons name="call" size={24} color="#00B894" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Trip Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Información del viaje</Text>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Ionicons name="calendar" size={18} color="#666" />
              <Text style={styles.infoText}>
                {new Date(trip.created_at).toLocaleDateString('es-MX', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })}
              </Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="time" size={18} color="#666" />
              <Text style={styles.infoText}>
                {new Date(trip.created_at).toLocaleTimeString('es-MX', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </Text>
            </View>
          </View>
        </View>

        {/* Rating (for completed trips) */}
        {trip.status === 'completed' && !trip.rating && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Califica tu viaje</Text>
            <View style={styles.ratingContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => handleRate(star)}>
                  <Ionicons 
                    name={star <= rating ? 'star' : 'star-outline'} 
                    size={40} 
                    color={star <= rating ? '#FFD93D' : '#CCC'} 
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {trip.rating && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tu calificación</Text>
            <View style={styles.ratingContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Ionicons 
                  key={star}
                  name={star <= trip.rating ? 'star' : 'star-outline'} 
                  size={32} 
                  color={star <= trip.rating ? '#FFD93D' : '#CCC'} 
                />
              ))}
            </View>
          </View>
        )}

        {/* Actions for driver */}
        {user?.role === 'driver' && trip.status !== 'completed' && trip.status !== 'cancelled' && (
          <View style={styles.actionsSection}>
            {trip.status === 'driver_assigned' && (
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: '#26A69A' }]}
                onPress={() => handleUpdateStatus('driver_arriving')}
              >
                <Ionicons name="car" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>En camino al cliente</Text>
              </TouchableOpacity>
            )}
            {trip.status === 'driver_arriving' && (
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: '#7E57C2' }]}
                onPress={() => handleUpdateStatus('in_progress')}
              >
                <Ionicons name="play" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Iniciar viaje</Text>
              </TouchableOpacity>
            )}
            {trip.status === 'in_progress' && (
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: '#66BB6A' }]}
                onPress={() => handleUpdateStatus('completed')}
              >
                <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Completar viaje</Text>
              </TouchableOpacity>
            )}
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 15,
    fontWeight: '600',
  },
  price: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1a1a2e',
    marginTop: 16,
  },
  mapPlaceholder: {
    height: 150,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapText: {
    marginTop: 8,
    fontSize: 14,
    color: '#0984E3',
  },
  distanceText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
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
  routeContainer: {
    flexDirection: 'row',
  },
  routeIndicator: {
    width: 20,
    alignItems: 'center',
  },
  pickupDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#00B894',
  },
  routeLine: {
    flex: 1,
    width: 2,
    backgroundColor: '#E5E5E5',
    marginVertical: 8,
  },
  destinationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF6B35',
  },
  routeAddresses: {
    flex: 1,
    marginLeft: 16,
  },
  routeAddress: {
    marginBottom: 24,
  },
  routeLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  routeText: {
    fontSize: 14,
    color: '#1a1a2e',
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
  },
  driverAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverInfo: {
    flex: 1,
    marginLeft: 16,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  vehicleInfo: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  driverRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  driverRatingText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#333',
    marginLeft: 4,
  },
  callButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoRow: {
    flexDirection: 'row',
  },
  infoItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  actionsSection: {
    padding: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
