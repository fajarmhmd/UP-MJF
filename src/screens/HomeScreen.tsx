// [file name]: HomeScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useMemo, useState } from 'react';
import { Dimensions, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width, height } = Dimensions.get('window');

const formatRupiah = (amount: string | number) => {
  if (amount === null || amount === undefined) return 'Rp. 0';

  const str = amount.toString();
  const isNegative = str.trim().startsWith('-');
  const cleaned = str.replace(/[^0-9]/g, '');
  if (!cleaned) return 'Rp. 0';

  const n = parseInt(cleaned, 10);
  const formatted = 'Rp. ' + n.toLocaleString('id-ID');
  return isNegative ? `- ${formatted}` : formatted;
};

// UPDATE: Gunakan state untuk MASTER_SALDO
let _MASTER_SALDO = 0;

// UPDATE: Export functions untuk mengupdate MASTER_SALDO
export const getMasterSaldo = () => _MASTER_SALDO;

// PERBAIKAN: Fungsi updateMasterSaldo yang benar
export const updateMasterSaldo = (amount: number) => {
  console.log('💰 updateMasterSaldo - Before:', _MASTER_SALDO, 'Amount:', amount);
  _MASTER_SALDO += amount;
  console.log('💰 updateMasterSaldo - After:', _MASTER_SALDO);
  return _MASTER_SALDO;
};

// PERBAIKAN: Fungsi decreaseMasterSaldo yang benar
export const decreaseMasterSaldo = (amount: number) => {
  console.log('💰 decreaseMasterSaldo - Before:', _MASTER_SALDO, 'Amount:', amount);
  _MASTER_SALDO -= amount;
  console.log('💰 decreaseMasterSaldo - After:', _MASTER_SALDO);
  return _MASTER_SALDO;
};

// UPDATE TRANSACTION TYPE
type TransactionType = {
  id: string;
  type: 'pemasukan' | 'pengeluaran';
  name: string;
  keterangan?: string;
  nominal: string;
  date: string;
  projectId: string;
  projectName: string;
  timestamp: number;
};

type ProjectParams = {
  id: string;
  name: string;
  nominal: string;
  nilaiKontrak?: string;
  keterangan: string;
  status: 'Sedang Berjalan' | 'Selesai';
  pengeluaran?: string;
  transactions?: TransactionType[];
};

// PERBAIKAN: Definisikan RootStackParamList yang lengkap di sini
type RootStackParamList = {
  Welcome: undefined;
  Home: {
    newProject?: ProjectParams;
    deletedId?: string;
    completedProject?: ProjectParams;
    updatedProject?: ProjectParams;
    newTransaction?: TransactionType;
    masterSaldoUpdate?: number;
  } | undefined;
  InputProject: undefined;
  NewProject: undefined;
  SuccessInput: ProjectParams;
  DetailInputProject: ProjectParams;
  SuccessCompletion: Omit<ProjectParams, 'status'>;
  FinishedProjectDetail: ProjectParams;
  SuccessDeletion: { id: string };
  MyProject: undefined;
  ProjectDashboard: ProjectParams;
  InputRevenue: { projectId: string; project: ProjectParams };
  InputExpense: { projectId: string; project: ProjectParams };
  InputSaldoKas: { type: 'pemasukan' | 'pengeluaran'; isMasterSaldo?: boolean };
  SuccessInputTransaction: {
    type: 'pemasukan' | 'pengeluaran';
    amount: string;
    name: string;
    keterangan?: string;
    projectName: string;
    projectId: string;
    project?: ProjectParams;
    isMasterSaldo?: boolean;
    nominalValue?: number;
    newTransaction?: TransactionType;
    masterSaldoUpdate?: number;
  };
  TransactionDetail: {
    type: 'pemasukan' | 'pengeluaran';
    transactions: TransactionType[];
    projectName: string;
  };
  LaporanScreen: undefined;
  SaldoKasDashboard: undefined;
};

type HomeScreenRouteProp = RouteProp<RootStackParamList, 'Home'>;
type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

// Mock DB (session-level) - UPDATE UNTUK SUPPORT TRANSACTIONS
let _MOCK_PROJECT_DB: ProjectParams[] = [];

