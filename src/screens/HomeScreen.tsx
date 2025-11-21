import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ScrollView, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

const { width, height } = Dimensions.get('window');

const formatRupiah = (amount: string | number) => {
  const s = typeof amount === 'number' ? String(amount) : (amount ?? '');
  const cleaned = s.toString().replace(/[^0-9]/g, '');
  if (!cleaned) return 'Rp. 0';
  const n = parseInt(cleaned, 10);
  return 'Rp. ' + n.toLocaleString('id-ID');
};

type ProjectParams = {
  id: string;
  name: string;
  nominal: string;
  nilaiKontrak?: string;
  keterangan: string;
  status: 'Sedang Berjalan' | 'Selesai';
  pengeluaran?: string;
  transactions?: Array<{
    id: string;
    type: 'pemasukan' | 'pengeluaran';
    name: string;
    keterangan?: string;
    nominal: string;
    date: string;
  }>;
};

type RootStackParamList = {
  Welcome: undefined;
  Home: {
    newProject?: ProjectParams;
    deletedId?: string;
    completedProject?: ProjectParams;
    updatedProject?: ProjectParams;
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
  InputPemasukan: undefined;
  InputRevenue: { projectId: string; project: ProjectParams };
  InputExpense: { projectId: string; project: ProjectParams };
  SuccessInputTransaction: {
    type: 'pemasukan' | 'pengeluaran';
    amount: string;
    name: string;
    keterangan?: string;
    projectName: string;
    projectId: string;
    project?: ProjectParams;
  };
  TransactionDetail: {
    type: 'pemasukan' | 'pengeluaran';
    transactions: Array<{
      id: string;
      name: string;
      keterangan?: string;
      nominal: string;
      date: string;
    }>;
    projectName: string;
  };
};

type HomeScreenRouteProp = RouteProp<RootStackParamList, 'Home'>;
type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

// Mock DB (session-level)
export let MOCK_PROJECT_DB: ProjectParams[] = [];

/* ---------------- Components ---------------- */
const SaldoKasCard: React.FC<{ saldo: number }> = React.memo(({ saldo }) => {
  return (
    <View style={saldoStyles.cardContainer}>
      <LinearGradient
        colors={['#37474F', '#263238']}
        style={saldoStyles.backgroundGradient}
        start={{ x: 0.1, y: 0.1 }}
        end={{ x: 1, y: 0 }}
      >
        <View style={saldoStyles.cardContent}>
          <Text style={saldoStyles.cardTitle}>Master Saldo</Text>
          <Text style={saldoStyles.cardSubtitle}>MJF-Finance</Text>
          <Text style={saldoStyles.cardAmount}>{formatRupiah(saldo)}</Text>
        </View>
        <View style={saldoStyles.abstractShape1}></View>
        <View style={saldoStyles.abstractShape2}></View>
      </LinearGradient>
      <View style={saldoStyles.cardBottomDecoration}></View>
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

const QuickActionButton: React.FC<{ iconName: any; label: string; color: string; onPress: (s: keyof RootStackParamList) => void; screenName: keyof RootStackParamList; }> = React.memo(({ iconName, label, color, onPress, screenName }) => {
  return (
    <TouchableOpacity style={actionStyles.buttonWrapper} onPress={() => onPress(screenName)}>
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

  const [projects, setProjects] = useState<ProjectParams[]>(MOCK_PROJECT_DB);

  // PERUBAHAN: Hitung saldo sebagai sum(nominal - pengeluaran)
  const saldoTotal = useMemo(() => {
    return projects.reduce((acc, p) => {
      const nominal = parseInt(String(p.nominal ?? '').replace(/[^0-9]/g, '') || '0', 10);
      const pengeluaran = parseInt(String(p.pengeluaran ?? '0').replace(/[^0-9]/g, '') || '0', 10);
      const diff = (isNaN(nominal) ? 0 : nominal) - (isNaN(pengeluaran) ? 0 : pengeluaran);
      return acc + diff;
    }, 0);
  }, [projects]);

  useFocusEffect(
    useCallback(() => {
      const newProject = route.params?.newProject;
      const deletedId = route.params?.deletedId;
      const completedProject = route.params?.completedProject;
      const updatedProject = route.params?.updatedProject;

      const shouldClearNewProject = !!newProject;
      const shouldClearDeletedId = !!deletedId;
      const shouldClearCompletedProject = !!completedProject;
      const shouldClearUpdatedProject = !!updatedProject;

      let updatedDB = [...MOCK_PROJECT_DB];
      let changed = false;

      const projectsToProcess = [newProject, completedProject, updatedProject].filter(Boolean) as ProjectParams[];

      projectsToProcess.forEach(p => {
        const idx = updatedDB.findIndex(dbP => dbP.id === p.id);
        if (idx !== -1) {
          updatedDB[idx] = p;
          changed = true;
        } else if (p === newProject) {
          updatedDB = [p, ...updatedDB];
          changed = true;
        }
      });

      if (deletedId) {
        updatedDB = updatedDB.filter(p => p.id !== deletedId);
        changed = true;
      }

      if (changed) {
        MOCK_PROJECT_DB = updatedDB;
        setProjects(MOCK_PROJECT_DB);
      } else {
        // Jika DB session-level berubah (misal akibat InputExpense langsung meng-update MOCK_PROJECT_DB),
        // pastikan state lokal sinkron saat layar fokus.
        if (projects !== MOCK_PROJECT_DB) {
          setProjects(MOCK_PROJECT_DB);
        }
      }

      return () => {
        if (shouldClearNewProject || shouldClearDeletedId || shouldClearCompletedProject || shouldClearUpdatedProject) {
          const paramsToClear: Partial<RootStackParamList['Home']> = {};
          if (shouldClearNewProject) paramsToClear.newProject = undefined;
          if (shouldClearDeletedId) paramsToClear.deletedId = undefined;
          if (shouldClearCompletedProject) paramsToClear.completedProject = undefined;
          if (shouldClearUpdatedProject) paramsToClear.updatedProject = undefined;
          navigation.setParams(paramsToClear as any);
        }
      };
    }, [route.params, navigation, projects])
  );

  const handleMenuPress = (screenName: keyof RootStackParamList) => {
    navigation.navigate(screenName as any);
  };

  const handleProjectPress = (project: ProjectParams) => {
    navigation.navigate('ProjectDashboard' as any, project);
  };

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
            label="Input Project" 
            color="#469FEF" 
            onPress={handleMenuPress} 
            screenName="InputProject" 
          />
          <QuickActionButton 
            iconName="wallet-outline" 
            label="Saldo Kas" 
            color="#2ECC71" 
            onPress={handleMenuPress} 
            screenName="InputPemasukan" 
          />
        </View>

        <Text style={styles.historyTitle}>HISTORI PROJECT</Text>
      </View>

      <ScrollView 
        style={styles.historyVerticalScroll} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40, paddingHorizontal: PADDING_H }} 
      >
        {projects.length > 0 ? (
            projects.map(p => <ProjectHistoryCard key={p.id} project={p} onPress={handleProjectPress} />)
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
  cardContainer: { width: '100%', height: 180, borderRadius: 20, overflow: 'hidden', elevation: 8 },
  backgroundGradient: { flex: 1, padding: 20, position: 'relative', justifyContent: 'space-between' },
  cardContent: { zIndex: 10 },
  cardTitle: { fontSize: 20, color: '#ddd' },
  cardSubtitle: { fontSize: 12, color: '#aaa', fontWeight: 'bold', marginTop: 5 },
  cardAmount: { fontSize: 28, color: '#FFF', fontWeight: 'bold', marginTop: 35},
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