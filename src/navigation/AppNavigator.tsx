// [file name]: AppNavigator.tsx
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

// Import Screens
import DetailInputProjectScreen from '../screens/DetailInputProjectScreen';
import FinishedProjectDetailScreen from '../screens/FinishedProjectDetailScreen';
import HomeScreen from '../screens/HomeScreen';
import InputExpenseScreen from '../screens/InputExpenseScreen';
import InputProjectScreen from '../screens/InputProjectScreen';
import InputRevenueScreen from '../screens/InputRevenueScreen';
// import InputSaldoKasScreen from '../screens/InputSaldoKasScreen';
import LaporanScreen from '../screens/LaporanScreen';
import MyProjectScreen from '../screens/MyProjectScreen';
import NewProjectScreen from '../screens/NewProjectScreen';
import ProjectDashboardScreen from "../screens/ProjectDashboardScreen";
import SuccessCompletionScreen from '../screens/SuccessCompletionScreen';
import SuccessDeletionScreen from '../screens/SuccessDeletionScreen';
import SuccessInputScreen from '../screens/SuccessInputScreen';
import SuccessInputTransactionScreen from '../screens/SuccessInputTransactionScreen';
import TransactionDetailScreen from '../screens/TransactionDetailScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import InputSaldoKasScreen from '../screens/InputSaldoKasScreen';
import SaldoKasDashboardScreen from '../screens/SaldoKasDashboardScreen';
// Import Utilities
import { getOnboardingStatus } from '../utils/storage';

// --- TRANSACTION TYPE ---
export type TransactionType = {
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

// --- DEFINISI TIPE PROYEK (SHARED TYPE) ---
export type ProjectParams = {
    id: string;
    name: string;
    nominal: string; 
    nilaiKontrak?: string;
    keterangan: string;
    status: 'Sedang Berjalan' | 'Selesai';
    pengeluaran?: string;
    transactions?: TransactionType[];
};

// --- DEFINISI TIPE NAVIGASI UTAMA ---
export type RootStackParamList = {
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
    
    ProjectDashboard: ProjectParams & {
        revenueUpdate?: { id: string; amount: number; }; 
        expenseUpdate?: { id: string; amount: number; };
    }; 
    
    InputRevenue: { projectId: string; project: ProjectParams }; 
    InputExpense: { projectId: string; project: ProjectParams };
    InputSaldoKas: undefined; // NEW
    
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
    };
    
    TransactionDetail: {
        type: 'pemasukan' | 'pengeluaran';
        transactions: TransactionType[];
        projectName: string;
    };
    
    LaporanScreen: undefined;
};

const Stack = createNativeStackNavigator();

const AppNavigator: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasOnboarded, setHasOnboarded] = useState(false);

  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        const status = await getOnboardingStatus();
        setHasOnboarded(status);
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        setHasOnboarded(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkOnboarding();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#5C75F0" />
      </View>
    );
  }

  return (
    <Stack.Navigator 
        screenOptions={{ 
            headerShown: false,
            animation: 'slide_from_right', 
        }}
        initialRouteName={hasOnboarded ? "Home" : "Welcome"}
    >
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="InputProject" component={InputProjectScreen} />
        <Stack.Screen name="NewProject" component={NewProjectScreen} />
        <Stack.Screen name="SuccessInput" component={SuccessInputScreen} />
        <Stack.Screen name="DetailInputProject" component={DetailInputProjectScreen} />
        <Stack.Screen name="SuccessCompletion" component={SuccessCompletionScreen} />
        <Stack.Screen name="FinishedProjectDetail" component={FinishedProjectDetailScreen} />
        <Stack.Screen name="SuccessDeletion" component={SuccessDeletionScreen} />
        <Stack.Screen name="MyProject" component={MyProjectScreen} />
        <Stack.Screen name="ProjectDashboard" component={ProjectDashboardScreen} />
        <Stack.Screen name="InputExpense" component={InputExpenseScreen} />
        <Stack.Screen name="InputRevenue" component={InputRevenueScreen} />
        {/* <Stack.Screen name="InputSaldoKas" component={InputSaldoKasScreen} /> */}
        <Stack.Screen name="SuccessInputTransaction" component={SuccessInputTransactionScreen} />
        <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />
        <Stack.Screen name="LaporanScreen" component={LaporanScreen} />
        <Stack.Screen name="SaldoKasDashboard" component={SaldoKasDashboardScreen} />
        <Stack.Screen name="InputSaldoKas" component={InputSaldoKasScreen} />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AppNavigator;