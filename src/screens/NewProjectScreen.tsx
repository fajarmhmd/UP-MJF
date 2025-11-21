import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

const { width, height } = Dimensions.get('window');

/**
 * Helper: remove non numeric characters, return string of digits
 */
const removeNonNumeric = (text: string) => {
  return (text ?? '').toString().replace(/[^0-9]/g, '');
};

/**
 * Helper: format number-string to "Rp. 1.234.567"
 * Accepts either raw digits or already-formatted string.
 */
const formatToRupiahDisplay = (raw: string) => {
  const digits = removeNonNumeric(raw);
  if (!digits) return '';
  const n = parseInt(digits, 10);
  if (isNaN(n)) return '';
  return 'Rp. ' + n.toLocaleString('id-ID');
};

// Project type (includes nilaiKontrak)
export type ProjectParams = {
  id: string;
  name: string;
  nominal: string; // stored as raw digits string, e.g. "1000000"
  nilaiKontrak: string; // raw digits string
  keterangan: string;
  status: 'Sedang Berjalan' | 'Selesai';
};

type RootStackParamList = {
  InputProject: undefined;
  Home: undefined;
  SuccessInput: ProjectParams;
};

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const NewProjectScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();

  // we keep display states with formatted values (for UI) but store raw when saving
  const [name, setName] = useState('');
  const [nominalDisplay, setNominalDisplay] = useState(''); // e.g. "Rp. 10.000"
  const [nilaiKontrakDisplay, setNilaiKontrakDisplay] = useState('');
  const [keterangan, setKeterangan] = useState('');

  // handlers: format on every change
  const handleNominalChange = (text: string) => {
    // Accept input, format it
    const formatted = formatToRupiahDisplay(text);
    setNominalDisplay(formatted);
  };

  const handleNilaiKontrakChange = (text: string) => {
    const formatted = formatToRupiahDisplay(text);
    setNilaiKontrakDisplay(formatted);
  };

  const handleGoBack = () => navigation.goBack();
  const handleGoHome = () => navigation.replace('Home' as any);

  const handleSave = () => {
    const rawNominal = removeNonNumeric(nominalDisplay);
    const rawNilaiKontrak = removeNonNumeric(nilaiKontrakDisplay);

    if (!name.trim()) {
      Alert.alert('Input Kurang', 'Nama Project harus diisi.');
      return;
    }
    if (!rawNominal) {
      Alert.alert('Input Kurang', 'Nominal (DP / Pembayaran) harus diisi.');
      return;
    }
    if (!rawNilaiKontrak) {
      Alert.alert('Input Kurang', 'Nilai Kontrak harus diisi.');
      return;
    }
    if (!keterangan.trim()) {
      Alert.alert('Input Kurang', 'Keterangan harus diisi.');
      return;
    }

    const newProject: ProjectParams = {
      id: 'p' + Date.now().toString(),
      name: name.trim(),
      nominal: rawNominal, // raw digits
      nilaiKontrak: rawNilaiKontrak, // raw digits
      keterangan: keterangan.trim(),
      status: 'Sedang Berjalan',
    };

    // Navigate to SuccessInput (existing flow) and pass full project
    navigation.navigate('SuccessInput' as any, newProject);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Project</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Nama */}
        <View style={styles.inputWrapper}>
          <Text style={styles.label}>Nama Project</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Contoh: Project Monaco"
            placeholderTextColor="#999"
            style={styles.input}
          />
        </View>

        {/* Nominal (DP / Pembayaran) */}
        <View style={styles.inputWrapper}>
          <Text style={styles.label}>Nominal (DP / Pembayaran)</Text>
          <TextInput
            value={nominalDisplay}
            onChangeText={handleNominalChange}
            placeholder="Rp. 0"
            placeholderTextColor="#999"
            keyboardType="numeric"
            style={styles.input}
          />
        </View>

        {/* Nilai Kontrak (BARU) */}
        <View style={styles.inputWrapper}>
          <Text style={styles.label}>Nilai Kontrak (Total)</Text>
          <TextInput
            value={nilaiKontrakDisplay}
            onChangeText={handleNilaiKontrakChange}
            placeholder="Rp. 0"
            placeholderTextColor="#999"
            keyboardType="numeric"
            style={styles.input}
          />
        </View>

        {/* Keterangan */}
        <View style={styles.inputWrapper}>
          <Text style={styles.label}>Keterangan</Text>
          <TextInput
            value={keterangan}
            onChangeText={setKeterangan}
            placeholder="Contoh: DP 50% / Pelunasan"
            placeholderTextColor="#999"
            multiline
            numberOfLines={3}
            style={[styles.input, styles.textArea]}
          />
        </View>

        {/* Tombol Simpan */}
        <TouchableOpacity onPress={handleSave} style={styles.saveButton} activeOpacity={0.85}>
          <LinearGradient colors={['#7C4DFF', '#5C75F0']} style={styles.saveButtonGradient}>
            <Text style={styles.saveButtonText}>Simpan</Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={{ height: height * 0.12 }} />
      </ScrollView>

      {/* Floating Home Button (kembalikan) */}
      <View style={styles.bottomNavContainer}>
        <TouchableOpacity style={styles.homeButton} onPress={handleGoHome}>
          <LinearGradient colors={['#469FEF', '#5C75F0', '#6C56F0']} style={styles.homeButtonGradient}>
            <Ionicons name="home" size={20} color="#fff" />
            <Text style={styles.homeButtonText}>Home</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default NewProjectScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 8 : 44,
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: { paddingRight: 10 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#333' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40 },
  inputWrapper: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8, color: '#444' },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E6E6E6',
    fontSize: 15,
    color: '#222',
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  saveButton: { marginTop: 8, borderRadius: 12, overflow: 'hidden' },
  saveButtonGradient: { paddingVertical: 14, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  bottomNavContainer: {
    position: 'absolute',
    bottom: 18,
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  homeButton: {
    width: width * 0.4,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
  },
  homeButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  homeButtonText: { color: '#fff', fontWeight: '700', marginLeft: 8 },
});
