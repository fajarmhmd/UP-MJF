// InputSaldoKasScreen.tsx
import { Ionicons } from '@expo/vector-icons';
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

import {
  updateMasterSaldo,
  decreaseMasterSaldo,
  addTransactionToProject,
  getMasterSaldo
} from './HomeScreen';

const { width } = Dimensions.get('window');

type RouteParams = {
  type: 'pemasukan' | 'pengeluaran';
  isMasterSaldo?: boolean; // jika true berarti transaksi dibuat *di master* (bukan "diambil dari master")
};

const formatNumber = (num: string): string => {
  const cleaned = num.replace(/[^0-9]/g, '');
  if (!cleaned) return '';
  return parseInt(cleaned, 10).toLocaleString('id-ID');
};

const formatRupiah = (amount: number): string => {
  const isNegative = amount < 0;
  const absoluteAmount = Math.abs(amount);
  const formatted = 'Rp. ' + absoluteAmount.toLocaleString('id-ID');
  return isNegative ? `- ${formatted}` : formatted;
};

const InputSaldoKasScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const params = route.params as RouteParams;
  
  const type = params?.type || 'pemasukan';
  const isMasterSaldo = params?.isMasterSaldo ?? false;

  const [name, setName] = useState('');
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
    if (!name || !nominal) {
        Alert.alert("Data Belum Lengkap", `Mohon isi Nama ${type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'} dan Nominal.`);
        return;
    }
    
    const nominalValue = parseInt(nominal.replace(/[^0-9]/g, ''), 10);
    if (isNaN(nominalValue) || nominalValue <= 0) {
        Alert.alert("Nominal Invalid", "Nominal harus lebih dari nol.");
        return;
    }

    // buat objek transaksi
    const newTransaction = {
      id: 'trx_master_' + Date.now().toString(),
      type: type,
      name: name,
      keterangan: keterangan,
      nominal: String(nominalValue),
      date: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }),
      projectId: 'master-saldo',
      projectName: "Master Saldo Kas",
      timestamp: Date.now(),
    };

    // LOGIC PERUBAHAN MASTER SALDO
    // Behavior configurable:
    // - Jika isMasterSaldo === true => transaksi dibuat DI master: pemasukan menambah, pengeluaran mengurangi.
    // - Jika isMasterSaldo === false => transaksi "diambil dari master" (sesuai permintaan)
    //   => kita kurangi master sebesar nominal (master -= nominal) untuk keduanya sehingga contoh:
    //   master 1000 & input pemasukan 1500 => master = 1000 - 1500 = -500 (seperti contoh Anda).
    let updatedMasterSaldo = getMasterSaldo();

    if (isMasterSaldo) {
      if (type === 'pemasukan') {
        updatedMasterSaldo = updateMasterSaldo(nominalValue);
      } else {
        updatedMasterSaldo = decreaseMasterSaldo(nominalValue);
      }
    } else {
      // Treat as "ambil dari master" (kurangi master)
      updatedMasterSaldo = decreaseMasterSaldo(nominalValue);
    }

    // simpan transaksi ke "master-saldo" project (prevent duplicate in addTransactionToProject)
    const added = addTransactionToProject('master-saldo', newTransaction);

    if (!added) {
      // jika gagal (mis. duplicate) beri tahu user, tapi master sudah ter-update.
      Alert.alert("Peringatan", "Transaksi sudah ada (duplikat). Master saldo sudah diperbarui.");
    }

    // navigasi ke screen success (replace agar tidak double press)
    navigation.replace("SuccessInputTransaction", {
      type: type,
      amount: String(nominalValue),
      name,
      keterangan,
      projectName: "Master Saldo Kas",
      projectId: 'master-saldo',
      isMasterSaldo,
      nominalValue,
      newTransaction,
      masterSaldoUpdate: updatedMasterSaldo,
    });
  };

  const getInputStyle = (isFocused: boolean) => ({
    ...styles.input,
    borderColor: isFocused ? (type === 'pemasukan' ? '#5C75F0' : '#E74C3C') : '#E7ECF3',
    backgroundColor: isFocused ? '#fff' : '#F7F9FB',
    shadowOpacity: isFocused ? 0.1 : 0.05,
    borderWidth: isFocused ? 1.5 : 1,
  });

  const getTextAreaStyle = (isFocused: boolean) => ({
    ...styles.textArea,
    borderColor: isFocused ? (type === 'pemasukan' ? '#5C75F0' : '#E74C3C') : '#E7ECF3',
    backgroundColor: isFocused ? '#fff' : '#F7F9FB',
    shadowOpacity: isFocused ? 0.1 : 0.05,
    borderWidth: isFocused ? 1.5 : 1,
  });

  const getButtonStyle = () => ({
    ...styles.saveButton,
    backgroundColor: type === 'pemasukan' ? '#E6E9FC' : '#FFEBEE',
  });

  const getButtonTextStyle = () => ({
    ...styles.saveButtonText,
    color: type === 'pemasukan' ? '#5C3EFF' : '#E74C3C',
  });

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F9FB" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
            <Ionicons name="chevron-back" size={24} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Input {type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'} Saldo Kas
        </Text>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>DETAIL INFORMATION</Text>

          <Text style={styles.label}>
            Nama {type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
          </Text>
          <TextInput
              style={getInputStyle(isNameFocused)}
              placeholder={type === 'pemasukan' ? "Contoh: Setoran Tunai" : "Contoh: Biaya Operasional"}
              value={name}
              onChangeText={setName}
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

          {/* Info Master Saldo Saat Ini */}
          <View style={styles.currentBalance}>
            <Text style={styles.currentBalanceLabel}>Saldo Master Saat Ini:</Text>
            <Text style={[
              styles.currentBalanceAmount,
              { color: getMasterSaldo() < 0 ? '#E74C3C' : '#2ECC71' }
            ]}>
              {formatRupiah(getMasterSaldo())}
            </Text>
          </View>

          {/* Preview */}
          <View style={styles.transactionPreview}>
            <Text style={styles.previewLabel}>Preview Transaksi:</Text>
            <View style={styles.previewRow}>
              <Text style={styles.previewText}>Jenis:</Text>
              <Text style={[styles.previewValue, { color: type === 'pemasukan' ? '#2ECC71' : '#E74C3C' }]}>
                {type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}
              </Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewText}>Nominal:</Text>
              <Text style={styles.previewValue}>
                {formatRupiah(parseInt(nominal || '0'))}
              </Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewText}>Saldo Setelah:</Text>
              <Text style={[styles.previewValue, { 
                color: (getMasterSaldo() + (isMasterSaldo ? (type === 'pemasukan' ? parseInt(nominal || '0') : -parseInt(nominal || '0')) : -parseInt(nominal || '0'))) < 0 ? '#E74C3C' : '#2ECC71' 
              }]}>
                {formatRupiah(getMasterSaldo() + (isMasterSaldo ? (type === 'pemasukan' ? parseInt(nominal || '0') : -parseInt(nominal || '0')) : -parseInt(nominal || '0')))}
              </Text>
            </View>
          </View>

          <TouchableOpacity style={getButtonStyle()} onPress={handleSave}>
            <Text style={getButtonTextStyle()}>Simpan Transaksi</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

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
  scrollView: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 100 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 60, paddingHorizontal: 24, paddingBottom: 20 },
  headerBack: { width: 40, height: 40, justifyContent: "center", alignItems: "center", borderRadius: 12, marginRight: 10 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#0A0A0A' },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 20 },
  sectionTitle: { fontSize: 12, fontWeight: '600', color: '#9AA4B2', marginBottom: 20 },
  label: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 6, marginTop: 15 },
  input: { width: '100%', minHeight: 50, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: '#333', shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 4 },
  textArea: { width: '100%', minHeight: 100, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: '#333', shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 4, textAlignVertical: 'top' },
  currentBalance: { marginTop: 20, padding: 16, backgroundColor: '#FFF', borderRadius: 12, borderWidth: 1, borderColor: '#E7ECF3', alignItems: 'center' },
  currentBalanceLabel: { fontSize: 14, color: '#666', fontWeight: '500', marginBottom: 4 },
  currentBalanceAmount: { fontSize: 18, fontWeight: '800' },
  transactionPreview: { marginTop: 20, padding: 16, backgroundColor: '#F8FAFF', borderRadius: 12, borderWidth: 1, borderColor: '#E7ECF3' },
  previewLabel: { fontSize: 14, color: '#666', fontWeight: '600', marginBottom: 12 },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  previewText: { fontSize: 13, color: '#666' },
  previewValue: { fontSize: 13, fontWeight: '700' },
  saveButton: { marginTop: 30, width: '100%', height: 54, borderRadius: 14, justifyContent: 'center', alignItems: 'center', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 8 },
  saveButtonText: { fontSize: 18, fontWeight: '700' },
  bottomWrap: { position: "absolute", bottom: 25, left: 0, right: 0, alignItems: "center" },
  homeButton: { width: width * 0.55, height: 50, borderRadius: 25, overflow: "hidden", elevation: 12, shadowColor: "#5C3EFF", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 10 },
  homeInner: { flex: 1, justifyContent: "center", alignItems: "center", flexDirection: "row", gap: 10 },
  homeLabel: { color: "#fff", fontWeight: "700", fontSize: 16 },
});

export default InputSaldoKasScreen;
