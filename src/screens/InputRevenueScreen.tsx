import React, { useState } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    StatusBar, 
    TextInput, 
    TouchableOpacity, 
    Dimensions,
    Alert,
    ScrollView
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// IMPORT MOCK_PROJECT_DB dari HomeScreen (session-level DB)
import { MOCK_PROJECT_DB } from './HomeScreen';

const { width, height } = Dimensions.get('window');

type ProjectType = {
  id: string;
  name: string;
  nominal: string;
  nilaiKontrak?: string;
  keterangan: string;
  status: 'Sedang Berjalan' | 'Selesai';
  pengeluaran?: string;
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
    if (projectId) {
      const idx = MOCK_PROJECT_DB.findIndex((p: any) => p.id === projectId);
      if (idx !== -1) {
        const currentNominal = parseInt(String(MOCK_PROJECT_DB[idx].nominal ?? '').replace(/[^0-9]/g, '') || '0', 10);
        const newTotal = currentNominal + nominalValue;

        MOCK_PROJECT_DB[idx] = {
          ...MOCK_PROJECT_DB[idx],
          nominal: String(newTotal),
        };

        updatedProject = MOCK_PROJECT_DB[idx];
      } else {
        if (existingProject) {
          const curr = parseInt(String(existingProject.nominal ?? '').replace(/[^0-9]/g, '') || '0', 10);
          const newTotal = curr + nominalValue;
          updatedProject = { ...existingProject, nominal: String(newTotal) };
        } else {
          updatedProject = {
            id: projectId,
            name: existingProject?.name ?? 'Unknown Project',
            nominal: String(nominalValue),
            keterangan: existingProject?.keterangan ?? '',
            status: existingProject?.status ?? 'Sedang Berjalan'
          } as ProjectType;
        }
      }
    } else {
      if (existingProject) {
        const curr = parseInt(String(existingProject.nominal ?? '').replace(/[^0-9]/g, '') || '0', 10);
        const newTotal = curr + nominalValue;
        updatedProject = { ...existingProject, nominal: String(newTotal) };
      } else {
        Alert.alert("Project Tidak Ditemukan", "Tidak ada project yang dipilih.");
        return;
      }
    }

    // Navigate to Success Screen instead of ProjectDashboard
    navigation.replace("SuccessInputTransaction", {
      type: 'pemasukan',
      amount: nominal,
      name: revenueName,
      projectName: updatedProject?.name || 'Unknown Project',
      projectId: projectId || updatedProject?.id || '',
      project: updatedProject,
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
            <Text style={styles.saveButtonText}>Simpan</Text>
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