// PERBAIKAN: Inisialisasi virtual project untuk master-saldo
const initializeMasterSaldoProject = () => {
  const masterProjectExists = _MOCK_PROJECT_DB.some(p => p.id === 'master-saldo');
  if (!masterProjectExists) {
    const masterProject: ProjectParams = {
      id: 'master-saldo',
      name: 'Master Saldo Kas',
      nominal: '0',
      keterangan: 'Virtual project untuk transaksi master saldo',
      status: 'Sedang Berjalan',
      transactions: []
    };
    _MOCK_PROJECT_DB.unshift(masterProject);
    console.log('✅ Virtual master-saldo project initialized');
  }
};

// Panggil inisialisasi saat pertama kali
initializeMasterSaldoProject();

// UPDATE: Export functions untuk mengakses MOCK_PROJECT_DB
export const getMockProjectDB = () => _MOCK_PROJECT_DB;
export const MOCK_PROJECT_DB = getMockProjectDB();
export const setMockProjectDB = (newDB: ProjectParams[]) => {
  _MOCK_PROJECT_DB = newDB;
};
export const updateProjectInDB = (projectId: string, updates: Partial<ProjectParams>) => {
  const index = _MOCK_PROJECT_DB.findIndex(p => p.id === projectId);
  if (index !== -1) {
    _MOCK_PROJECT_DB[index] = { ..._MOCK_PROJECT_DB[index], ...updates };
    console.log('✅ Project updated in DB:', projectId, updates);
    return true;
  }
  return false;
};
export const deleteProjectFromDB = (projectId: string) => {
  _MOCK_PROJECT_DB = _MOCK_PROJECT_DB.filter(p => p.id !== projectId);
};

// PERBAIKAN LENGKAP: Helper untuk menambah transaksi ke project - FIXED
export const addTransactionToProject = (projectId: string, transaction: TransactionType) => {
  console.log('🔄 addTransactionToProject called:', { projectId, transaction });
  
  // Pastikan virtual project untuk master-saldo ada
  if (projectId === 'master-saldo') {
    initializeMasterSaldoProject();
  }
  
  const projectIndex = _MOCK_PROJECT_DB.findIndex(p => p.id === projectId);
  if (projectIndex !== -1) {
    if (!_MOCK_PROJECT_DB[projectIndex].transactions) {
      _MOCK_PROJECT_DB[projectIndex].transactions = [];
    }
    
    // Pastikan transaction memiliki timestamp
    const completeTransaction: TransactionType = {
      ...transaction,
      timestamp: transaction.timestamp || Date.now()
    };
    
    // Cek duplikat berdasarkan ID
    const existingIndex = _MOCK_PROJECT_DB[projectIndex].transactions!.findIndex(
      t => t.id === completeTransaction.id
    );
    
    if (existingIndex === -1) {
      _MOCK_PROJECT_DB[projectIndex].transactions!.unshift(completeTransaction);
      console.log('✅ Transaction added successfully. Total transactions:', _MOCK_PROJECT_DB[projectIndex].transactions!.length);
      return true;
    } else {
      console.log('⚠️ Transaction already exists, updating instead');
      _MOCK_PROJECT_DB[projectIndex].transactions![existingIndex] = completeTransaction;
      return true;
    }
  }
  
  console.log('❌ Project not found for transaction:', projectId);
  return false;
};

// PERBAIKAN: Helper untuk mendapatkan transaksi project - FIXED
export const getProjectTransactions = (projectId: string): TransactionType[] => {
  const project = _MOCK_PROJECT_DB.find(p => p.id === projectId);
  const transactions = project?.transactions || [];
  console.log('📊 getProjectTransactions:', { projectId, projectName: project?.name, transactionCount: transactions.length });
  return transactions;
};

// PERBAIKAN BARU: Helper untuk mendapatkan semua transaksi dari project tertentu dengan fallback
export const getProjectTransactionsWithFallback = (projectId: string): TransactionType[] => {
  console.log('🔄 getProjectTransactionsWithFallback called for:', projectId);
  
  // Cari project di database
  const project = _MOCK_PROJECT_DB.find(p => p.id === projectId);
  
  if (project) {
    const transactions = project.transactions || [];
    console.log(`📊 Found ${transactions.length} transactions for project: ${project.name}`);
    
    // Debug log untuk melihat detail transaksi
    transactions.forEach((t, index) => {
      console.log(`   📝 Transaction ${index}: ${t.type} - ${t.name} - ${t.nominal} - ${t.date}`);
    });
    
    return transactions.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }
  
  console.log('❌ Project not found for transactions:', projectId);
  return [];
};

