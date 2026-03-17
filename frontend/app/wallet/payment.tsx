import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import * as api from '../../src/services/api';

type PaymentMethod = 'card' | 'oxxo' | 'spei';

interface PaymentResult {
  payment_id: string;
  method: string;
  reference?: string;
  clabe?: string;
  barcode_url?: string;
  bank?: string;
  beneficiary?: string;
  concept?: string;
  expires_at?: string;
  amount: number;
  instructions?: string;
  status?: string;
  new_balance?: number;
  message?: string;
}

export default function PaymentScreen() {
  const { user, refreshUser } = useAuthStore();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('card');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);
  
  // Card fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVV, setCardCVV] = useState('');
  
  const insets = useSafeAreaInsets();

  const quickAmounts = [50, 100, 200, 500, 1000];

  const handlePayment = async () => {
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < 10) {
      Alert.alert('Error', 'El monto mínimo es $10');
      return;
    }

    if (selectedMethod === 'card') {
      if (!cardNumber || !cardName || !cardExpiry || !cardCVV) {
        Alert.alert('Error', 'Completa todos los datos de la tarjeta');
        return;
      }
    }

    setLoading(true);
    try {
      const response = await api.createPaymentOrder(amountNum, selectedMethod);
      setPaymentResult(response.data);
      setShowResult(true);
      
      if (selectedMethod === 'card') {
        // Card payment is instant
        refreshUser();
        Alert.alert('¡Pago exitoso!', `Se agregaron $${amountNum} a tu monedero`);
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Error al procesar el pago');
    } finally {
      setLoading(false);
    }
  };

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\s/g, '');
    const groups = cleaned.match(/.{1,4}/g);
    return groups ? groups.join(' ') : cleaned;
  };

  const formatExpiry = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
    }
    return cleaned;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1a1a2e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Recargar saldo</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Current Balance */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Saldo actual</Text>
          <Text style={styles.balanceAmount}>${(user?.wallet_balance || 0).toFixed(2)}</Text>
        </View>

        {/* Amount Input */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>¿Cuánto quieres recargar?</Text>
          <View style={styles.amountInputContainer}>
            <Text style={styles.currencySymbol}>$</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0.00"
              placeholderTextColor="#CCC"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
          </View>
          
          <View style={styles.quickAmounts}>
            {quickAmounts.map((amt) => (
              <TouchableOpacity
                key={amt}
                style={[styles.quickAmountButton, amount === amt.toString() && styles.quickAmountButtonActive]}
                onPress={() => setAmount(amt.toString())}
              >
                <Text style={[styles.quickAmountText, amount === amt.toString() && styles.quickAmountTextActive]}>
                  ${amt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Payment Methods */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Método de pago</Text>
          
          <TouchableOpacity
            style={[styles.methodCard, selectedMethod === 'card' && styles.methodCardActive]}
            onPress={() => setSelectedMethod('card')}
          >
            <View style={[styles.methodIcon, { backgroundColor: '#0984E320' }]}>
              <Ionicons name="card" size={24} color="#0984E3" />
            </View>
            <View style={styles.methodInfo}>
              <Text style={styles.methodTitle}>Tarjeta de crédito/débito</Text>
              <Text style={styles.methodDesc}>Pago instantáneo</Text>
            </View>
            <View style={[styles.methodRadio, selectedMethod === 'card' && styles.methodRadioActive]}>
              {selectedMethod === 'card' && <View style={styles.methodRadioDot} />}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.methodCard, selectedMethod === 'oxxo' && styles.methodCardActive]}
            onPress={() => setSelectedMethod('oxxo')}
          >
            <View style={[styles.methodIcon, { backgroundColor: '#FF6B3520' }]}>
              <Ionicons name="storefront" size={24} color="#FF6B35" />
            </View>
            <View style={styles.methodInfo}>
              <Text style={styles.methodTitle}>OXXO</Text>
              <Text style={styles.methodDesc}>Paga en efectivo • 3 días para pagar</Text>
            </View>
            <View style={[styles.methodRadio, selectedMethod === 'oxxo' && styles.methodRadioActive]}>
              {selectedMethod === 'oxxo' && <View style={styles.methodRadioDot} />}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.methodCard, selectedMethod === 'spei' && styles.methodCardActive]}
            onPress={() => setSelectedMethod('spei')}
          >
            <View style={[styles.methodIcon, { backgroundColor: '#00B89420' }]}>
              <Ionicons name="swap-horizontal" size={24} color="#00B894" />
            </View>
            <View style={styles.methodInfo}>
              <Text style={styles.methodTitle}>SPEI</Text>
              <Text style={styles.methodDesc}>Transferencia bancaria • 72 horas</Text>
            </View>
            <View style={[styles.methodRadio, selectedMethod === 'spei' && styles.methodRadioActive]}>
              {selectedMethod === 'spei' && <View style={styles.methodRadioDot} />}
            </View>
          </TouchableOpacity>
        </View>

        {/* Card Form */}
        {selectedMethod === 'card' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Datos de la tarjeta</Text>
            
            <TextInput
              style={styles.cardInput}
              placeholder="Número de tarjeta"
              placeholderTextColor="#999"
              value={cardNumber}
              onChangeText={(text) => setCardNumber(formatCardNumber(text))}
              keyboardType="numeric"
              maxLength={19}
            />
            
            <TextInput
              style={styles.cardInput}
              placeholder="Nombre del titular"
              placeholderTextColor="#999"
              value={cardName}
              onChangeText={setCardName}
              autoCapitalize="characters"
            />
            
            <View style={styles.cardRow}>
              <TextInput
                style={[styles.cardInput, { flex: 1, marginRight: 8 }]}
                placeholder="MM/AA"
                placeholderTextColor="#999"
                value={cardExpiry}
                onChangeText={(text) => setCardExpiry(formatExpiry(text))}
                keyboardType="numeric"
                maxLength={5}
              />
              <TextInput
                style={[styles.cardInput, { flex: 1, marginLeft: 8 }]}
                placeholder="CVV"
                placeholderTextColor="#999"
                value={cardCVV}
                onChangeText={setCardCVV}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
              />
            </View>
            
            <View style={styles.secureNote}>
              <Ionicons name="lock-closed" size={14} color="#00B894" />
              <Text style={styles.secureText}>Pago seguro con encriptación SSL</Text>
            </View>
          </View>
        )}

        {/* Demo Notice */}
        <View style={styles.demoNotice}>
          <Ionicons name="information-circle" size={18} color="#0984E3" />
          <Text style={styles.demoText}>
            Modo demo: Los pagos se simulan. Para pagos reales, configura tu cuenta Conekta.
          </Text>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom Button */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
        <TouchableOpacity 
          style={[styles.payButton, (!amount || loading) && styles.payButtonDisabled]}
          onPress={handlePayment}
          disabled={!amount || loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.payButtonText}>
              {selectedMethod === 'card' ? 'Pagar' : 'Generar referencia'} ${amount || '0'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Result Modal */}
      <Modal
        visible={showResult && !!paymentResult && selectedMethod !== 'card'}
        animationType="slide"
        transparent
        onRequestClose={() => setShowResult(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedMethod === 'oxxo' ? 'Referencia OXXO' : 'Datos SPEI'}
              </Text>
              <TouchableOpacity onPress={() => setShowResult(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {selectedMethod === 'oxxo' && paymentResult && (
              <View style={styles.referenceBox}>
                <Text style={styles.referenceLabel}>Número de referencia</Text>
                <Text style={styles.referenceNumber}>{paymentResult.reference}</Text>
                <Text style={styles.referenceInstructions}>
                  Presenta este número en cualquier OXXO y paga ${paymentResult.amount} en efectivo
                </Text>
                <Text style={styles.expiresText}>
                  Expira: {new Date(paymentResult.expires_at || '').toLocaleDateString('es-MX')}
                </Text>
              </View>
            )}

            {selectedMethod === 'spei' && paymentResult && (
              <View style={styles.referenceBox}>
                <View style={styles.speiRow}>
                  <Text style={styles.speiLabel}>CLABE</Text>
                  <Text style={styles.speiValue}>{paymentResult.clabe}</Text>
                </View>
                <View style={styles.speiRow}>
                  <Text style={styles.speiLabel}>Banco</Text>
                  <Text style={styles.speiValue}>{paymentResult.bank}</Text>
                </View>
                <View style={styles.speiRow}>
                  <Text style={styles.speiLabel}>Beneficiario</Text>
                  <Text style={styles.speiValue}>{paymentResult.beneficiary}</Text>
                </View>
                <View style={styles.speiRow}>
                  <Text style={styles.speiLabel}>Concepto</Text>
                  <Text style={styles.speiValue}>{paymentResult.concept}</Text>
                </View>
                <View style={styles.speiRow}>
                  <Text style={styles.speiLabel}>Monto exacto</Text>
                  <Text style={[styles.speiValue, { color: '#FF6B35', fontWeight: '700' }]}>
                    ${paymentResult.amount}
                  </Text>
                </View>
                <Text style={styles.expiresText}>
                  Expira: {new Date(paymentResult.expires_at || '').toLocaleDateString('es-MX')}
                </Text>
              </View>
            )}

            <TouchableOpacity 
              style={styles.doneButton}
              onPress={() => {
                setShowResult(false);
                router.back();
              }}
            >
              <Text style={styles.doneButtonText}>Entendido</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  balanceCard: {
    backgroundColor: '#6C5CE7',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  balanceAmount: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '700',
    marginTop: 4,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: 16,
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1a1a2e',
    marginRight: 4,
  },
  amountInput: {
    fontSize: 48,
    fontWeight: '700',
    color: '#1a1a2e',
    minWidth: 150,
    textAlign: 'center',
  },
  quickAmounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickAmountButton: {
    flex: 1,
    minWidth: '18%',
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  quickAmountButtonActive: {
    backgroundColor: '#FF6B35',
  },
  quickAmountText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  quickAmountTextActive: {
    color: '#FFFFFF',
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#F5F5F5',
    marginBottom: 12,
  },
  methodCardActive: {
    borderColor: '#FF6B35',
    backgroundColor: '#FFF5F2',
  },
  methodIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodInfo: {
    flex: 1,
    marginLeft: 12,
  },
  methodTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  methodDesc: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  methodRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#CCC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodRadioActive: {
    borderColor: '#FF6B35',
  },
  methodRadioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF6B35',
  },
  cardInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#1a1a2e',
    marginBottom: 12,
  },
  cardRow: {
    flexDirection: 'row',
  },
  secureNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  secureText: {
    fontSize: 12,
    color: '#00B894',
    marginLeft: 6,
  },
  demoNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 12,
  },
  demoText: {
    flex: 1,
    fontSize: 12,
    color: '#0984E3',
    marginLeft: 8,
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
  payButton: {
    backgroundColor: '#FF6B35',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  payButtonDisabled: {
    backgroundColor: '#CCC',
  },
  payButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  referenceBox: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  referenceLabel: {
    fontSize: 14,
    color: '#666',
  },
  referenceNumber: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1a1a2e',
    letterSpacing: 2,
    marginTop: 8,
  },
  referenceInstructions: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 16,
  },
  expiresText: {
    fontSize: 12,
    color: '#999',
    marginTop: 12,
  },
  speiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    width: '100%',
  },
  speiLabel: {
    fontSize: 14,
    color: '#666',
  },
  speiValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  doneButton: {
    backgroundColor: '#FF6B35',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
