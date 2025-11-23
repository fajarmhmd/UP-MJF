// [file name]: LaporanScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useMemo, useState } from 'react';
import {
    Dimensions,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

import { TransactionType } from '../navigation/AppNavigator';
import { getAllTransactions, getMockProjectDB, getMasterSaldo } from './HomeScreen';

const { width, height } = Dimensions.get('window');

const formatRupiah = (amount: string | number) => {
  const s = typeof amount === 'number' ? String(amount) : (amount ?? '');
  const cleaned = s.toString().replace(/[^0-9]/g, '');
  if (!cleaned) return 'Rp. 0';
  const n = parseInt(cleaned, 10);
  return 'Rp. ' + n.toLocaleString('id-ID');
};

// UPDATE: Transaction History Item Component untuk Laporan (Dengan onPress)
const LaporanTransactionItem: React.FC<{ 
  transaction: TransactionType;
  onPress: (transaction: TransactionType) => void;
}> = ({ transaction, onPress }) => {
  const isPemasukan = transaction.type === 'pemasukan';
  const iconName = isPemasukan ? 'arrow-down-circle' : 'arrow-up-circle';
  const iconColor = isPemasukan ? '#2ECC71' : '#E74C3C';
  const bgColor = isPemasukan ? '#E8F5E9' : '#FFEBEE';

  return (
    <TouchableOpacity 
      style={styles.transactionItem}
      onPress={() => onPress(transaction)}
      activeOpacity={0.7}
    >
      <View style={[styles.transactionIcon, { backgroundColor: bgColor }]}>
        <Ionicons name={iconName} size={20} color={iconColor} />
      </View>
      
      <View style={styles.transactionInfo}>
        <Text style={styles.transactionName}>{transaction.name}</Text>
        <Text style={styles.transactionProject}>{transaction.projectName}</Text>
        <Text style={styles.transactionDate}>{transaction.date}</Text>
        {transaction.keterangan && (
          <Text style={styles.transactionDescription} numberOfLines={1}>
            {transaction.keterangan}
          </Text>
        )}
      </View>
      
      <View style={styles.transactionAmount}>
        <Text style={[styles.amountText, { color: iconColor }]}>
          {isPemasukan ? '+' : '-'} {formatRupiah(transaction.nominal)}
        </Text>
        <View style={[styles.typeBadge, { backgroundColor: bgColor }]}>
          <Text style={[styles.typeText, { color: iconColor }]}>
            {isPemasukan ? 'MASUK' : 'KELUAR'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const LaporanScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const [filter, setFilter] = useState<'all' | 'pemasukan' | 'pengeluaran'>('all');

  const allTransactions = useMemo(() => {
    return getAllTransactions();
  }, []);

  const filteredTransactions = useMemo(() => {
    if (filter === 'all') return allTransactions;
    return allTransactions.filter(transaction => transaction.type === filter);
  }, [allTransactions, filter]);

  // UPDATE: Summary calculation yang mencakup project dan master saldo
  const summary = useMemo(() => {
    const MOCK_PROJECT_DB = getMockProjectDB();
    const currentMasterSaldo = getMasterSaldo();
    
    // Hitung dari transaksi
    const pemasukanFromTransactions = allTransactions
      .filter(t => t.type === 'pemasukan')
      .reduce((sum, t) => {
        const nominalValue = parseInt(t.nominal.replace(/[^0-9]/g, '') || '0', 10);
        return sum + nominalValue;
      }, 0);
    
    const pengeluaranFromTransactions = allTransactions
      .filter(t => t.type === 'pengeluaran')
      .reduce((sum, t) => {
        const nominalValue = parseInt(t.nominal.replace(/[^0-9]/g, '') || '0', 10);
        return sum + nominalValue;
      }, 0);

    // Hitung dari project (nilai kontrak/project nominal)
    const pemasukanFromProjects = MOCK_PROJECT_DB.reduce((sum, project) => {
      const nominalValue = parseInt(project.nominal.replace(/[^0-9]/g, '') || '0', 10);
      return sum + nominalValue;
    }, 0);

    // Total pemasukan = pemasukan dari project + pemasukan dari transaksi
    const totalPemasukan = pemasukanFromProjects + pemasukanFromTransactions;
    
    // Total pengeluaran = pengeluaran dari transaksi
    const totalPengeluaran = pengeluaranFromTransactions;
    
    // Saldo akhir = total pemasukan - total pengeluaran + master saldo
    const saldo = totalPemasukan - totalPengeluaran + currentMasterSaldo;

    return { 
      pemasukan: totalPemasukan, 
      pengeluaran: totalPengeluaran, 
      saldo,
      pemasukanFromProjects,
      pemasukanFromTransactions,
      pengeluaranFromTransactions,
      masterSaldo: currentMasterSaldo
    };
  }, [allTransactions]);

  // UPDATE: Handler untuk klik transaksi di laporan
  const handleTransactionPress = useCallback((transaction: TransactionType) => {
    navigation.navigate("TransactionDetail", {
      type: transaction.type,
      transactions: [transaction],
      projectName: transaction.projectName,
    });
  }, [navigation]);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />
      
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()} 
          style={styles.headerBack}
        >
          <Ionicons name="chevron-back" size={24} color="#222" />
        </TouchableOpacity>

        <View style={styles.headerTextWrap}>
          <Text style={styles.headerSmall}>Laporan Keuangan</Text>
          <Text style={styles.headerTitle}>Ringkasan Transaksi</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <View style={[styles.summaryIcon, { backgroundColor: '#E8F5E9' }]}>
              <Ionicons name="arrow-down-circle" size={24} color="#2ECC71" />
            </View>
            <View style={styles.summaryText}>
              <Text style={styles.summaryLabel}>Total Pemasukan</Text>
              <Text style={[styles.summaryAmount, { color: '#2ECC71' }]}>
                {formatRupiah(summary.pemasukan)}
              </Text>
              <Text style={styles.summaryDetail}>
                Project: {formatRupiah(summary.pemasukanFromProjects)} • Transaksi: {formatRupiah(summary.pemasukanFromTransactions)}
              </Text>
            </View>
          </View>

          <View style={styles.summaryCard}>
            <View style={[styles.summaryIcon, { backgroundColor: '#FFEBEE' }]}>
              <Ionicons name="arrow-up-circle" size={24} color="#E74C3C" />
            </View>
            <View style={styles.summaryText}>
              <Text style={styles.summaryLabel}>Total Pengeluaran</Text>
              <Text style={[styles.summaryAmount, { color: '#E74C3C' }]}>
                {formatRupiah(summary.pengeluaran)}
              </Text>
              <Text style={styles.summaryDetail}>
                Transaksi: {formatRupiah(summary.pengeluaranFromTransactions)}
              </Text>
            </View>
          </View>

          <View style={styles.summaryCard}>
            <View style={[styles.summaryIcon, { backgroundColor: '#E3F2FD' }]}>
              <Ionicons name="wallet" size={24} color="#2196F3" />
            </View>
            <View style={styles.summaryText}>
              <Text style={styles.summaryLabel}>Saldo Akhir</Text>
              <Text style={[styles.summaryAmount, { 
                color: summary.saldo >= 0 ? '#2ECC71' : '#E74C3C' 
              }]}>
                {formatRupiah(summary.saldo)}
              </Text>
              <Text style={styles.summaryDetail}>
                Master Saldo: {formatRupiah(summary.masterSaldo)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.filterContainer}>
          <TouchableOpacity 
            style={[
              styles.filterButton,
              filter === 'all' && styles.filterButtonActive
            ]}
            onPress={() => setFilter('all')}
          >
            <Text style={[
              styles.filterText,
              filter === 'all' && styles.filterTextActive
            ]}>
              Semua
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[
              styles.filterButton,
              filter === 'pemasukan' && styles.filterButtonActive
            ]}
            onPress={() => setFilter('pemasukan')}
          >
            <Text style={[
              styles.filterText,
              filter === 'pemasukan' && styles.filterTextActive
            ]}>
              Pemasukan
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[
              styles.filterButton,
              filter === 'pengeluaran' && styles.filterButtonActive
            ]}
            onPress={() => setFilter('pengeluaran')}
          >
            <Text style={[
              styles.filterText,
              filter === 'pengeluaran' && styles.filterTextActive
            ]}>
              Pengeluaran
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {filter === 'all' ? 'Semua Transaksi' : 
             filter === 'pemasukan' ? 'Transaksi Pemasukan' : 'Transaksi Pengeluaran'}
            {' '}({filteredTransactions.length})
          </Text>
        </View>

        {filteredTransactions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={60} color="#9AA4B2" />
            <Text style={styles.emptyTitle}>Tidak Ada Transaksi</Text>
            <Text style={styles.emptyDescription}>
              {filter === 'all' 
                ? 'Belum ada transaksi yang tercatat.'
                : `Belum ada transaksi ${filter} yang tercatat.`}
            </Text>
          </View>
        ) : (
          <View style={styles.transactionsList}>
            {filteredTransactions.map((transaction) => (
              <LaporanTransactionItem
                key={transaction.id}
                transaction={transaction}
                onPress={handleTransactionPress}
              />
            ))}
          </View>
        )}
        
        <View style={{ height: 100 }} />
      </ScrollView>

      <View style={styles.bottomNavigation}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('Home')}
        >
          <LinearGradient 
            colors={['#5C3EFF', '#6C56F0']} 
            style={styles.homeButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons name="home" size={18} color="#FFF" />
            <Text style={styles.homeButtonText}>Dashboard Utama</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F9FB',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E7ECF3',
  },
  headerBack: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  headerTextWrap: {
    flex: 1,
    marginLeft: 12,
  },
  headerSmall: {
    color: '#666',
    fontSize: 13,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0A0A0A',
  },

  summaryContainer: {
    padding: 20,
    gap: 12,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7ECF3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  summaryText: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    marginBottom: 4,
  },
  summaryAmount: {
    fontSize: 18,
    fontWeight: '800',
  },
  summaryDetail: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },

  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 15,
    gap: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 6,
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7ECF3',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#5C75F0',
    borderColor: '#5C75F0',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  filterTextActive: {
    color: '#FFF',
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111',
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },

  transactionsList: {
    paddingHorizontal: 20,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E7ECF3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },
  transactionProject: {
    fontSize: 12,
    color: '#5C75F0',
    fontWeight: '600',
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 11,
    color: '#666',
    marginBottom: 2,
  },
  transactionDescription: {
    fontSize: 11,
    color: '#999',
  },
  transactionAmount: {
    alignItems: 'flex-end',
  },
  amountText: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
  },

  bottomNavigation: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E7ECF3',
  },
  homeButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#5C3EFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  homeButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  homeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFF',
  },
});

export default LaporanScreen;