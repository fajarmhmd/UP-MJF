import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

const { width, height } = Dimensions.get('window');

// TYPE PROJECT (tambah nilaiKontrak)
type ProjectParams = {
  id: string;
  name: string;
  nominal: string; // raw digits e.g. "100000"
  nilaiKontrak?: string; // raw digits
  keterangan: string;
  status: 'Sedang Berjalan' | 'Selesai';
};

type RootStackParamList = {
  Home: { newProject?: ProjectParams; deletedId?: string; completedProject?: ProjectParams } | undefined;
  DetailInputProject: ProjectParams;
  SuccessCompletion: Omit<ProjectParams, 'status'>;
  SuccessDeletion: { id: string } | undefined;
  FinishedProjectDetail: ProjectParams;
};

type DetailInputProjectRouteProp = RouteProp<RootStackParamList, 'DetailInputProject'>;
type DetailInputProjectNavigationProp = NativeStackNavigationProp<RootStackParamList, 'DetailInputProject'>;

// helper format
const formatRupiah = (amount: string | undefined) => {
  if (!amount) return 'Rp. 0';
  const cleaned = amount.replace(/[^0-9]/g, '');
  if (!cleaned) return 'Rp. 0';
  const n = parseInt(cleaned, 10);
  return 'Rp. ' + n.toLocaleString('id-ID');
};

const DetailInputProjectScreen: React.FC = () => {
  const navigation = useNavigation<DetailInputProjectNavigationProp>();
  const route = useRoute<DetailInputProjectRouteProp>();

  const { id, name, nominal, keterangan, status, nilaiKontrak } = route.params;

  const todayDate = useMemo(() => {
    const d = new Date();
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }, []);

  const formattedNominal = formatRupiah(nominal);
  const formattedNilaiKontrak = formatRupiah(nilaiKontrak);

  const handleGoBack = () => navigation.goBack();

  // Jika klik Home dari detail, kirim project agar Home yakin menambahkan (sesuai alur Anda)
  const handleGoHome = () => {
    const projectToSend: ProjectParams = { id, name, nominal, keterangan, status, nilaiKontrak };
    navigation.replace('Home' as any, { newProject: projectToSend });
  };

  const handleSelesai = () => {
    if (status === 'Selesai') {
      Alert.alert('Info', 'Proyek ini sudah berstatus Selesai.');
      return;
    }

    Alert.alert('Konfirmasi', 'Apakah Anda yakin ingin menyelesaikan proyek ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Ya',
        onPress: () => {
          // Build completedProject
          const completedProject: ProjectParams = {
            id,
            name,
            nominal,
            keterangan,
            status: 'Selesai',
            nilaiKontrak,
          };

          // Kirim ke SuccessCompletion (existing flow) atau langsung replace Home + stay? 
          // Menjaga flow asli: navigasi ke SuccessCompletion yang akan mengirim ke Home
          navigation.navigate('SuccessCompletion' as any, { id, name, nominal, keterangan });
        },
      },
    ]);
  };

  const handleHapus = () => {
    Alert.alert('Konfirmasi', 'Apakah Anda yakin ingin menghapus proyek ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Ya',
        onPress: () => {
          navigation.replace('Home' as any, { deletedId: id });
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail Input Project</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.cardWrapper}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Rincian</Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Name</Text>
              <Text style={styles.detailValue}>{name}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Keterangan</Text>
              <Text style={styles.detailValue}>{keterangan}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Nominal</Text>
              <Text style={styles.detailValue}>{formattedNominal}</Text>
            </View>

            {/* NEW: tampilkan Nilai Kontrak (warna merah) */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Nilai Kontrak</Text>
              <Text style={[styles.detailValue, styles.nilaiKontrakValue]}>{formattedNilaiKontrak}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Tanggal</Text>
              <Text style={styles.detailValue}>{todayDate}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <Text style={[styles.detailValue, status === 'Selesai' ? styles.statusSelesai : styles.statusRunning]}>
                {status}
              </Text>
            </View>
          </View>

          {/* Separator */}
          <View style={styles.separatorContainer}>
            <View style={styles.cutoutCircleLeft} />
            <View style={styles.separator} />
            <View style={styles.cutoutCircleRight} />
          </View>

          {/* Bottom card: total & action buttons */}
          <View style={[styles.card, styles.cardBottom]}>
            <View style={styles.detailRow}>
              <Text style={styles.totalLabel}>TOTAL</Text>
              <Text style={styles.totalValue}>{formattedNominal}</Text>
            </View>

            <View style={styles.buttonContainerVertical}>
              {status !== 'Selesai' ? (
                <TouchableOpacity onPress={handleSelesai} style={styles.selesaiButton}>
                  <LinearGradient colors={['#7C4DFF', '#5C75F0']} style={styles.buttonGradient}>
                    <Text style={styles.buttonText}>Selesai</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ) : (
                <View style={[styles.selesaiButtonDisabled]}>
                  <Text style={styles.buttonTextDisabled}>Selesai</Text>
                </View>
              )}

              <TouchableOpacity onPress={handleHapus} style={styles.hapusButton}>
                <LinearGradient colors={['#FF6B6B', '#FF4757']} style={styles.buttonGradient}>
                  <Text style={styles.buttonText}>Hapus</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={{ height: height * 0.12 }} />
      </ScrollView>

      {/* Floating Home */}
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

export default DetailInputProjectScreen;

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

  scrollContent: { paddingHorizontal: 20, paddingTop: 18 },

  cardWrapper: { backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#eee' },
  card: { paddingHorizontal: 18, paddingTop: 18, backgroundColor: '#fff' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12 },

  separatorContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
  separator: { flex: 1, borderBottomWidth: 1, borderBottomColor: '#eee', borderStyle: 'dashed' },
  cutoutCircleLeft: { position: 'absolute', left: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: '#f5f5f5' },
  cutoutCircleRight: { position: 'absolute', right: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: '#f5f5f5' },

  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  detailLabel: { fontSize: 14, color: '#666' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#333' },

  nilaiKontrakValue: { color: '#D32F2F', fontWeight: '700' }, // merah untuk nilai kontrak
  statusSelesai: { color: '#388E3C', fontWeight: '700' }, // hijau
  statusRunning: { color: '#D32F2F', fontWeight: '700' }, // merah

  totalLabel: { fontSize: 16, fontWeight: '700', color: '#333' },
  totalValue: { fontSize: 20, fontWeight: '800', color: '#333' },

  cardBottom: { paddingVertical: 18 },

  buttonContainerVertical: { marginTop: 14 },
  selesaiButton: { marginBottom: 12, borderRadius: 10, overflow: 'hidden' },
  selesaiButtonDisabled: { marginBottom: 12, borderRadius: 10, overflow: 'hidden', backgroundColor: '#EEE', paddingVertical: 12, alignItems: 'center' },
  hapusButton: { borderRadius: 10, overflow: 'hidden' },

  buttonGradient: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  buttonTextDisabled: { color: '#888', fontSize: 15, fontWeight: '700' },

  bottomNavContainer: {
    position: 'absolute',
    bottom: 16,
    width: '100%',
    alignItems: 'center',
  },
  homeButton: {
    width: width * 0.38,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
  },
  homeButtonGradient: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  homeButtonText: { color: '#fff', fontWeight: '700', marginLeft: 8 },
});
