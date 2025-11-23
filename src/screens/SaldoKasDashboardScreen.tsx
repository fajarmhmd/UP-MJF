// [file name]: SaldoKasDashboardScreen.tsx
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  ColorValue,
  Dimensions,
  Easing,
  PanResponder,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

// PERBAIKAN: Import useFocusEffect
import { useFocusEffect } from '@react-navigation/native';

import { TransactionType } from '../navigation/AppNavigator';
import { 
  getMasterSaldo,
  updateMasterSaldo,
  decreaseMasterSaldo,
  getAllTransactions,
  getProjectTransactionsWithFallback,
  ensureTransactionSaved,
  debugAllData
} from './HomeScreen';

const { width, height } = Dimensions.get("window");

const CARD_WIDTH = width * 0.9;
const CARD_HEIGHT = 220;
const LIST_HEIGHT = 240;
const STACK_OFFSET_Y = 20;
const FarBottomY = CARD_HEIGHT * 1.5;

const formatRupiah = (v: string | number | undefined) => {
  const cleaned = String(v ?? "").replace(/[^0-9]/g, "");
  const n = parseInt(cleaned || "0", 10);
  return "Rp. " + n.toLocaleString("id-ID");
};

const getDistance = (current: number, item: number, dataLength: number): number => {
    return item - current;
};

const getTargetY = (itemIndex: number, current: number, dataLength: number): number => {
    const distance = getDistance(current, itemIndex, dataLength);
    if (distance === 0) return 0;
    if (distance === 1) return STACK_OFFSET_Y * 1;
    if (distance === 2) return STACK_OFFSET_Y * 2;
    return FarBottomY;
};

const getTargetScale = (itemIndex: number, current: number, dataLength: number): number => {
    const distance = getDistance(current, itemIndex, dataLength);
    if (distance === 0) return 1;
    if (distance === 1) return 0.96;
    if (distance === 2) return 0.92;
    return 0.8;
};

const getTargetOpacity = (itemIndex: number, current: number, dataLength: number): number => {
    const distance = getDistance(current, itemIndex, dataLength);
    if (distance === 0) return 1;
    if (distance === 1) return 0.8;
    if (distance === 2) return 0.5;
    return 0;
};

// Transaction History Item Component
const TransactionHistoryItem: React.FC<{ transaction: TransactionType }> = ({ transaction }) => {
  const isPemasukan = transaction.type === 'pemasukan';
  const iconName = isPemasukan ? 'arrow-down-circle' : 'arrow-up-circle';
  const iconColor = isPemasukan ? '#2ECC71' : '#E74C3C';
  const bgColor = isPemasukan ? '#E8F5E9' : '#FFEBEE';

  return (
    <View style={styles.transactionItem}>
      <View style={[styles.transactionIcon, { backgroundColor: bgColor }]}>
        <Ionicons name={iconName} size={20} color={iconColor} />
      </View>
      
      <View style={styles.transactionInfo}>
        <Text style={styles.transactionName}>{transaction.name}</Text>
        <Text style={styles.transactionDate}>{transaction.date}</Text>
        {transaction.keterangan && (
          <Text style={styles.transactionDescription} numberOfLines={1}>
            {transaction.keterangan}
          </Text>
        )}
      </View>
      
      <View style={styles.transactionAmount}>
        <Text style={[styles.amountText, { color: iconColor }]}>
          {isPemasukan ? '+' : '-'} {formatRupiah(transaction.nominal)}
        </Text>
        <View style={[styles.typeBadge, { backgroundColor: bgColor }]}>
          <Text style={[styles.typeText, { color: iconColor }]}>
            {isPemasukan ? 'MASUK' : 'KELUAR'}
          </Text>
        </View>
      </View>
    </View>
  );
};

interface DashboardCardProps {
  label: string;
  sub: string;
  amount: string;
  colors: readonly [ColorValue, ColorValue];
  index: number;
  currentIndex: number;
  dataLength: number;
  animatedIndex: Animated.Value;
  inputRange: number[];
  outputRangeY: number[];
  outputRangeScale: number[];
  outputRangeOpacity: number[];
}

