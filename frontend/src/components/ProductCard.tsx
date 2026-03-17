import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    description: string;
    price: number;
    category: string;
    is_available: boolean;
  };
  onAdd: () => void;
  quantity?: number;
  onRemove?: () => void;
}

export default function ProductCard({ product, onAdd, quantity = 0, onRemove }: ProductCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.info}>
        <Text style={styles.name}>{product.name}</Text>
        <Text style={styles.description} numberOfLines={2}>{product.description}</Text>
        <Text style={styles.price}>
          {product.price > 0 ? `$${product.price.toFixed(2)}` : 'Prueba gratis'}
        </Text>
      </View>
      
      {product.is_available ? (
        <View style={styles.actions}>
          {quantity > 0 ? (
            <View style={styles.quantityContainer}>
              <TouchableOpacity onPress={onRemove} style={styles.quantityButton}>
                <Ionicons name="remove" size={18} color="#FF6B35" />
              </TouchableOpacity>
              <Text style={styles.quantity}>{quantity}</Text>
              <TouchableOpacity onPress={onAdd} style={styles.quantityButton}>
                <Ionicons name="add" size={18} color="#FF6B35" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={onAdd} style={styles.addButton}>
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <Text style={styles.unavailable}>No disponible</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  description: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FF6B35',
    marginTop: 6,
  },
  actions: {
    justifyContent: 'center',
    marginLeft: 12,
  },
  addButton: {
    backgroundColor: '#FF6B35',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F2',
    borderRadius: 20,
    paddingHorizontal: 4,
  },
  quantityButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantity: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
    minWidth: 24,
    textAlign: 'center',
  },
  unavailable: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
});