// PERBAIKAN BARU: Helper untuk memastikan transaksi tersimpan dengan benar
export const ensureTransactionSaved = (projectId: string, transaction: TransactionType): boolean => {
  console.log('💾 ensureTransactionSaved called:', { projectId, transactionId: transaction.id });
  
  // Pastikan virtual project untuk master-saldo ada
  if (projectId === 'master-saldo') {
    initializeMasterSaldoProject();
  }
  
  const projectIndex = _MOCK_PROJECT_DB.findIndex(p => p.id === projectId);
  if (projectIndex === -1) {
    console.log('❌ Project not found for transaction saving:', projectId);
    return false;
  }
  
  // Inisialisasi array transactions jika belum ada
  if (!_MOCK_PROJECT_DB[projectIndex].transactions) {
    _MOCK_PROJECT_DB[projectIndex].transactions = [];
  }
  
  // Pastikan transaction memiliki timestamp
  const completeTransaction: TransactionType = {
    ...transaction,
    timestamp: transaction.timestamp || Date.now()
  };
  
  // Cek duplikat berdasarkan ID
  const existingIndex = _MOCK_PROJECT_DB[projectIndex].transactions!.findIndex(
    t => t.id === completeTransaction.id
  );
  
  if (existingIndex === -1) {
    // Tambahkan transaction baru
    _MOCK_PROJECT_DB[projectIndex].transactions!.unshift(completeTransaction);
    console.log('✅ Transaction saved successfully. Total transactions:', _MOCK_PROJECT_DB[projectIndex].transactions!.length);
    return true;
  } else {
    // Update transaction yang sudah ada
    _MOCK_PROJECT_DB[projectIndex].transactions![existingIndex] = completeTransaction;
    console.log('✅ Transaction updated successfully');
    return true;
  }
};

// PERBAIKAN LENGKAP: Helper untuk mendapatkan semua transaksi dari semua project - FIXED
export const getAllTransactions = (): TransactionType[] => {
  const allTransactions = _MOCK_PROJECT_DB.flatMap(project => 
    project.transactions ? project.transactions.filter(t => t !== null && t !== undefined) : []
  );
  
  console.log('📈 getAllTransactions - Total:', allTransactions.length);
  
  // PERBAIKAN: Debug log detail untuk master saldo transactions
  const masterTransactions = allTransactions.filter(t => 
    t.projectId === 'master-saldo' || t.projectName === "Master Saldo Kas"
  );
  console.log('📈 Master saldo transactions:', masterTransactions.length);
  masterTransactions.forEach(t => {
    console.log(`   💰 Master: ${t.type} - ${t.name} - ${t.nominal} - ${t.date}`);
  });
  
  const projectTransactions = allTransactions.filter(t => 
    t.projectId !== 'master-saldo' && t.projectName !== "Master Saldo Kas"
  );
  console.log('📈 Project transactions:', projectTransactions.length);
  
  return allTransactions.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
};

// PERBAIKAN BARU: Fungsi untuk debug semua data
export const debugAllData = () => {
  console.log('🐛 === DEBUG ALL DATA ===');
  console.log('💰 Master Saldo:', _MASTER_SALDO);
  console.log('📁 Total Projects:', _MOCK_PROJECT_DB.length);
  
  _MOCK_PROJECT_DB.forEach((project, index) => {
    console.log(`   Project ${index}: ${project.name} (${project.id})`);
    console.log(`     Status: ${project.status}`);
    console.log(`     Nominal: ${project.nominal}`);
    console.log(`     Pengeluaran: ${project.pengeluaran}`);
    console.log(`     Transactions: ${project.transactions?.length || 0}`);
    
    if (project.transactions && project.transactions.length > 0) {
      project.transactions.forEach((transaction, tIndex) => {
        console.log(`       💰 ${tIndex}: ${transaction.type} - ${transaction.name} - ${transaction.nominal} - ${transaction.date}`);
      });
    }
  });
  console.log('🐛 === END DEBUG ===');
};

