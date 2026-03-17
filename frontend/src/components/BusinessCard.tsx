import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface BusinessCardProps {
  business: {
    id: string;
    name: string;
    description: string;
    category: string;
    address: string;
    rating: number;
    is_open: boolean;
    image?: string;
  };
  onPress: () => void;
}

const getCategoryIcon = (category: string): keyof typeof Ionicons.glyphMap => {
  switch (category) {
    case 'restaurant':
      return 'restaurant';
    case 'pharmacy':
      return 'medical';
    case 'store':
      return 'storefront';
    default:
      return 'business';
  }
};

const getCategoryColor = (category: string): string => {
  switch (category) {
    case 'restaurant':
      return '#FF6B35';
    case 'pharmacy':
      return '#00B894';
    case 'store':
      return '#6C5CE7';
    default:
      return '#0984E3';
  }
};

export default function BusinessCard({ business, onPress }: BusinessCardProps) {
  const categoryColor = getCategoryColor(business.category);
  
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.iconContainer, { backgroundColor: categoryColor + '20' }]}>
        <Ionicons name={getCategoryIcon(business.category)} size={32} color={categoryColor} />
      </View>
      
      <View style={styles.info}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>{business.name}</Text>
          {!business.is_open && (
            <View style={styles.closedBadge}>
              <Text style={styles.closedText}>Cerrado</Text>
            </View>
          )}
        </View>
        
        <Text style={styles.description} numberOfLines={1}>{business.description}</Text>
        
        <View style={styles.footer}>
          <View style={styles.rating}>
            <Ionicons name="star" size={14} color="#FFD93D" />
            <Text style={styles.ratingText}>{business.rating.toFixed(1)}</Text>
          </View>
          <Text style={styles.address} numberOfLines={1}>{business.address}</Text>
        </View>
      </View>
      
      <Ionicons name="chevron-forward" size={20} color="#B0B0B0" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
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
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a2e',
    flex: 1,
  },
  closedBadge: {
    backgroundColor: '#FF6B6B20',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  closedText: {
    fontSize: 10,
    color: '#FF6B6B',
    fontWeight: '600',
  },
  description: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  ratingText: {
    fontSize: 12,
    color: '#333',
    marginLeft: 4,
    fontWeight: '500',
  },
  address: {
    fontSize: 11,
    color: '#999',
    flex: 1,
  },
});
