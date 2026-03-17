import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import * as api from '../../src/services/api';
import * as Location from 'expo-location';

export default function NewTripScreen() {
  const [pickupAddress, setPickupAddress] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{lat: number, lng: number} | null>(null);
  const { user, refreshUser } = useAuthStore();
  const insets = useSafeAreaInsets();

  // Simulated price calculation
  const estimatedPrice = pickupAddress && destinationAddress ? 45.00 : 0;
  const estimatedTime = '15-20 min';

  useEffect(() => {
    requestLocationPermission();
  }, []);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        getCurrentLocation();
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
    }
  };

  const getCurrentLocation = async () => {
    setGettingLocation(true);
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      
      setCurrentLocation({
        lat: location.coords.latitude,
        lng: location.coords.longitude
      });

      // Reverse geocode to get address
      const addresses = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude
      });

      if (addresses.length > 0) {
        const addr = addresses[0];
        const formattedAddress = `${addr.street || ''} ${addr.streetNumber || ''}, ${addr.district || addr.subregion || ''}, ${addr.city || 'Chihuahua'}`.trim();
        setPickupAddress(formattedAddress || 'Mi ubicación actual, Chihuahua');
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'No se pudo obtener tu ubicación. Por favor ingresa la dirección manualmente.');
    } finally {
      setGettingLocation(false);
    }
  };

  const handleRequestTrip = async () => {
    if (!pickupAddress || !destinationAddress) {
      Alert.alert('Error', 'Por favor completa ambas direcciones');
      return;
    }

    if ((user?.wallet_balance || 0) < estimatedPrice) {
      Alert.alert('Saldo insuficiente', 'No tienes suficiente saldo en tu monedero');
      return;
    }

    setLoading(true);
    try {
      const tripData = {
        pickup_address: pickupAddress,
        destination_address: destinationAddress,
      };

      const response = await api.createTrip(tripData);
      refreshUser();
      Alert.alert('Éxito', 'Viaje solicitado. Buscando chofer...', [
        { text: 'Ver viaje', onPress: () => router.replace(`/trip/${response.data.id}`) }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Error al solicitar viaje');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a2e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Solicitar viaje</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Map Placeholder */}
        <View style={styles.mapPlaceholder}>
          <Ionicons name="map" size={48} color="#0984E3" />
          <Text style={styles.mapText}>Chihuahua, México</Text>
        </View>

        {/* Route Input */}
        <View style={styles.routeCard}>
          <View style={styles.routeInputContainer}>
            <View style={styles.routeIndicator}>
              <View style={styles.pickupDot} />
              <View style={styles.routeLine} />
              <View style={styles.destinationDot} />
            </View>
            
            <View style={styles.inputsContainer}>
              <TextInput
                style={styles.routeInput}
                placeholder="¿Dónde te recogemos?"
                placeholderTextColor="#999"
                value={pickupAddress}
                onChangeText={setPickupAddress}
              />
              <View style={styles.inputDivider} />
              <TextInput
                style={styles.routeInput}
                placeholder="¿A dónde vas?"
                placeholderTextColor="#999"
                value={destinationAddress}
                onChangeText={setDestinationAddress}
              />
            </View>
          </View>
        </View>

        {/* Quick Locations */}
        <View style={styles.quickLocations}>
          <Text style={styles.quickTitle}>Lugares frecuentes</Text>
          <TouchableOpacity 
            style={styles.quickItem}
            onPress={() => setDestinationAddress('Plaza Las Américas, Chihuahua')}
          >
            <View style={styles.quickIcon}>
              <Ionicons name="storefront" size={18} color="#6C5CE7" />
            </View>
            <View style={styles.quickInfo}>
              <Text style={styles.quickName}>Plaza Las Américas</Text>
              <Text style={styles.quickAddress}>Periférico de la Juventud</Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.quickItem}
            onPress={() => setDestinationAddress('Centro Histórico, Chihuahua')}
          >
            <View style={styles.quickIcon}>
              <Ionicons name="business" size={18} color="#FF6B35" />
            </View>
            <View style={styles.quickInfo}>
              <Text style={styles.quickName}>Centro Histórico</Text>
              <Text style={styles.quickAddress}>Zona Centro</Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.quickItem}
            onPress={getCurrentLocation}
            disabled={gettingLocation}
          >
            <View style={styles.quickIcon}>
              {gettingLocation ? (
                <ActivityIndicator size="small" color="#00B894" />
              ) : (
                <Ionicons name="locate" size={18} color="#00B894" />
              )}
            </View>
            <View style={styles.quickInfo}>
              <Text style={styles.quickName}>Usar mi ubicación GPS</Text>
              <Text style={styles.quickAddress}>Detectar automáticamente</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Trip Details */}
        {pickupAddress && destinationAddress && (
          <View style={styles.tripDetails}>
            <Text style={styles.detailsTitle}>Detalles del viaje</Text>
            
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Ionicons name="time" size={20} color="#666" />
                <Text style={styles.detailValue}>{estimatedTime}</Text>
                <Text style={styles.detailLabel}>Tiempo estimado</Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="cash" size={20} color="#666" />
                <Text style={styles.detailValue}>${estimatedPrice.toFixed(2)}</Text>
                <Text style={styles.detailLabel}>Precio estimado</Text>
              </View>
            </View>
          </View>
        )}

        {/* Wallet Balance */}
        <View style={styles.walletInfo}>
          <Ionicons name="wallet" size={20} color="#6C5CE7" />
          <Text style={styles.walletText}>Saldo: </Text>
          <Text style={styles.walletBalance}>${(user?.wallet_balance || 0).toFixed(2)}</Text>
        </View>
      </ScrollView>

      {/* Bottom Button */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
        <TouchableOpacity 
          style={[
            styles.requestButton, 
            (!pickupAddress || !destinationAddress) && styles.requestButtonDisabled
          ]}
          onPress={handleRequestTrip}
          disabled={loading || !pickupAddress || !destinationAddress}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="car" size={20} color="#FFFFFF" />
              <Text style={styles.requestButtonText}>Solicitar viaje</Text>
              {pickupAddress && destinationAddress && (
                <Text style={styles.requestButtonPrice}>${estimatedPrice.toFixed(2)}</Text>
              )}
            </>
          )}
        </TouchableOpacity>
      </View>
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
  content: {
    padding: 16,
  },
  mapPlaceholder: {
    height: 150,
    backgroundColor: '#E3F2FD',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  mapText: {
    marginTop: 8,
    fontSize: 14,
    color: '#0984E3',
  },
  routeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  routeInputContainer: {
    flexDirection: 'row',
  },
  routeIndicator: {
    width: 20,
    alignItems: 'center',
    paddingVertical: 8,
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
    marginVertical: 4,
  },
  destinationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF6B35',
  },
  inputsContainer: {
    flex: 1,
    marginLeft: 12,
  },
  routeInput: {
    paddingVertical: 12,
    fontSize: 15,
    color: '#1a1a2e',
  },
  inputDivider: {
    height: 1,
    backgroundColor: '#F5F5F5',
  },
  quickLocations: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  quickTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 12,
  },
  quickItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickInfo: {
    marginLeft: 12,
  },
  quickName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1a1a2e',
  },
  quickAddress: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  tripDetails: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  detailsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
  },
  detailItem: {
    flex: 1,
    alignItems: 'center',
  },
  detailValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
    marginTop: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 100,
  },
  walletText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  walletBalance: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6C5CE7',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  requestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0984E3',
    padding: 16,
    borderRadius: 12,
  },
  requestButtonDisabled: {
    backgroundColor: '#B0B0B0',
  },
  requestButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  requestButtonPrice: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