// UPDATE: SaldoKasCard dengan support negative value
const SaldoKasCard: React.FC<{ saldo: number }> = React.memo(({ saldo }) => {
  const isNegative = saldo < 0;
  const displaySaldo = isNegative ? `- ${formatRupiah(Math.abs(saldo))}` : formatRupiah(saldo);
  
  return (
    <View style={saldoStyles.cardContainer}>
      <LinearGradient
        colors={isNegative ? ['#FF5252', '#D32F2F'] : ['#37474F', '#263238']}
        style={saldoStyles.backgroundGradient}
        start={{ x: 0.1, y: 0.1 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={saldoStyles.cardContent}>
          <Text style={saldoStyles.cardTitle}>Master Saldo</Text>
          <Text style={saldoStyles.cardSubtitle}>MJF-Finance</Text>
          <Text style={[
            saldoStyles.cardAmount,
            { color: isNegative ? '#FFCDD2' : '#FFF' }
          ]}>
            {displaySaldo}
          </Text>
        </View>
        <View style={saldoStyles.abstractShape1}></View>
        <View style={saldoStyles.abstractShape2}></View>
      </LinearGradient>
      <View style={[
        saldoStyles.cardBottomDecoration,
        { backgroundColor: isNegative ? '#D32F2F' : '#FF9800' }
      ]}></View>
    </View>
  );
});

const ProjectHistoryCard: React.FC<{ project: ProjectParams; onPress: (p: ProjectParams) => void; }> = React.memo(({ project, onPress }) => {
  const isFinished = project.status === 'Selesai';
  const statusColor = isFinished ? '#4CAF50' : '#FF3D00';
  const iconName = isFinished ? 'checkmark-circle' : 'time-outline';

  return (
    <TouchableOpacity 
        style={historyStyles.cardContainer}
        onPress={() => onPress(project)}
    >
      <View style={[historyStyles.iconCircle, { backgroundColor: (isFinished ? '#E8F5E9' : '#FFEBEE') }]}>
        <Ionicons name={iconName as any} size={24} color={statusColor} />
      </View>

      <View style={historyStyles.textContainer}>
        <Text style={historyStyles.nameText}>{project.name}</Text>
        <Text style={[historyStyles.statusText, { color: statusColor }]}>{project.status}</Text>
      </View>

      <View style={historyStyles.checkButton}>
        <Text style={historyStyles.checkButtonText}>Cek</Text>
      </View>
    </TouchableOpacity>
  );
});

// PERBAIKAN: Update tipe untuk QuickActionButton
const QuickActionButton: React.FC<{ 
  iconName: any; 
  label: string; 
  color: string; 
  onPress: () => void; 
}> = React.memo(({ iconName, label, color, onPress }) => {
  return (
    <TouchableOpacity style={actionStyles.buttonWrapper} onPress={onPress}>
      <View style={[actionStyles.iconContainer, { backgroundColor: color + '15', borderColor: color, borderWidth: 1 }]}>
        <Ionicons name={iconName} size={28} color={color} />
      </View>
      <Text style={actionStyles.label}>{label}</Text>
    </TouchableOpacity>
  );
});

/* ---------------- HomeScreen ---------------- */
const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const route = useRoute<HomeScreenRouteProp>();

  const [projects, setProjects] = useState<ProjectParams[]>(_MOCK_PROJECT_DB);
  const [masterSaldo, setMasterSaldo] = useState(_MASTER_SALDO);

  // UPDATE: Hitung saldo total termasuk MASTER_SALDO
  const saldoTotal = useMemo(() => {
    const projectSaldo = projects.reduce((acc, p) => {
      // Skip virtual project master-saldo dalam perhitungan project saldo
      if (p.id === 'master-saldo') return acc;
      
      const nominal = parseInt(String(p.nominal ?? '').replace(/[^0-9]/g, '') || '0', 10);
      const pengeluaran = parseInt(String(p.pengeluaran ?? '0').replace(/[^0-9]/g, '') || '0', 10);
      const diff = (isNaN(nominal) ? 0 : nominal) - (isNaN(pengeluaran) ? 0 : pengeluaran);
      return acc + diff;
    }, 0);

    // Gabungkan dengan master saldo
    return projectSaldo + masterSaldo;
  }, [projects, masterSaldo]);

  // PERBAIKAN LENGKAP: useFocusEffect dengan handling transaction yang lebih baik
useFocusEffect(
  useCallback(() => {
    const newProject = route.params?.newProject;
    const deletedId = route.params?.deletedId;
    const completedProject = route.params?.completedProject;
    const updatedProject = route.params?.updatedProject;
    const newTransaction = route.params?.newTransaction;
    const masterSaldoUpdate = route.params?.masterSaldoUpdate;

    console.log('🏠 HomeScreen useFocusEffect - Received params:', {
      newTransaction: newTransaction?.id,
      masterSaldoUpdate,
      newProject: newProject?.id,
      deletedId
    });

    const shouldClearNewProject = !!newProject;
    const shouldClearDeletedId = !!deletedId;
    const shouldClearCompletedProject = !!completedProject;
    const shouldClearUpdatedProject = !!updatedProject;
    const shouldClearNewTransaction = !!newTransaction;
    const shouldClearMasterSaldoUpdate = masterSaldoUpdate !== undefined;

    let updatedDB = [..._MOCK_PROJECT_DB];
    let changed = false;

    // PERBAIKAN: Handle master saldo update dengan priority tinggi
    if (shouldClearMasterSaldoUpdate) {
      console.log('💰 HomeScreen - Processing masterSaldoUpdate:', {
        before: _MASTER_SALDO,
        update: masterSaldoUpdate
      });
      
      _MASTER_SALDO = masterSaldoUpdate;
      setMasterSaldo(masterSaldoUpdate);
      changed = true;
      console.log('💰 HomeScreen - Master saldo updated:', _MASTER_SALDO);
    }

    // PERBAIKAN LENGKAP: Handle new transaction dengan duplicate prevention
    if (newTransaction) {
      console.log('🔄 HomeScreen - Processing new transaction:', {
        id: newTransaction.id,
        type: newTransaction.type,
        projectId: newTransaction.projectId,
        amount: newTransaction.nominal
      });
      
      // PERBAIKAN: Cek apakah transaction sudah diproses sebelumnya
      const isAlreadyProcessed = _MOCK_PROJECT_DB.some(project => 
        project.transactions?.some(t => t.id === newTransaction.id)
      );
      
      if (isAlreadyProcessed) {
        console.log('⚠️ HomeScreen - Transaction already processed, skipping:', newTransaction.id);
      } else {
        console.log('✅ HomeScreen - New transaction, processing...');
        
        // PERBAIKAN: Handle transaction untuk master saldo
        if (newTransaction.projectId === 'master-saldo' || newTransaction.projectName === "Master Saldo Kas") {
          console.log('💰 HomeScreen - Master saldo transaction detected');
          
          // Pastikan virtual project untuk master-saldo ada
          initializeMasterSaldoProject();
          
          // Cari project master-saldo
          let masterProjectIndex = updatedDB.findIndex(p => p.id === 'master-saldo');
          
          if (masterProjectIndex === -1) {
            // Buat virtual project untuk master-saldo jika belum ada
            const masterProject: ProjectParams = {
              id: 'master-saldo',
              name: 'Master Saldo Kas',
              nominal: '0',
              keterangan: 'Virtual project untuk transaksi master saldo',
              status: 'Sedang Berjalan',
              transactions: []
            };
            updatedDB.unshift(masterProject);
            masterProjectIndex = 0;
            changed = true;
            console.log('✅ HomeScreen - Created virtual master-saldo project');
          }
          
          // Tambahkan transaction ke virtual project
          if (!updatedDB[masterProjectIndex].transactions) {
            updatedDB[masterProjectIndex].transactions = [];
          }
          
          // PERBAIKAN: Cek duplikat lagi untuk memastikan
          const existingIndex = updatedDB[masterProjectIndex].transactions!.findIndex(
            t => t.id === newTransaction.id
          );
          
          if (existingIndex === -1) {
            updatedDB[masterProjectIndex].transactions!.unshift(newTransaction);
            changed = true;
            console.log('✅ HomeScreen - Master saldo transaction added to virtual project');
            
            // PERBAIKAN: Debug log transaction yang ditambahkan
            console.log('📊 Master transaction details:', {
              type: newTransaction.type,
              name: newTransaction.name,
              nominal: newTransaction.nominal,
              date: newTransaction.date
            });
          } else {
            console.log('⚠️ HomeScreen - Master saldo transaction already exists in virtual project, skipping');
          }
        } 
        // PERBAIKAN: Handle transaction untuk project biasa
        else if (newTransaction.projectId) {
          console.log('🔄 HomeScreen - Processing project transaction:', newTransaction.projectId);
          
          // PERBAIKAN: Cek apakah project exists
          const projectExists = updatedDB.some(p => p.id === newTransaction.projectId);
          if (!projectExists) {
            console.log('❌ HomeScreen - Project not found for transaction:', newTransaction.projectId);
          } else {
            const transactionAdded = addTransactionToProject(newTransaction.projectId, newTransaction);
            
            if (transactionAdded) {
              changed = true;
              console.log('✅ HomeScreen - Project transaction processed successfully');
            } else {
              console.log('❌ HomeScreen - Failed to process project transaction, trying manual approach');
              
              // Fallback: Coba tambahkan manual ke updatedDB
              const projectIndex = updatedDB.findIndex(p => p.id === newTransaction.projectId);
              if (projectIndex !== -1) {
                if (!updatedDB[projectIndex].transactions) {
                  updatedDB[projectIndex].transactions = [];
                }
                
                // PERBAIKAN: Cek duplikat untuk manual approach
                const existingIndex = updatedDB[projectIndex].transactions!.findIndex(
                  t => t.id === newTransaction.id
                );
                
                if (existingIndex === -1) {
                  updatedDB[projectIndex].transactions!.unshift(newTransaction);
                  changed = true;
                  console.log('✅ HomeScreen - Project transaction added manually to updatedDB');
                } else {
                  console.log('⚠️ HomeScreen - Project transaction already exists in manual approach');
                }
              } else {
                console.log('❌ HomeScreen - Project not found for manual transaction addition');
              }
            }
          }
        } else {
          console.log('❌ HomeScreen - Transaction has no projectId, cannot process');
        }
      }
    }

    // Handle project updates (non-transaction)
    const projectsToProcess = [newProject, completedProject, updatedProject].filter(Boolean) as ProjectParams[];

    projectsToProcess.forEach(p => {
      // Skip jika ini virtual master-saldo project
      if (p.id === 'master-saldo') return;
      
      const idx = updatedDB.findIndex(dbP => dbP.id === p.id);
      if (idx !== -1) {
        updatedDB[idx] = p;
        changed = true;
        console.log(`✅ HomeScreen - Updated project: ${p.name}`);
      } else if (p === newProject) {
        updatedDB = [p, ...updatedDB];
        changed = true;
        console.log(`✅ HomeScreen - Added new project: ${p.name}`);
      }
    });

    if (deletedId) {
      // Jangan hapus virtual master-saldo project
      if (deletedId !== 'master-saldo') {
        const beforeCount = updatedDB.length;
        updatedDB = updatedDB.filter(p => p.id !== deletedId);
        if (updatedDB.length < beforeCount) {
          changed = true;
          console.log(`✅ HomeScreen - Deleted project: ${deletedId}`);
        }
      }
    }

    if (changed) {
      _MOCK_PROJECT_DB = updatedDB;
      setProjects(_MOCK_PROJECT_DB);
      console.log('🔄 HomeScreen - Data updated successfully');
      
      // PERBAIKAN: Debug log untuk melihat state akhir
      debugAllData();
    } else {
      if (projects !== _MOCK_PROJECT_DB) {
        setProjects(_MOCK_PROJECT_DB);
      }
      console.log('ℹ️ HomeScreen - No changes detected');
    }

    return () => {
      if (shouldClearNewProject || shouldClearDeletedId || shouldClearCompletedProject || shouldClearUpdatedProject || shouldClearNewTransaction || shouldClearMasterSaldoUpdate) {
        const paramsToClear: Partial<RootStackParamList['Home']> = {};
        if (shouldClearNewProject) paramsToClear.newProject = undefined;
        if (shouldClearDeletedId) paramsToClear.deletedId = undefined;
        if (shouldClearCompletedProject) paramsToClear.completedProject = undefined;
        if (shouldClearUpdatedProject) paramsToClear.updatedProject = undefined;
        if (shouldClearNewTransaction) paramsToClear.newTransaction = undefined;
        if (shouldClearMasterSaldoUpdate) paramsToClear.masterSaldoUpdate = undefined;
        navigation.setParams(paramsToClear as any);
        
        console.log('🧹 HomeScreen cleanup - Cleared params:', {
          newTransaction: shouldClearNewTransaction,
          masterSaldoUpdate: shouldClearMasterSaldoUpdate,
          newProject: shouldClearNewProject
        });
      }
    };
  }, [route.params, navigation, projects])
);

  // Handler functions
  const handleProjectPress = () => {
    navigation.navigate('InputProject');
  };

  const handleSaldoKasPress = () => {
    navigation.navigate('SaldoKasDashboard' as any);
  };

  const handleProjectCardPress = (project: ProjectParams) => {
    // Skip virtual master-saldo project dari project card
    if (project.id === 'master-saldo') {
      navigation.navigate('SaldoKasDashboard' as any);
    } else {
      navigation.navigate('ProjectDashboard', project);
    }
  };

  // Filter projects untuk exclude virtual master-saldo project dari tampilan
  const displayProjects = useMemo(() => {
    return projects.filter(project => project.id !== 'master-saldo');
  }, [projects]);

  const PADDING_H = width * 0.05;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      <View style={[styles.fixedTopContainer, { paddingHorizontal: PADDING_H }]}>
        <View style={styles.header}>
          <Text style={styles.greetingText}>Welcome,</Text>
          <Text style={styles.titleText}>MJF-Finance</Text>
        </View>

        <SaldoKasCard saldo={saldoTotal} />

        <View style={styles.quickActionContainer}>
          <QuickActionButton 
            iconName="folder-open" 
            label="Project" 
            color="#469FEF" 
            onPress={handleProjectPress}
          />
          <QuickActionButton 
            iconName="wallet" 
            label="Saldo Kas" 
            color="#E74C3C" 
            onPress={handleSaldoKasPress}
          />
        </View>

        <Text style={styles.historyTitle}>HISTORI PROJECT</Text>
      </View>

      <ScrollView 
        style={styles.historyVerticalScroll} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40, paddingHorizontal: PADDING_H }} 
      >
        {displayProjects.length > 0 ? (
            displayProjects.map(p => <ProjectHistoryCard key={p.id} project={p} onPress={handleProjectCardPress} />)
        ) : (
            <View style={historyStyles.placeholderContainerFullWidth}>
                <Text style={styles.historyPlaceholderText}>Riwayat transaksi akan muncul di sini.</Text>
            </View>
        )}
      </ScrollView>
    </View>
  );
};

