// [file name]: InputRevenueScreen.tsx
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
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

// IMPORT MOCK_PROJECT_DB dan fungsi helper dari HomeScreen
import { MOCK_PROJECT_DB, addTransactionToProject, updateProjectInDB, getMockProjectDB } from './HomeScreen';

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

/**
 * --- INPUT PEMASUKAN SCREEN ---
 */
const InputRevenueScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { projectId, project: existingProject } = route.params ?? { projectId: undefined, project: undefined }; 

  const [revenueName, setRevenueName] = useState('');
  const [nominal, setNominal] = useState('');
  const [keterangan, setKeterangan] = useState('');
  
  const [isNameFocused, setIsNameFocused] = useState(false);
  const [isNominalFocused, setIsNominalFocused] = useState(false);
  const [isKeteranganFocused, setIsKeteranganFocused] = useState(false);

  const handleNominalChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    setNominal(cleaned);
  };
  
  const displayedNominal = formatNumber(nominal);

  // PERBAIKAN LENGKAP: handleSave dengan update project data yang benar
  const handleSave = () => {
    if (!revenueName || !nominal) {
        Alert.alert("Data Belum Lengkap", "Mohon isi Nama Pemasukan dan Nominal.");
        return;
    }
    
    const nominalValue = parseInt(nominal.replace(/[^0-9]/g, ''), 10);
    if (isNaN(nominalValue) || nominalValue <= 0) {
        Alert.alert("Nominal Invalid", "Nominal harus lebih dari nol.");
        return;
    }

    let updatedProject = existingProject ?? null;
    let projectIdToUse = projectId || existingProject?.id || '';
    
    console.log('💰 InputRevenue - Starting save process:', {
      projectId: projectIdToUse,
      nominalValue,
      existingNominal: existingProject?.nominal
    });

    // PERBAIKAN: Buat transaction object yang lengkap
    const newTransaction = {
      id: 'trx_' + Date.now().toString(),
      type: 'pemasukan' as const,
      name: revenueName,
      keterangan: keterangan,
      nominal: String(nominalValue),
      date: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }),
      projectId: projectIdToUse,
      projectName: existingProject?.name || 'Unknown Project',
      timestamp: Date.now(),
    };

    console.log('💰 Creating revenue transaction:', newTransaction);

    if (projectIdToUse) {
      // PERBAIKAN: Cari project di database yang ter-update
      const currentDB = getMockProjectDB();
      const projectIndex = currentDB.findIndex((p: any) => p.id === projectIdToUse);
      
      if (projectIndex !== -1) {
        // PERBAIKAN: Hitung nominal baru dengan benar
        const currentProject = currentDB[projectIndex];
        const currentNominal = parseInt(String(currentProject.nominal ?? '').replace(/[^0-9]/g, '') || '0', 10);
        const newTotal = currentNominal + nominalValue;
        
        console.log('📊 Revenue calculation:', {
          currentNominal,
          nominalValue,
          newTotal
        });

        // PERBAIKAN: Update project di database dengan nominal baru
        const updateSuccess = updateProjectInDB(projectIdToUse, {
          nominal: String(newTotal)
        });

        if (!updateSuccess) {
          Alert.alert("Error", "Gagal update data project");
          return;
        }

        // Dapatkan project yang sudah diupdate
        updatedProject = {
          ...currentProject,
          nominal: String(newTotal)
        };

        console.log('✅ Project updated successfully:', {
          oldNominal: currentProject.nominal,
          newNominal: updatedProject.nominal
        });

        // PERBAIKAN: Pastikan transaction ditambahkan ke project
        console.log('🔄 Adding transaction to project:', projectIdToUse);
        const transactionAdded = addTransactionToProject(projectIdToUse, newTransaction);
        
        if (transactionAdded) {
          console.log('✅ Revenue transaction added successfully');
        } else {
          console.log('❌ Failed to add revenue transaction');
          // Tetap lanjut karena project data sudah diupdate
        }

      } else {
        console.log('❌ Project not found in DB, using existing project data');
        if (existingProject) {
          const curr = parseInt(String(existingProject.nominal ?? '').replace(/[^0-9]/g, '') || '0', 10);
          const newTotal = curr + nominalValue;
          updatedProject = { ...existingProject, nominal: String(newTotal) };
          
          // PERBAIKAN: Tambahkan transaction meskipun project tidak ditemukan di DB
          console.log('🔄 Adding transaction to existing project (not in DB):', projectIdToUse);
          const transactionAdded = addTransactionToProject(projectIdToUse, newTransaction);
          
          if (transactionAdded) {
            console.log('✅ Revenue transaction added to existing project');
          }
        } else {
          Alert.alert("Project Tidak Ditemukan", "Tidak ada project yang dipilih.");
          return;
        }
      }
    } else {
      if (existingProject) {
        const curr = parseInt(String(existingProject.nominal ?? '').replace(/[^0-9]/g, '') || '0', 10);
        const newTotal = curr + nominalValue;
        updatedProject = { ...existingProject, nominal: String(newTotal) };
        
        // PERBAIKAN: Tambahkan transaction
        console.log('🔄 Adding transaction to existing project (no projectId):', existingProject.id);
        const transactionAdded = addTransactionToProject(existingProject.id, newTransaction);
        
        if (transactionAdded) {
          console.log('✅ Revenue transaction added successfully');
        }
      } else {
        Alert.alert("Project Tidak Ditemukan", "Tidak ada project yang dipilih.");
        return;
      }
    }

    // PERBAIKAN: Debug final state sebelum navigasi
    console.log('🎯 Final state before navigation to Success:');
    console.log('📊 Updated Project:', {
      id: updatedProject?.id,
      name: updatedProject?.name,
      nominal: updatedProject?.nominal,
      pengeluaran: updatedProject?.pengeluaran
    });
    console.log('📊 New Transaction:', newTransaction);

    // PERBAIKAN: Kirim transaction ke Success screen untuk diproses di Home
    navigation.replace("SuccessInputTransaction", {
      type: 'pemasukan',
      amount: nominal,
      name: revenueName,
      keterangan: keterangan,
      projectName: updatedProject?.name || 'Unknown Project',
      projectId: projectIdToUse,
      project: updatedProject, // KIRIM PROJECT YANG SUDAH DIUPDATE
      newTransaction: newTransaction,
      nominalValue: nominalValue,
      isMasterSaldo: false,
    });
  };

  const getInputStyle = (isFocused: boolean) => ({
    ...styles.input,
    borderColor: isFocused ? '#5C75F0' : '#E7ECF3',
    backgroundColor: isFocused ? '#fff' : '#F7F9FB',
    shadowOpacity: isFocused ? 0.1 : 0.05,
    borderWidth: isFocused ? 1.5 : 1,
  });

  const getTextAreaStyle = (isFocused: boolean) => ({
    ...styles.textArea,
    borderColor: isFocused ? '#5C75F0' : '#E7ECF3',
    backgroundColor: isFocused ? '#fff' : '#F7F9FB',
    shadowOpacity: isFocused ? 0.1 : 0.05,
    borderWidth: isFocused ? 1.5 : 1,
  });

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Input Pemasukan</Text>
      </View>

      {/* BODY / FORM */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>DETAIL INFORMATION</Text>

          {/* PERBAIKAN: Tampilkan info project dengan data real-time */}
          {existingProject && (
            <View style={styles.projectInfo}>
              <Text style={styles.projectInfoLabel}>Project:</Text>
              <Text style={styles.projectInfoValue}>{existingProject.name}</Text>
              
              <View style={styles.projectStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Pemasukan Saat Ini:</Text>
                  <Text style={[styles.statValue, { color: '#2ECC71' }]}>
                    Rp {formatNumber(existingProject.nominal || '0')}
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Pemasukan Baru:</Text>
                  <Text style={[styles.statValue, { color: '#5C75F0' }]}>
                    Rp {displayedNominal || '0'}
                  </Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Total Setelah:</Text>
                  <Text style={[styles.statValue, { color: '#27AE60', fontWeight: '800' }]}>
                    Rp {formatNumber(String(
                      parseInt(existingProject.nominal?.replace(/[^0-9]/g, '') || '0', 10) + 
                      parseInt(nominal || '0', 10)
                    ))}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Form: Nama Pemasukan */}
          <Text style={styles.label}>Nama Pemasukan</Text>
          <TextInput
              style={getInputStyle(isNameFocused)}
              placeholder="Contoh: Pembayaran Termin 1"
              value={revenueName}
              onChangeText={setRevenueName}
              onFocus={() => setIsNameFocused(true)}
              onBlur={() => setIsNameFocused(false)}
          />

          {/* Form: Nominal */}
          <Text style={styles.label}>Nominal</Text>
          <TextInput
              style={getInputStyle(isNominalFocused)}
              placeholder="Contoh: 1.000.000"
              value={displayedNominal}
              onChangeText={handleNominalChange}
              keyboardType="numeric"
              onFocus={() => setIsNominalFocused(true)}
              onBlur={() => setIsNominalFocused(false)}
          />

          {/* Form: Keterangan */}
          <Text style={styles.label}>Keterangan</Text>
          <TextInput
              style={getTextAreaStyle(isKeteranganFocused)}
              placeholder="Tambahkan keterangan (opsional)"
              value={keterangan}
              onChangeText={setKeterangan}
              multiline={true}
              numberOfLines={4}
              textAlignVertical="top"
              onFocus={() => setIsKeteranganFocused(true)}
              onBlur={() => setIsKeteranganFocused(false)}
          />

          {/* Tombol Simpan */}
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>Simpan Pemasukan</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* FOOTER - Home Button seperti di Project Dashboard */}
      <View style={styles.bottomWrap}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.9}
          onPress={() => navigation.navigate("Home")}
        >
          <LinearGradient colors={["#5C3EFF", "#6C56F0"]} style={styles.homeInner}>
            <MaterialCommunityIcons name="home" size={20} color="#fff" />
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
    paddingBottom: 100, // Space for fixed button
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

  // PERBAIKAN: Styles untuk project info
  projectInfo: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#2ECC71',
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
    backgroundColor: '#E6E9FC',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#5C75F0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  saveButtonText: {
    color: '#5C3EFF',
    fontSize: 18,
    fontWeight: '700',
  },

  // Bottom Home Button seperti di Project Dashboard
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

export default InputRevenueScreen;