const DashboardCard: React.FC<DashboardCardProps> = React.memo(({
  label,
  sub,
  amount,
  colors,
  index,
  currentIndex,
  dataLength,
  animatedIndex,
  inputRange,
  outputRangeY,
  outputRangeScale,
  outputRangeOpacity,
}) => {
  const distance = getDistance(currentIndex, index, dataLength);
  let zIndex = dataLength - distance;
  if (distance > 2 || distance < 0) {
      zIndex = -1;
  }
  const isActive = index === currentIndex;

  const cardStyle = {
    zIndex: isActive ? dataLength + 1 : zIndex,
    transform: [{
        translateY: animatedIndex.interpolate({
            inputRange: inputRange,
            outputRange: outputRangeY,
        }),
    }, {
        scale: animatedIndex.interpolate({
            inputRange: inputRange,
            outputRange: outputRangeScale,
        }),
    }],
    opacity: animatedIndex.interpolate({
        inputRange: inputRange,
        outputRange: outputRangeOpacity,
    }),
  };

  return (
    <Animated.View style={[styles.cardWrapItem, cardStyle]}>
        <LinearGradient
            colors={colors}
            style={styles.cardInner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
        >
            <View style={styles.cardShine} />

            <View style={styles.cardHeader}>
                <View style={styles.mastercardChip}>
                  <Ionicons name="card" size={24} color="#555" />
                </View>

                <View style={styles.mastercardLogoWrap}>
                    <View style={[styles.mastercardCircle, styles.mastercardCircle1, {backgroundColor: colors[0], opacity: 0.7}]} />
                    <View style={[styles.mastercardCircle, styles.mastercardCircle2, {backgroundColor: colors[1], opacity: 0.9}]} />
                </View>
            </View>

            <View style={styles.cardBottomSection}>
                <Text style={styles.cardAmount}>
                {amount}
                </Text>

                <View style={styles.cardBottomRow}>
                    <View>
                        <Text style={styles.cardSub}>Status :</Text>
                        <Text style={styles.cardLabel} numberOfLines={1}>
                            {label}
                        </Text>
                    </View>
                    <Text style={styles.cardTagText}>
                        SALDO KAS
                    </Text>
                </View>
            </View>
        </LinearGradient>
    </Animated.View>
  );
}, (prevProps, nextProps) => prevProps.currentIndex === nextProps.currentIndex);

const SaldoKasDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  
  const [masterSaldo, setMasterSaldo] = useState(getMasterSaldo());
  const [transactions, setTransactions] = useState<TransactionType[]>([]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const animatedIndex = useRef(new Animated.Value(0)).current;
  const autoSlideRef = useRef<NodeJS.Timeout | null>(null);

  // PERBAIKAN: Filter transactions untuk master saldo dengan approach yang lebih robust
  const loadMasterSaldoTransactions = useCallback(() => {
    console.log('🔄 loadMasterSaldoTransactions called');
    
    // Gunakan fungsi helper yang baru
    const masterTransactions = getProjectTransactionsWithFallback('master-saldo');
    
    console.log('💰 SaldoKasDashboard - Master transactions:', masterTransactions.length);
    console.log('💰 Pemasukan:', masterTransactions.filter(t => t.type === 'pemasukan').length);
    console.log('💰 Pengeluaran:', masterTransactions.filter(t => t.type === 'pengeluaran').length);
    
    // Debug detail transaksi
    masterTransactions.forEach((t, index) => {
      console.log(`   📝 Master Transaction ${index}: ${t.type} - ${t.name} - ${t.nominal} - ${t.date}`);
    });
    
    setTransactions(masterTransactions);
    setMasterSaldo(getMasterSaldo());
    
    // Debug semua data
    debugAllData();
  }, []);

  // PERBAIKAN: Hitung total pemasukan dan pengeluaran dari transaksi master saldo
  const calculateTotals = useCallback(() => {
    const masterTransactions = getProjectTransactionsWithFallback('master-saldo');

    const totalPemasukan = masterTransactions
      .filter(t => t.type === 'pemasukan')
      .reduce((sum, t) => {
        const nominalValue = parseInt(t.nominal.replace(/[^0-9]/g, '') || '0', 10);
        return sum + nominalValue;
      }, 0);

    const totalPengeluaran = masterTransactions
      .filter(t => t.type === 'pengeluaran')
      .reduce((sum, t) => {
        const nominalValue = parseInt(t.nominal.replace(/[^0-9]/g, '') || '0', 10);
        return sum + nominalValue;
      }, 0);

    return { totalPemasukan, totalPengeluaran };
  }, []);

  const { totalPemasukan, totalPengeluaran } = calculateTotals();

  const dashboardData = useMemo(() => ([
    {
      key: "pemasukan",
      label: "Pemasukan",
      sub: "Total Dana Masuk",
      amount: formatRupiah(totalPemasukan),
      colors: ["#0dfd0d", "rgba(132, 140, 255, 1)"] as [ColorValue, ColorValue],
      iconName: "cash",
    },
    {
      key: "pengeluaran",
      label: "Pengeluaran", 
      sub: "Realisasi Biaya",
      amount: formatRupiah(totalPengeluaran),
      colors: ["#E74C3C", "#83a8ff"] as [ColorValue, ColorValue],
      iconName: "cash-outline",
    },
    {
      key: "totalSaldo",
      label: "Saldo Master",
      sub: "Dana Tersedia",
      amount: masterSaldo < 0 
        ? `-${formatRupiah(Math.abs(masterSaldo))}` 
        : formatRupiah(masterSaldo),
      colors: masterSaldo < 0 ? ["#FF5252", "#D32F2F"] as [ColorValue, ColorValue] : ["#4ae3e3", "#114860"] as [ColorValue, ColorValue],
      iconName: "wallet",
    },
  ]), [totalPemasukan, totalPengeluaran, masterSaldo]);

  const dataLength = dashboardData.length;
  const inputRange = useMemo(() => Array.from({ length: dataLength }, (_, i) => i), [dataLength]);

  const allCardRanges = useMemo(() => {
    return dashboardData.map((_, itemIndex: number) => {
        const rangeY: number[] = [];
        const rangeScale: number[] = [];
        const rangeOpacity: number[] = [];
        
        for (let current = 0; current < dataLength; current++) {
            rangeY.push(getTargetY(itemIndex, current, dataLength));
            rangeScale.push(getTargetScale(itemIndex, current, dataLength));
            rangeOpacity.push(getTargetOpacity(itemIndex, current, dataLength));
        }
        return { rangeY, rangeScale, rangeOpacity };
    });
  }, [dataLength]);

  // PERBAIKAN: useEffect untuk load transactions
  useEffect(() => {
    console.log('🎯 SaldoKasDashboard useEffect - Initial load');
    loadMasterSaldoTransactions();
  }, []);

  // PERBAIKAN LENGKAP: useFocusEffect untuk reload data yang lebih robust
  useFocusEffect(
    useCallback(() => {
      console.log('🎯 SaldoKasDashboard useFocusEffect - Reloading data');
      
      // Reload data utama
      loadMasterSaldoTransactions();

      // Handle new transaction from params dengan approach yang lebih robust
      const newTransaction = route.params?.newTransaction;
      if (newTransaction && (newTransaction.projectId === 'master-saldo' || newTransaction.projectName === "Master Saldo Kas")) {
        console.log('🔄 SaldoKasDashboard - New transaction received:', newTransaction);
        
        // Pastikan transaction tersimpan dengan benar
        const saved = ensureTransactionSaved('master-saldo', newTransaction);
        if (saved) {
          console.log('✅ New master transaction saved successfully');
          
          // Reload data setelah save
          loadMasterSaldoTransactions();
        }
        
        // Clear the param
        navigation.setParams({ newTransaction: undefined });
      }
      
      return () => {
        console.log('🧹 SaldoKasDashboard cleanup');
      };
    }, [route.params, navigation, loadMasterSaldoTransactions])
  );

  // PERBAIKAN: Tambah refresh button yang lebih informatif
  const handleRefreshWithDebug = useCallback(() => {
    console.log('🔄 Manual refresh with debug');
    loadMasterSaldoTransactions();
  }, [loadMasterSaldoTransactions]);

  const handleNext = useCallback(() => {
    setCurrentIndex(prevIndex => Math.min(prevIndex + 1, dataLength - 1));
  }, [dataLength]);

  const handlePrev = useCallback(() => {
    setCurrentIndex(prevIndex => Math.max(prevIndex - 1, 0));
  }, [dataLength]);

  const handleGoToInputRevenue = useCallback(() => {
    navigation.navigate("InputSaldoKas" as any, { 
      type: 'pemasukan',
      isMasterSaldo: true
    });
  }, [navigation]);

  const handleGoToInputExpense = useCallback(() => {
    navigation.navigate("InputSaldoKas" as any, { 
      type: 'pengeluaran',
      isMasterSaldo: true
    });
  }, [navigation]);

  const handleGoToLaporan = useCallback(() => {
    navigation.navigate("LaporanScreen");
  }, [navigation]);

  useEffect(() => {
    Animated.timing(animatedIndex, {
      toValue: currentIndex,
      duration: 600,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [currentIndex]);

  useEffect(() => {
    const startAutoSlide = () => {
        if (autoSlideRef.current) {
            clearInterval(autoSlideRef.current);
            autoSlideRef.current = null;
        }
        
        if (currentIndex < dataLength - 1) {
            autoSlideRef.current = setInterval(() => {
                setCurrentIndex(prevIndex => Math.min(prevIndex + 1, dataLength - 1));
            }, 3000);
        }
    };
    
    startAutoSlide();
    
    return () => {
        if (autoSlideRef.current) {
            clearInterval(autoSlideRef.current);
        }
    };
  }, [currentIndex, dataLength]);

  const SWIPE_THRESHOLD = 50;

  const panResponder = useMemo(() => PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
          return Math.abs(gestureState.dy) > Math.abs(gestureState.dx) && Math.abs(gestureState.dy) > 5;
      },
      onPanResponderGrant: () => {
          if (autoSlideRef.current) {
              clearInterval(autoSlideRef.current);
              autoSlideRef.current = null;
          }
      },
      onPanResponderRelease: (evt, gestureState) => {
          if (gestureState.dy < -SWIPE_THRESHOLD) {
              handleNext();
          } else if (gestureState.dy > SWIPE_THRESHOLD) {
              handlePrev();
          }
      },
  }), [handleNext, handlePrev]);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* FIXED HEADER - Tidak ikut scroll */}
      <View style={styles.fixedHeader}>
        <View style={styles.header}>
          <TouchableOpacity 
              onPress={() => navigation.goBack()} 
              style={styles.headerBack}
          >
            <Ionicons name="chevron-back" size={24} color="#222" />
          </TouchableOpacity>

          <View style={styles.headerTextWrap}>
            <Text style={styles.headerSmall}>Saldo Kas Dashboard</Text>
            <Text numberOfLines={2} style={styles.headerTitle}>
              Master Saldo Kas
            </Text>
          </View>

          <View style={styles.menuButtonPlaceholder} />
        </View>

        {/* Cards Container - Fixed di atas */}
        <View 
            style={styles.cardsRowContainer} 
            {...panResponder.panHandlers} 
        >
            {dashboardData.map((item, index) => {
                const { key, ...rest } = item;
                return (
                    <DashboardCard
                        key={key}
                        {...rest}
                        index={index}
                        currentIndex={currentIndex}
                        dataLength={dataLength}
                        animatedIndex={animatedIndex}
                        inputRange={inputRange}
                        outputRangeY={allCardRanges[index].rangeY}
                        outputRangeScale={allCardRanges[index].rangeScale}
                        outputRangeOpacity={allCardRanges[index].rangeOpacity}
                    />
                );
            })}
        </View>

        <View style={styles.dotIndicatorContainer}>
          {dashboardData.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => setCurrentIndex(index)}
              style={[
                styles.dot,
                {
                  backgroundColor: index === currentIndex ? "#4B7BE5" : "#DDE3EB",
                  width: index === currentIndex ? 18 : 8,
                },
              ]}
            />
          ))}
        </View>

        {/* PERBAIKAN: Menu Grid dengan 3 menu termasuk Laporan */}
        <View style={styles.menuGrid}>
            <TouchableOpacity 
                style={styles.menuItem} 
                activeOpacity={0.8}
                onPress={handleGoToInputRevenue}
            >
                <View style={styles.menuIconWrap}>
                  <Ionicons name="wallet-outline" size={31} color="#3A5FCD" />
                </View>
                <Text style={styles.menuText}>Pemasukan</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.menuItem} 
                activeOpacity={0.8}
                onPress={handleGoToInputExpense}
            >
                <View style={styles.menuIconWrap}>
                  <Ionicons name="document-text-outline" size={31} color="#E74C3C" />
                </View>
                <Text style={styles.menuText}>Pengeluaran</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.menuItem} 
                activeOpacity={0.8}
                onPress={handleGoToLaporan}
            >
                <View style={styles.menuIconWrap}>
                  <Ionicons name="pie-chart-outline" size={31} color="#2ECC71" />
                </View>
                <Text style={styles.menuText}>Laporan</Text>
            </TouchableOpacity>
        </View>

        {/* PERBAIKAN: Section Header dengan Refresh Button */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Histori Transaksi Saldo Kas</Text>
          <TouchableOpacity onPress={handleRefreshWithDebug}>
            <View style={styles.refreshButton}>
              <Ionicons name="refresh" size={20} color="#5C75F0" />
              <Text style={styles.refreshText}>{transactions.length}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* SCROLLABLE CONTENT - Hanya histori yang bisa discroll */}
      <ScrollView
        style={styles.scrollableContent}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* PERBAIKAN: Histori Section dengan data real */}
        {transactions.length === 0 ? (
          <View style={styles.histEmpty}>
            <Ionicons name="document-text-outline" size={20} color="#9AA4B2" />
            <Text style={{ color: "#9AA4B2", marginLeft: 8, fontWeight: '500' }}>
              Belum ada catatan transaksi saldo kas.
            </Text>
          </View>
        ) : (
          <View style={styles.transactionsList}>
            {transactions.slice(0, 5).map((transaction) => (
              <TransactionHistoryItem
                key={transaction.id}
                transaction={transaction}
              />
            ))}
            
            {/* PERBAIKAN: Tampilkan info jika ada lebih banyak transaksi */}
            {transactions.length > 5 && (
              <View style={styles.moreTransactions}>
                <Text style={styles.moreTransactionsText}>
                  + {transactions.length - 5} transaksi lainnya
                </Text>
              </View>
            )}
          </View>
        )}
        
        {/* Spacer untuk bottom button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Fixed Bottom Button */}
      <View style={styles.bottomWrap}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.9}
          onPress={() => navigation.replace("Home")}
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