const PADDING_H = width * 0.05;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  fixedTopContainer: {
    paddingTop: height * 0.05,
    backgroundColor: '#f5f5f5',
  },
  historyVerticalScroll: {
    flex: 1,
  },
  header: { marginBottom: 20, marginTop:  25 },
  greetingText: { fontSize: 24, color: '#333' },
  titleText: { fontSize: 26, fontWeight: '800', color: '#333'},
  quickActionContainer: { 
    flexDirection: 'row', 
    justifyContent: 'flex-start', 
    marginVertical: 20, 
  },
  historyTitle: { fontSize: 14, fontWeight: 'bold', color: '#555', marginTop: 10, marginBottom: 12 },
  historyPlaceholderText: { color: '#aaa', fontSize: 16 },
});

const saldoStyles = StyleSheet.create({
  cardContainer: { width: '100%', height: 200, borderRadius: 20, overflow: 'hidden', elevation: 8 },
  backgroundGradient: { flex: 1, padding: 20, position: 'relative', justifyContent: 'space-between' },
  cardContent: { zIndex: 10 },
  cardTitle: { fontSize: 20, color: '#ddd' },
  cardSubtitle: { fontSize: 12, color: '#aaa', fontWeight: 'bold', marginTop: 5 },
  cardAmount: { fontSize: 28, color: '#FFF', fontWeight: 'bold', marginTop: 55},
  abstractShape1: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: '#80DEEA', top: -50, right: -50, opacity: 0.6 },
  abstractShape2: { position: 'absolute', width: 100, height: 100, borderRadius: 50, backgroundColor: '#7C4DFF', bottom: -30, right: 50, opacity: 0.8 },
  cardBottomDecoration: { height: 10, backgroundColor: '#FF9800' },
});

const actionStyles = StyleSheet.create({
  buttonWrapper: { alignItems: 'center', width: width * 0.25, marginRight: 20 }, 
  iconContainer: { width: 70, height: 70, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '500', color: '#555', textAlign: 'center' },
});

const historyStyles = StyleSheet.create({
    cardContainer: {
        width: '100%', 
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        paddingVertical: 15,
        paddingHorizontal: 10,
        borderRadius: 12,
        marginBottom: 10, 
        borderWidth: 1,
        borderColor: '#EEE',
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    textContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    nameText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
    },
    statusText: {
        fontSize: 13,
        marginTop: 2,
    },
    checkButton: {
        backgroundColor: '#1E88E5',
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 10,
    },
    checkButtonText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '700',
    },
    placeholderContainerFullWidth: {
        height: 150,
        width: '100%', 
        backgroundColor: '#fff',
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#eee',
    },
});

export default HomeScreen;