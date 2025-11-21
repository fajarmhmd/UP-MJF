import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Animated,
  Easing,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');

type TransactionType = {
  id: string;
  type: 'pemasukan' | 'pengeluaran';
  name: string;
  keterangan?: string;
  nominal: string;
  date: string;
  projectId: string;
  projectName: string;
};

type RouteParams = {
  type: 'pemasukan' | 'pengeluaran';
  amount: string;
  name: string;
  keterangan?: string;
  projectName: string;
  projectId: string;
  project?: any;
};

const SuccessInputTransactionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const params = route.params as RouteParams;

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Animation sequence
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.elastic(1),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleViewReceipt = () => {
    // Buat transaksi untuk ditampilkan di detail
    const transaction: TransactionType = {
      id: Date.now().toString(),
      type: params.type,
      name: params.name,
      keterangan: params.keterangan, // PASTIKAN KETERANGAN DIKIRIM
      nominal: params.amount,
      date: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }),
      projectId: params.projectId,
      projectName: params.projectName,
    };

    // Navigate to TransactionDetail screen
    navigation.navigate("TransactionDetail", {
      type: params.type,
      transactions: [transaction],
      projectName: params.projectName,
    });
  };

  const handleClose = () => {
    // Navigate back to ProjectDashboard with updated data
    if (params.project) {
      navigation.replace('ProjectDashboard', params.project);
    } else {
      navigation.goBack();
    }
  };

  const getTypeColor = () => {
    return params.type === 'pemasukan' ? '#2ECC71' : '#E74C3C';
  };

  const getTypeIcon = () => {
    return params.type === 'pemasukan' ? 'arrow-down-circle' : 'arrow-up-circle';
  };

  const getTypeText = () => {
    return params.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran';
  };

  const formatRupiah = (amount: string) => {
    const cleaned = amount.replace(/[^0-9]/g, '');
    if (!cleaned) return '0';
    return parseInt(cleaned, 10).toLocaleString('id-ID');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />
      
      {/* Background Decoration */}
      <View style={[styles.backgroundCircle, 
        { backgroundColor: params.type === 'pemasukan' ? '#E8F5E9' : '#FFEBEE' }
      ]} />
      
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Success Icon */}
          <Animated.View 
            style={[
              styles.iconContainer,
              {
                transform: [{ scale: scaleAnim }],
                opacity: fadeAnim,
              },
            ]}
          >
            <LinearGradient
              colors={params.type === 'pemasukan' ? ['#2ECC71', '#27AE60'] : ['#E74C3C', '#C0392B']}
              style={styles.iconGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="checkmark" size={32} color="#FFF" />
            </LinearGradient>
          </Animated.View>

          {/* Success Text */}
          <Animated.View style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Text style={styles.successTitle}>Berhasil Terinput</Text>
            <Text style={styles.successSubtitle}>
              {getTypeText()} berhasil dicatat ke sistem
            </Text>
          </Animated.View>

          {/* Transaction Details Card */}
          <Animated.View 
            style={[
              styles.detailsCard,
              {
                transform: [{ translateY: slideAnim }],
                opacity: fadeAnim,
              },
            ]}
          >
            <View style={styles.detailsHeader}>
              <View style={[styles.typeBadge, { backgroundColor: getTypeColor() + '20' }]}>
                <Ionicons 
                  name={getTypeIcon()} 
                  size={16} 
                  color={getTypeColor()} 
                />
                <Text style={[styles.typeText, { color: getTypeColor() }]}>
                  {getTypeText()}
                </Text>
              </View>
            </View>

            <View style={styles.amountSection}>
              <Text style={styles.amountLabel}>Jumlah Transaksi</Text>
              <Text style={styles.amountValue}>
                Rp {formatRupiah(params.amount)}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Nama {getTypeText()}</Text>
              <Text style={styles.detailValue}>{params.name}</Text>
            </View>

            {params.keterangan ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Keterangan</Text>
                <Text style={styles.detailValue}>{params.keterangan}</Text>
              </View>
            ) : null}

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Proyek</Text>
              <Text style={styles.detailValue}>{params.projectName}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Tanggal</Text>
              <Text style={styles.detailValue}>
                {new Date().toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Waktu</Text>
              <Text style={styles.detailValue}>
                {new Date().toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <View style={[styles.statusBadge, { backgroundColor: '#2ECC7120' }]}>
                <Text style={[styles.statusText, { color: '#2ECC71' }]}>
                  Berhasil
                </Text>
              </View>
            </View>
          </Animated.View>
        </View>
      </ScrollView>

      {/* Action Buttons - Fixed at bottom */}
      <Animated.View 
        style={[
          styles.buttonContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <TouchableOpacity 
          style={styles.receiptButton}
          onPress={handleViewReceipt}
          activeOpacity={0.8}
        >
          <Ionicons name="document-text-outline" size={18} color="#5C75F0" />
          <Text style={styles.receiptButtonText}>View Receipt</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.closeButton}
          onPress={handleClose}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#5C75F0', '#4B7BE5']}
            style={styles.closeButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9FB',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 120, // Space for fixed buttons
  },
  backgroundCircle: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    opacity: 0.3,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: height * 0.08,
  },
  iconContainer: {
    marginBottom: 20,
  },
  iconGradient: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#2D3748',
    textAlign: 'center',
    marginBottom: 6,
  },
  successSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  detailsCard: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  detailsHeader: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  amountSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  amountLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
    fontWeight: '500',
  },
  amountValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#2D3748',
  },
  divider: {
    height: 1,
    backgroundColor: '#E7ECF3',
    marginVertical: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  detailLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
    flex: 1,
  },
  detailValue: {
    fontSize: 13,
    color: '#2D3748',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 12,
    flexWrap: 'wrap',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#F7F9FB',
    borderTopWidth: 1,
    borderTopColor: '#E7ECF3',
    gap: 10,
  },
  receiptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#5C75F0',
    gap: 8,
    shadowColor: '#5C75F0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  receiptButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#5C75F0',
  },
  closeButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#5C75F0',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  closeButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFF',
  },
});

export default SuccessInputTransactionScreen;