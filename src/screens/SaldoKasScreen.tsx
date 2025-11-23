import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { getMockProjectDB, getAllTransactions, getMasterSaldo } from './HomeScreen';

const { width, height } = Dimensions.get('window');

// Type definitions
type TransactionType = {
  id: string;
  type: 'revenue' | 'expense';
  amount: number;
  description: string;
  date: string;
  projectId?: string;
};

type ProjectType = {
  id: string;
  name: string;
  nominal: string;
  transactions: TransactionType[];
};

const SaldoKasScreen = () => {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const [projects, setProjects] = useState<ProjectType[]>([]);
  const [allTransactions, setAllTransactions] = useState<TransactionType[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Load data ketika screen focus atau component mount
  useEffect(() => {
    if (isFocused) {
      loadData();
    }
  }, [isFocused]);

  const loadData = async () => {
    try {
      setRefreshing(true);
      
      // Load projects data
      const projectsData = await loadProjects();
      setProjects(projectsData);
      
      // Load transactions data
      await loadTransactions();
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Gagal memuat data saldo kas');
    } finally {
      setRefreshing(false);
    }
  };

  const loadProjects = async (): Promise<ProjectType[]> => {
    try {
      // Simulasi load dari storage - dalam real app, gunakan AsyncStorage
      const storedProjects = localStorage.getItem('projects');
      if (storedProjects) {
        return JSON.parse(storedProjects);
      }
      
      // Default data jika belum ada
      const defaultProjects: ProjectType[] = [
        {
          id: '1',
          name: 'Project A',
          nominal: '10000000',
          transactions: []
        },
        {
          id: '2',
          name: 'Project B',
          nominal: '5000000',
          transactions: []
        },
        {
          id: 'cash',
          name: 'Saldo Kas',
          nominal: '0',
          transactions: []
        }
      ];
      
      // Simpan default data
      localStorage.setItem('projects', JSON.stringify(defaultProjects));
      return defaultProjects;
    } catch (error) {
      console.error('Error loading projects:', error);
      return [];
    }
  };

  const loadTransactions = async () => {
    try {
      // Load dari storage
      const stored = localStorage.getItem('transactions');
      const transactions: TransactionType[] = stored ? JSON.parse(stored) : [];
      
      console.log('Loaded transactions:', transactions); // Debug log
      
      // Filter hanya transaksi yang terkait dengan saldo kas
      const cashTransactions = transactions.filter(t => 
        t.projectId === 'cash' || t.projectId === undefined
      );
      
      // Sort by date descending (newest first)
      const sortedTransactions = cashTransactions.sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      
      setAllTransactions(sortedTransactions);
    } catch (error) {
      console.error('Error loading transactions:', error);
      setAllTransactions([]);
    }
  };

  // Hitung total pemasukan
  const totalRevenue = allTransactions
    .filter(transaction => transaction.type === 'revenue')
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  // Hitung total pengeluaran
  const totalExpense = allTransactions
    .filter(transaction => transaction.type === 'expense')
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  // Hitung saldo akhir
  const finalBalance = totalRevenue - totalExpense;

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const handleAddRevenue = () => {
    navigation.navigate('InputRevenue' as never, { 
      fromSaldoKas: true,
      projectId: 'cash'
    } as never);
  };

  const handleAddExpense = () => {
    navigation.navigate('InputExpense' as never, { 
      fromSaldoKas: true,
      projectId: 'cash'
    } as never);
  };

  const handleTransactionPress = (transaction: TransactionType) => {
    navigation.navigate('TransactionDetail' as never, { 
      transaction,
      fromSaldoKas: true 
    } as never);
  };

  const handleRefresh = () => {
    loadData();
  };

  const handleViewAllTransactions = () => {
    navigation.navigate('TransactionHistory' as never, { 
      fromSaldoKas: true,
      projectId: 'cash'
    } as never);
  };

  const clearAllData = () => {
    Alert.alert(
      'Hapus Semua Data',
      'Apakah Anda yakin ingin menghapus semua data transaksi?',
      [
        {
          text: 'Batal',
          style: 'cancel',
        },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              localStorage.removeItem('transactions');
              await loadTransactions();
              Alert.alert('Sukses', 'Semua data transaksi telah dihapus');
            } catch (error) {
              Alert.alert('Error', 'Gagal menghapus data');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Saldo Kas</Text>
        <Text style={styles.headerSubtitle}>Manajemen Keuangan Umum</Text>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#2196F3']}
          />
        }
      >
        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <View style={[styles.summaryCard, styles.revenueCard]}>
            <Text style={styles.summaryLabel}>Total Pemasukan</Text>
            <Text style={[styles.summaryAmount, styles.revenueAmount]}>
              {formatCurrency(totalRevenue)}
            </Text>
            <Text style={styles.summaryCount}>
              {allTransactions.filter(t => t.type === 'revenue').length} transaksi
            </Text>
          </View>

          <View style={[styles.summaryCard, styles.expenseCard]}>
            <Text style={styles.summaryLabel}>Total Pengeluaran</Text>
            <Text style={[styles.summaryAmount, styles.expenseAmount]}>
              {formatCurrency(totalExpense)}
            </Text>
            <Text style={styles.summaryCount}>
              {allTransactions.filter(t => t.type === 'expense').length} transaksi
            </Text>
          </View>

          <View style={[styles.summaryCard, styles.balanceCard]}>
            <Text style={styles.summaryLabel}>Saldo Akhir</Text>
            <Text style={[styles.summaryAmount, styles.balanceAmount]}>
              {formatCurrency(finalBalance)}
            </Text>
            <Text style={styles.summaryCount}>
              {allTransactions.length} total transaksi
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.revenueButton]} 
            onPress={handleAddRevenue}
          >
            <Text style={styles.actionButtonText}>+ Pemasukan</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.expenseButton]} 
            onPress={handleAddExpense}
          >
            <Text style={styles.actionButtonText}>+ Pengeluaran</Text>
          </TouchableOpacity>
        </View>

        {/* Debug Info - Hanya untuk development */}
        <View style={styles.debugSection}>
          <Text style={styles.debugText}>
            Total Transaksi: {allTransactions.length}
          </Text>
          <TouchableOpacity onPress={clearAllData}>
            <Text style={styles.clearButton}>Hapus Data</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Transactions */}
        <View style={styles.transactionSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Transaksi Terakhir</Text>
            <TouchableOpacity onPress={handleViewAllTransactions}>
              <Text style={styles.seeAllText}>Lihat Semua</Text>
            </TouchableOpacity>
          </View>

          {allTransactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Belum ada transaksi</Text>
              <Text style={styles.emptyStateSubtext}>
                Tambahkan transaksi pemasukan atau pengeluaran pertama Anda
              </Text>
            </View>
          ) : (
            allTransactions.slice(0, 10).map((transaction) => (
              <TouchableOpacity
                key={transaction.id}
                style={styles.transactionItem}
                onPress={() => handleTransactionPress(transaction)}
              >
                <View style={styles.transactionInfo}>
                  <View style={[
                    styles.transactionIcon,
                    transaction.type === 'revenue' ? styles.revenueIcon : styles.expenseIcon
                  ]}>
                    <Text style={styles.transactionIconText}>
                      {transaction.type === 'revenue' ? '↑' : '↓'}
                    </Text>
                  </View>
                  <View style={styles.transactionDetails}>
                    <Text style={styles.transactionDescription}>
                      {transaction.description}
                    </Text>
                    <Text style={styles.transactionDate}>
                      {formatDate(transaction.date)}
                    </Text>
                    {transaction.projectId && (
                      <Text style={styles.projectBadge}>
                        {projects.find(p => p.id === transaction.projectId)?.name || 'Unknown Project'}
                      </Text>
                    )}
                  </View>
                </View>
                <View style={styles.amountContainer}>
                  <Text
                    style={[
                      styles.transactionAmount,
                      transaction.type === 'revenue' ? styles.revenueText : styles.expenseText
                    ]}
                  >
                    {transaction.type === 'revenue' ? '+' : '-'} 
                    {formatCurrency(transaction.amount)}
                  </Text>
                  <Text style={styles.transactionId}>
                    ID: {transaction.id.substring(0, 8)}...
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#2196F3',
    padding: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff',
    textAlign: 'center',
    marginTop: 4,
    opacity: 0.9,
  },
  content: {
    flex: 1,
  },
  summaryContainer: {
    padding: 16,
  },
  summaryCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  revenueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  expenseCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#F44336',
  },
  balanceCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  revenueAmount: {
    color: '#4CAF50',
  },
  expenseAmount: {
    color: '#F44336',
  },
  balanceAmount: {
    color: '#2196F3',
  },
  summaryCount: {
    fontSize: 12,
    color: '#999',
  },
  actionContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  revenueButton: {
    backgroundColor: '#4CAF50',
  },
  expenseButton: {
    backgroundColor: '#F44336',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  debugSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  debugText: {
    fontSize: 12,
    color: '#666',
  },
  clearButton: {
    fontSize: 12,
    color: '#F44336',
    fontWeight: '600',
  },
  transactionSection: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  seeAllText: {
    color: '#2196F3',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  transactionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  revenueIcon: {
    backgroundColor: '#E8F5E8',
  },
  expenseIcon: {
    backgroundColor: '#FFEBEE',
  },
  transactionIconText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  projectBadge: {
    fontSize: 10,
    color: '#999',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  amountContainer: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  revenueText: {
    color: '#4CAF50',
  },
  expenseText: {
    color: '#F44336',
  },
  transactionId: {
    fontSize: 8,
    color: '#ccc',
  },
});

export default SaldoKasScreen;