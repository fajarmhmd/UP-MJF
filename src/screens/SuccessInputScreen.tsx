// src/screens/SuccessInputScreen.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient'; 
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

const { width, height } = Dimensions.get('window');

// --- DEFINISI TIPE NAVIGASI ---
type ProjectParams = {
    id: string;
    name: string;
    nominal: string;
    keterangan: string;
    status: 'Sedang Berjalan';
};

type RootStackParamList = {
  Home: { newProject: ProjectParams }; 
  SuccessInput: ProjectParams; 
  DetailInputProject: ProjectParams; // Tambahkan ini agar navigasi receipt berfungsi
  // ... (rute lain)
};

type SuccessInputScreenRouteProp = RouteProp<RootStackParamList, 'SuccessInput'>;
type SuccessInputScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'SuccessInput'>;


// --- Komponen Utama SuccessInputScreen ---
const SuccessInputScreen: React.FC = () => {
  const navigation = useNavigation<SuccessInputScreenNavigationProp>();
  const route = useRoute<SuccessInputScreenRouteProp>();
  
  // Ambil semua parameter proyek
  const projectParams = route.params;

  const handleViewReceipt = () => {
    // Navigasi ke DetailInputProjectScreen dengan data proyek
    navigation.navigate('DetailInputProject' as any, projectParams); 
  };

  const handleClose = () => {
    // KEMBALI KE HOME dan bawa data proyek baru
    navigation.replace('Home' as any, { 
        newProject: projectParams,
    }); 
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      
      <View style={styles.content}>
        {/* Icon Berhasil (Warna: Ungu/Biru) */}
        <LinearGradient
          colors={['#7C4DFF', '#5C75F0']} // Warna Ungu/Biru
          style={styles.iconBackground}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Ionicons name="checkmark" size={60} color="#fff" />
        </LinearGradient>
        
        {/* Dekorasi sparkle/dots (sesuai gambar) */}
        <View style={styles.sparkleDot1}></View>
        <View style={styles.sparkleDot2}></View>
        <View style={styles.sparkleDot3}></View>
        <View style={styles.sparkleLine1}></View>
        <View style={styles.sparkleLine2}></View>

        {/* Teks Konfirmasi */}
        <Text style={styles.successText}>Berhasil Terinput</Text>

        {/* Link View Receipt */}
        <TouchableOpacity onPress={handleViewReceipt} style={styles.viewReceiptButton}>
          <Text style={styles.viewReceiptText}>View receipt</Text> 
        </TouchableOpacity>

        {/* Tombol Close (Warna: Ungu/Biru) */}
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <LinearGradient
            colors={['#7C4DFF', '#5C75F0']} // Warna Ungu/Biru
            style={styles.closeButtonGradient}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// Stylesheet
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        justifyContent: 'center', 
        alignItems: 'center', 
      },
      content: {
        alignItems: 'center',
        padding: 20,
        width: '80%', 
      },
      iconBackground: {
        width: 120,
        height: 120,
        borderRadius: 60,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
        shadowColor: '#5C75F0',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 15,
        elevation: 10,
      },
      sparkleDot1: { position: 'absolute', top: 120, left: 100, width: 8, height: 8, borderRadius: 4, backgroundColor: '#80DEEA', opacity: 0.7 },
      sparkleDot2: { position: 'absolute', top: 60, right: 100, width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFCC80', opacity: 0.7 },
      sparkleDot3: { position: 'absolute', bottom: 150, left: 150, width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#A1887F', opacity: 0.7 },
      sparkleLine1: { position: 'absolute', top: 70, left: 80, width: 25, height: 2, backgroundColor: '#FF8A65', transform: [{ rotate: '45deg' }], opacity: 0.6 },
      sparkleLine2: { position: 'absolute', bottom: 100, right: 100, width: 20, height: 2, backgroundColor: '#4FC3F7', transform: [{ rotate: '-30deg' }], opacity: 0.6 },
    
    
      successText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 40, 
        textAlign: 'center', 
      },
      viewReceiptButton: {
        marginBottom: 20, 
      },
      viewReceiptText: {
        fontSize: 16,
        color: '#5C75F0', 
        fontWeight: '600',
        textDecorationLine: 'none', 
      },
      closeButton: {
        width: '100%',
        height: 50,
        borderRadius: 10,
        overflow: 'hidden',
        shadowColor: '#5C75F0', 
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 8,
      },
      closeButtonGradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
      },
      closeButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
      },
});

export default SuccessInputScreen;