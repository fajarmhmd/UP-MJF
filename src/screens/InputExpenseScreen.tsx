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
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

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

const formatNumber = (num: string): string => {
  const cleaned = num.replace(/[^0-9]/g, '');
  if (!cleaned) return '';
  return parseInt(cleaned, 10).toLocaleString('id-ID');
};

const InputExpenseScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { projectId, project: existingProject } = route.params ?? { projectId: undefined, project: undefined }; 

  const [expenseName, setExpenseName] = useState('');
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
    if (!expenseName || !nominal) {
        Alert.alert("Data Belum Lengkap", "Mohon isi Nama Pengeluaran dan Nominal.");
        return;
    }
    
    const nominalValue = parseInt(nominal.replace(/[^0-9]/g, ''), 10);
    if (isNaN(nominalValue) || nominalValue <= 0) {
        Alert.alert("Nominal Invalid", "Nominal harus lebih dari nol.");
        return;
    }

    let updatedProject: ProjectType | null = existingProject ? ({ ...existingProject } as ProjectType) : null;

    if (projectId) {
      const db: any[] = MOCK_PROJECT_DB as any[];
      const idx = db.findIndex((p: any) => p.id === projectId);
      if (idx !== -1) {
        const currentExpenses = parseInt(String(db[idx].pengeluaran ?? '0').replace(/[^0-9]/g, '') || '0', 10);
        const newTotalExpenses = currentExpenses + nominalValue;

        db[idx] = {
          ...db[idx],
          pengeluaran: String(newTotalExpenses),
        } as any;

        updatedProject = db[idx] as ProjectType;
      } else if (existingProject) {
        const currentExpenses = parseInt(String(existingProject.pengeluaran ?? '0').replace(/[^0-9]/g, '') || '0', 10);
        const newTotalExpenses = currentExpenses + nominalValue;
        updatedProject = {
          ...existingProject,
          pengeluaran: String(newTotalExpenses),
        } as ProjectType;
      } else {
        Alert.alert("Project Tidak Ditemukan", "Tidak ada project yang dipilih.");
        return;
      }
    } else {
      if (existingProject) {
        const currentExpenses = parseInt(String(existingProject.pengeluaran ?? '0').replace(/[^0-9]/g, '') || '0', 10);
        const newTotalExpenses = currentExpenses + nominalValue;
        updatedProject = {
          ...existingProject,
          pengeluaran: String(newTotalExpenses),
        } as ProjectType;
      } else {
        Alert.alert("Project Tidak Ditemukan", "Tidak ada project yang dipilih.");
        return;
      }
    }

    // Navigate to Success Screen - PASTIKAN KETERANGAN DIKIRIM
    navigation.replace("SuccessInputTransaction", {
      type: 'pengeluaran',
      amount: nominal,
      name: expenseName,
      keterangan: keterangan, // INI YANG PENTING - KETERANGAN DIKIRIM
      projectName: updatedProject?.name || 'Unknown Project',
      projectId: projectId || updatedProject?.id || '',
      project: updatedProject,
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

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
            <Ionicons name="chevron-back" size={24} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Input Pengeluaran</Text>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>DETAIL INFORMATION</Text>

          <Text style={styles.label}>Nama Pengeluaran</Text>
          <TextInput
              style={getInputStyle(isNameFocused)}
              placeholder="Contoh: Belanja Material"
              value={expenseName}
              onChangeText={setExpenseName}
              onFocus={() => setIsNameFocused(true)}
              onBlur={() => setIsNameFocused(false)}
          />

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
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#E74C3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  saveButtonText: {
    color: '#E74C3C',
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

export default InputExpenseScreen;