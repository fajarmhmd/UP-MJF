// [file name]: InputExpenseScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState, useEffect } from 'react';
import {
  Alert,
  Dimensions,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

// IMPORT fungsi helper dari HomeScreen
import { MOCK_PROJECT_DB, addTransactionToProject, updateProjectInDB } from './HomeScreen';

const { width, height } = Dimensions.get('window');

type ProjectType = {
  id: string;
  name: string;
  nominal: string;
  nilaiKontrak?: string;
  keterangan: string;
  status: 'Sedang Berjalan' | 'Selesai';
  pengeluaran?: string;
  transactions?: any[];
};

/**
 * --- UTILITY FORMAT RUPIAH ---
 */
const formatNumber = (num: string): string => {
  const cleaned = num.replace(/[^0-9]/g, '');
  if (!cleaned) return '';
  return parseInt(cleaned, 10).toLocaleString('id-ID');
};

const formatRupiah = (amount: number): string => {
  return 'Rp. ' + amount.toLocaleString('id-ID');
};

/**
 * --- INPUT PENGELUARAN SCREEN ---
 */
const InputExpenseScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { projectId, project: existingProject } = route.params ?? { projectId: undefined, project: undefined }; 

  const [expenseName, setExpenseName] = useState('');
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [currentProject, setCurrentProject] = useState<ProjectType | null>(null);
  
  const [isNameFocused, setIsNameFocused] = useState(false);
  const [isNominalFocused, setIsNominalFocused] = useState(false);
  const [isKeteranganFocused, setIsKeteranganFocused] = useState(false);

  // PERBAIKAN: Load project data dari MOCK_PROJECT_DB
  useEffect(() => {
    let projectIdToUse = projectId || existingProject?.id;
    
    if (!projectIdToUse) {
      Alert.alert("Error", "Project tidak valid");
      navigation.goBack();
      return;
    }

    // Cari project di MOCK_PROJECT_DB
    const projectFromDB = MOCK_PROJECT_DB.find((p: ProjectType) => p.id === projectIdToUse);
    
    if (projectFromDB) {
      setCurrentProject(projectFromDB);
      console.log('📊 InputExpense - Loaded project from DB:', {
        name: projectFromDB.name,
        nominal: projectFromDB.nominal,
        pengeluaran: projectFromDB.pengeluaran
      });
    } else if (existingProject) {
      setCurrentProject(existingProject);
      console.log('📊 InputExpense - Using existing project from params:', {
        name: existingProject.name,
        nominal: existingProject.nominal,
        pengeluaran: existingProject.pengeluaran
      });
    } else {
      Alert.alert("Error", "Project tidak ditemukan");
      navigation.goBack();
    }
  }, [projectId, existingProject, navigation]);

  const handleNominalChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    setNominal(cleaned);
  };
  
  const displayedNominal = formatNumber(nominal);

  // PERBAIKAN: handleSave yang benar untuk update pengeluaran project
  const handleSave = () => {
    if (!expenseName || !nominal) {
        Alert.alert("Data Belum Lengkap", "Mohon isi Nama Pengeluaran dan Nominal.");
        return;
    }
    
    const nominalValue = parseInt(nominal.replace(/[^0-9]/g, ''), 10);
    if (isNaN(nominalValue) || nominalValue <= 0) {
        Alert.alert("Nominal Invalid", "Nominal harus lebih dari nol.");
        return;
    }

    if (!currentProject) {
      Alert.alert("Error", "Project tidak ditemukan.");
      return;
    }

    const projectIdToUse = currentProject.id;

    // PERBAIKAN: Buat transaction object yang lengkap untuk pengeluaran
    const newTransaction = {
      id: 'trx_expense_' + Date.now().toString(),
      type: 'pengeluaran' as const,
      name: expenseName,
      keterangan: keterangan,
      nominal: String(nominalValue),
      date: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }),
      projectId: projectIdToUse,
      projectName: currentProject.name,
      timestamp: Date.now(),
    };

    console.log('💰 Creating expense transaction:', newTransaction);

    // PERBAIKAN: Hitung pengeluaran baru
    const currentPengeluaran = parseInt(String(currentProject.pengeluaran ?? '0').replace(/[^0-9]/g, '') || '0', 10);
    const newTotalPengeluaran = currentPengeluaran + nominalValue;
    
    console.log('📊 Expense calculation:', {
      currentPengeluaran,
      nominalValue,
      newTotalPengeluaran
    });

    // PERBAIKAN: Update project di MOCK_PROJECT_DB
    const updateSuccess = updateProjectInDB(projectIdToUse, {
      pengeluaran: String(newTotalPengeluaran)
    });

    if (!updateSuccess) {
      Alert.alert("Error", "Gagal update data project");
      return;
    }

    // PERBAIKAN: Tambahkan transaction ke project
    console.log('🔄 Adding expense transaction to project:', projectIdToUse);
    const transactionAdded = addTransactionToProject(projectIdToUse, newTransaction);
    
    if (!transactionAdded) {
      console.log('❌ Failed to add expense transaction');
      Alert.alert("Error", "Gagal menambahkan transaksi");
      return;
    }

    console.log('✅ Expense transaction added successfully');

    // PERBAIKAN: Dapatkan project yang sudah diupdate
    const updatedProject = {
      ...currentProject,
      pengeluaran: String(newTotalPengeluaran)
    };

    // PERBAIKAN: Navigate ke Success screen dengan data yang lengkap
    navigation.replace("SuccessInputTransaction", {
      type: 'pengeluaran',
      amount: String(nominalValue),
      name: expenseName,
      keterangan: keterangan,
      projectName: updatedProject.name,
      projectId: projectIdToUse,
      project: updatedProject,
      newTransaction: newTransaction,
      nominalValue: nominalValue,
      isMasterSaldo: false,
    });
  };

  const getInputStyle = (isFocused: boolean) => ({
    ...styles.input,
    borderColor: isFocused ? '#E74C3C' : '#E7ECF3',
    backgroundColor: isFocused ? '#fff' : '#F7F9FB',
    shadowOpacity: isFocused ? 0.1 : 0.05,
    borderWidth: isFocused ? 1.5 : 1,
  });

  const getTextAreaStyle = (isFocused: boolean) => ({
    ...styles.textArea,
    borderColor: isFocused ? '#E74C3C' : '#E7ECF3',
    backgroundColor: isFocused ? '#fff' : '#F7F9FB',
    shadowOpacity: isFocused ? 0.1 : 0.05,
    borderWidth: isFocused ? 1.5 : 1,
  });

  // PERBAIKAN: Tampilkan info project dengan data real-time
  const renderProjectInfo = () => {
    if (!currentProject) return null;

    const currentPemasukan = parseInt(String(currentProject.nominal ?? '0').replace(/[^0-9]/g, '') || '0', 10);
    const currentPengeluaran = parseInt(String(currentProject.pengeluaran ?? '0').replace(/[^0-9]/g, '') || '0', 10);
    const sisaSaldo = currentPemasukan - currentPengeluaran;

    return (
      <View style={styles.projectInfo}>
        <Text style={styles.projectInfoLabel}>Project:</Text>
        <Text style={styles.projectInfoValue}>{currentProject.name}</Text>
        
        <View style={styles.projectStats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Pemasukan:</Text>
            <Text style={[styles.statValue, { color: '#2ECC71' }]}>
              {formatRupiah(currentPemasukan)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Pengeluaran:</Text>
            <Text style={[styles.statValue, { color: '#E74C3C' }]}>
              {formatRupiah(currentPengeluaran)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Sisa Saldo:</Text>
            <Text style={[styles.statValue, { 
              color: sisaSaldo < 0 ? '#E74C3C' : '#2ECC71' 
            }]}>
              {formatRupiah(sisaSaldo)}
            </Text>
          </View>
        </View>

        {/* Preview setelah pengeluaran baru */}
        {nominal && (
          <View style={styles.previewAfter}>
            <Text style={styles.previewAfterLabel}>Setelah Pengeluaran:</Text>
            <Text style={[styles.previewAfterValue, { 
              color: (sisaSaldo - parseInt(nominal || '0')) < 0 ? '#E74C3C' : '#2ECC71' 
            }]}>
              {formatRupiah(sisaSaldo - parseInt(nominal || '0'))}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
            <Ionicons name="chevron-back" size={24} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Input Pengeluaran</Text>
      </View>

      {/* BODY / FORM */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>DETAIL INFORMATION</Text>

          {/* Info Project */}
          {renderProjectInfo()}

          {/* Form: Nama Pengeluaran */}
          <Text style={styles.label}>Nama Pengeluaran</Text>
          <TextInput
              style={getInputStyle(isNameFocused)}
              placeholder="Contoh: Pembelian Material, Bayar Tukang, dll."
              value={expenseName}
              onChangeText={setExpenseName}
              onFocus={() => setIsNameFocused(true)}
              onBlur={() => setIsNameFocused(false)}
          />

          {/* Form: Nominal */}
          <Text style={styles.label}>Nominal Pengeluaran</Text>
          <TextInput
              style={getInputStyle(isNominalFocused)}
              placeholder="Contoh: 500000"
              value={displayedNominal}
              onChangeText={handleNominalChange}
              keyboardType="numeric"
              onFocus={() => setIsNominalFocused(true)}
              onBlur={() => setIsNominalFocused(false)}
          />

          {/* Form: Keterangan */}
          <Text style={styles.label}>Keterangan (Opsional)</Text>
          <TextInput
              style={getTextAreaStyle(isKeteranganFocused)}
              placeholder="Tambahkan keterangan detail pengeluaran..."
              value={keterangan}
              onChangeText={setKeterangan}
              multiline={true}
              numberOfLines={4}
              textAlignVertical="top"
              onFocus={() => setIsKeteranganFocused(true)}
              onBlur={() => setIsKeteranganFocused(false)}
          />

          {/* Tombol Simpan */}
          <TouchableOpacity 
            style={[
              styles.saveButton,
              (!expenseName || !nominal) && styles.saveButtonDisabled
            ]} 
            onPress={handleSave}
            disabled={!expenseName || !nominal}
          >
            <Text style={styles.saveButtonText}>
              Simpan Pengeluaran
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* FOOTER - Home Button */}
      <View style={styles.bottomWrap}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.9}
          onPress={() => navigation.navigate("Home")}
        >
          <LinearGradient colors={["#5C3EFF", "#6C56F0"]} style={styles.homeInner}>
            <Ionicons name="home" size={20} color="#fff" />
            <Text style={styles.homeLabel}>Dashboard Utama</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: "#F7F9FB" 
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 100,
  },
  
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  headerBack: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0A0A0A',
  },
  
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 20,
  },
  
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9AA4B2',
    marginBottom: 20,
  },

  projectInfo: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#E74C3C',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  projectInfoLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    marginBottom: 8,
  },
  projectInfoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  projectStats: {
    gap: 6,
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },
  statValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewAfter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E7ECF3',
  },
  previewAfterLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  previewAfterValue: {
    fontSize: 14,
    fontWeight: '800',
  },

  label: {
      fontSize: 15,
      fontWeight: '600',
      color: '#333',
      marginBottom: 6,
      marginTop: 15,
  },
  
  input: {
    width: '100%',
    minHeight: 50,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 4,
  },

  textArea: {
    width: '100%',
    minHeight: 100,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 4,
    textAlignVertical: 'top',
  },

  saveButton: {
    marginTop: 30,
    width: '100%',
    height: 54,
    borderRadius: 14,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#E74C3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  saveButtonDisabled: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E0E0E0',
  },
  saveButtonText: {
    color: '#E74C3C',
    fontSize: 18,
    fontWeight: '700',
  },

  // Bottom Home Button
  bottomWrap: {
    position: "absolute",
    bottom: 25,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  homeButton: {
    width: width * 0.55, 
    height: 50, 
    borderRadius: 25,
    overflow: "hidden",
    elevation: 12, 
    shadowColor: "#5C3EFF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  homeInner: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  homeLabel: { 
    color: "#fff", 
    fontWeight: "700", 
    fontSize: 16 
  },
});

export default InputExpenseScreen;