export default SaldoKasDashboardScreen;

const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: "#F7F9FB" 
  },
  
  fixedHeader: {
    backgroundColor: "#F7F9FB",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E7ECF3',
  },
  
  scrollableContent: {
    flex: 1,
  },
  
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 20,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 4,
  },
  headerBack: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
  },
  headerTextWrap: { 
    marginTop: 35,
    marginLeft: 10,
    flexShrink: 1, 
  },
  headerSmall: { color: "#666", fontSize: 13, fontWeight: '500' },
  headerTitle: { fontSize: 24, fontWeight: "900", color: "#0A0A0A" },
  menuButtonPlaceholder: {
    width: 40,
    height: 40,
    marginTop: 35,
  },

  cardsRowContainer: {
    height: LIST_HEIGHT,
    marginTop: 20,
    marginBottom: 10,
    marginHorizontal: 18,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
  },
  
  cardWrapItem: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    position: 'absolute',
    top: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },

  cardInner: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    padding: 24,
    justifyContent: "space-between",
    overflow: "hidden",
  },

  cardShine: {
    position: 'absolute',
    width: CARD_WIDTH * 1.5,
    height: CARD_WIDTH * 1.5,
    borderRadius: CARD_WIDTH * 0.75,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -CARD_WIDTH * 0.7,
    right: -CARD_WIDTH * 0.7,
    transform: [{ rotate: '45deg' }],
  },
  
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  mastercardChip: {
    width: 48,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#EAEAEA',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },

  mastercardLogoWrap: {
    width: 60,
    height: 40,
    position: 'relative',
  },
  mastercardCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  mastercardCircle1: {
    left: 0,
    zIndex: 1,
  },
  mastercardCircle2: {
    right: 0,
    zIndex: 2,
  },

  cardBottomSection: {
    marginTop: 'auto',
  },
  cardAmount: { 
    color: "#fff", 
    fontSize: 34, 
    fontWeight: "900", 
    marginBottom: 10,
    letterSpacing: 1.8,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 3,
  },

  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cardLabel: { color: "#fff", fontSize: 16, fontWeight: "700" },
  cardSub: { color: "rgba(255,255,255,0.8)", fontSize: 12, marginBottom: 2 },
  cardTagText: { 
      color: "#fff", 
      fontWeight: "800", 
      fontSize: 13, 
      textShadowColor: 'rgba(0,0,0,0.5)',
      textShadowOffset: {width: 1, height: 1},
      textShadowRadius: 2,
  },

  dotIndicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 10,
  },
  dot: {
    height: 8,
    width: 8,
    borderRadius: 4,
    marginHorizontal: 3,
  },

  menuGrid: {
    paddingHorizontal: 30,
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 20,
  },
  menuItem: {
    width: (width - 18 * 2 - 12 * 3) / 3,
    height: 100,
    backgroundColor: "#F7F9FB",
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#A6B1C5",
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  menuIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#fff',
  },
  menuText: { 
      fontSize: 11, 
      fontWeight: "700", 
      color: "#333", 
      textAlign: "center", 
      marginTop: 2 
    },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 18,
  },
  sectionTitle: {
    fontWeight: "800",
    fontSize: 18,
    color: "#111",
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F4FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5C75F0',
  },

  histEmpty: {
    paddingHorizontal: 18,
    paddingVertical: 22,
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E7ECF3",
    elevation: 3,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: "#00000010",
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    shadowOpacity: 0.05,
  },

  transactionsList: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7ECF3',
    overflow: 'hidden',
    shadowColor: "#00000010",
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    shadowOpacity: 0.05,
    elevation: 3,
  },

  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F7F9FB',
  },

  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  transactionInfo: {
    flex: 1,
  },

  transactionName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 2,
  },

  transactionDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },

  transactionDescription: {
    fontSize: 11,
    color: '#999',
  },

  transactionAmount: {
    alignItems: 'flex-end',
  },

  amountText: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },

  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },

  typeText: {
    fontSize: 10,
    fontWeight: '700',
  },

  moreTransactions: {
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#F7F9FB',
  },

  moreTransactionsText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },

  bottomWrap: {
    position: "absolute",
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  homeButton: {
    width: width * 0.55,
    height: 52,
    borderRadius: 26,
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
  homeLabel: { color: "#fff", fontWeight: "700", fontSize: 16 },
});