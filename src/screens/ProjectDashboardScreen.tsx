// src/screens/ProjectDashboardScreen.tsx
import React, { useMemo, useRef, useEffect, useState, useCallback } from "react"; 
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Dimensions,
  Easing,
  Animated,
  ColorValue, 
  PanResponder
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";

import { MOCK_PROJECT_DB } from './HomeScreen';

const { width } = Dimensions.get("window");

const CARD_WIDTH = width * 0.9;
const CARD_HEIGHT = 220;
const LIST_HEIGHT = 240; 
const STACK_OFFSET_Y = 20;
const FarBottomY = CARD_HEIGHT * 1.5;

export type ProjectParams = {
  id: string; 
  name: string;
  nominal: string;
  nilaiKontrak?: string; 
  keterangan?: string;
  status?: "Sedang Berjalan" | "Selesai";
  pengeluaran?: string; // <-- pastikan ada
};

type UpdateParams = ProjectParams & {
    revenueUpdate?: {
        id: string;
        amount: number;
    };
    expenseUpdate?: {
        id: string;
        amount: number;
    };
};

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

interface DashboardCardProps {
  label: string;
  sub: string;
  amount: string;
  colors: readonly [ColorValue, ColorValue, ...ColorValue[]]; 
  isContract?: boolean;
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
  isContract = false,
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
                        <Text style={styles.cardSub}>Status Proyek</Text>
                        <Text style={styles.cardLabel} numberOfLines={1}>
                            {label}
                        </Text>
                    </View>
                    <Text style={styles.cardTagText}>
                        {isContract ? "KONTRAK" : "FINANCE"}
                    </Text>
                </View>
            </View>
        </LinearGradient>
    </Animated.View>
  );
}, (prevProps, nextProps) => prevProps.currentIndex === nextProps.currentIndex);

const ProjectDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  
  const initialProjectData = useMemo(() => {
    const p = (route.params ?? {}) as ProjectParams;
    return {
        ...p,
        nilaiKontrak: p.nilaiKontrak || '0',
        pengeluaran: p.pengeluaran || '0',
        keterangan: p.keterangan || '',
        status: p.status || 'Sedang Berjalan'
    };
  }, [route.params]);

  const [projectData, setProjectData] = useState<ProjectParams>(initialProjectData);
  const projectId = projectData.id;

  const [currentIndex, setCurrentIndex] = useState(0);
  const animatedIndex = useRef(new Animated.Value(0)).current; 
  const autoSlideRef = useRef<NodeJS.Timeout | null>(null); 

  useEffect(() => {
      const params = (route.params ?? {}) as UpdateParams;
      const revenueUpdate = params.revenueUpdate;
      const expenseUpdate = params.expenseUpdate;

      let updated = false;
      let newProjectData = { ...projectData };

      if (revenueUpdate && revenueUpdate.id === projectId) {
          const currentNominal = parseInt(projectData.nominal.replace(/[^0-9]/g, "") || "0", 10);
          const newTotalNominal = currentNominal + revenueUpdate.amount;
          newProjectData.nominal = String(newTotalNominal);
          const idx = MOCK_PROJECT_DB.findIndex(p => p.id === projectId);
          if (idx !== -1) {
              MOCK_PROJECT_DB[idx] = { ...MOCK_PROJECT_DB[idx], nominal: String(newTotalNominal) };
          }
          updated = true;
          navigation.setParams({ revenueUpdate: undefined });
      }

      if (expenseUpdate && expenseUpdate.id === projectId) {
          const currentExpenses = parseInt(projectData.pengeluaran?.replace(/[^0-9]/g, "") || "0", 10);
          const newTotalExpenses = currentExpenses + expenseUpdate.amount;
          newProjectData.pengeluaran = String(newTotalExpenses);
          const idx = MOCK_PROJECT_DB.findIndex(p => p.id === projectId);
          if (idx !== -1) {
              MOCK_PROJECT_DB[idx] = { ...MOCK_PROJECT_DB[idx], pengeluaran: String(newTotalExpenses) };
          }
          updated = true;
          navigation.setParams({ expenseUpdate: undefined });
      }

      if (updated) {
          setProjectData(newProjectData);
      }
  }, [route.params, projectId, navigation, projectData]);

  const pemasukan = useMemo(
      () => parseInt(String(projectData.nominal ?? "").replace(/[^0-9]/g, "") || "0", 10),
      [projectData.nominal]
  );

  const pengeluaran = useMemo(
      () => parseInt(String(projectData.pengeluaran ?? "0").replace(/[^0-9]/g, "") || "0", 10),
      [projectData.pengeluaran]
  );

  const totalSaldo = Math.max(0, pemasukan - pengeluaran); // sisa saldo

  const nilaiKontrakNum = useMemo(
      () => parseInt(String(projectData.nilaiKontrak ?? "").replace(/[^0-9]/g, "") || "0", 10),
      [projectData.nilaiKontrak]
  );

  const dashboardData = useMemo(() => ([
    {
      key: "nilaiKontrak",
      label: "Nilai Kontrak",
      sub: "Total Kesepakatan",
      amount: formatRupiah(nilaiKontrakNum), 
      colors: ["#9B59B6", "#8E44AD"] as readonly [ColorValue, ColorValue],
      iconName: "document-text",
      isContract: true,
    },
    {
      key: "pemasukan",
      label: "Pemasukan",
      sub: "Total Dana Masuk",
      amount: formatRupiah(pemasukan), 
      colors: ["#3A5FCD", "#1A3A8E"] as readonly [ColorValue, ColorValue], 
      iconName: "cash",
      isContract: false,
    },
    {
      key: "pengeluaran",
      label: "Pengeluaran", 
      sub: "Realisasi Biaya",
      amount: formatRupiah(pengeluaran), 
      colors: ["#E74C3C", "#C0392B"] as readonly [ColorValue, ColorValue],
      iconName: "cash-outline",
      isContract: false,
    },
    {
      key: "totalSaldo",
      label: "Sisa Saldo",
      sub: "Dana Tersedia",
      amount: formatRupiah(totalSaldo), 
      colors: ["#2ECC71", "#27AE60"] as readonly [ColorValue, ColorValue],
      iconName: "wallet",
      isContract: false,
    },
  ]), [pemasukan, pengeluaran, totalSaldo, nilaiKontrakNum]);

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

  const handleNext = useCallback(() => {
    setCurrentIndex(prevIndex => Math.min(prevIndex + 1, dataLength - 1));
  }, [dataLength]);

  const handlePrev = useCallback(() => {
    setCurrentIndex(prevIndex => Math.max(prevIndex - 1, 0));
  }, [dataLength]);

  const handleGoToInputRevenue = useCallback(() => {
      if (projectId) {
          navigation.navigate("InputRevenue", { 
              projectId,
              project: projectData,
          });
      } else {
          navigation.navigate("Home"); 
      }
  }, [navigation, projectId, projectData]);

  const handleGoToInputExpense = useCallback(() => {
      if (projectId) {
          navigation.navigate("InputExpense", { 
              projectId,
              project: projectData,
          });
      } else {
          navigation.navigate("Home"); 
      }
  }, [navigation, projectId, projectData]);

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
      
      <View style={styles.header}>
        <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.headerBack}
        >
          <Ionicons name="chevron-back" size={24} color="#222" />
        </TouchableOpacity>

        <View style={styles.headerTextWrap}>
          <Text style={styles.headerSmall}>Project Dashboard</Text>
          <Text numberOfLines={2} style={styles.headerTitle}>
            {projectData.name ?? "—"}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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

        <View style={styles.menuGrid}>
            <TouchableOpacity 
                style={styles.menuItem} 
                activeOpacity={0.8}
                onPress={handleGoToInputRevenue}
            >
                <View style={styles.menuIconWrap}>
                  <Ionicons name="wallet-outline" size={28} color="#3A5FCD" />
                </View>
                <Text style={styles.menuText}>Pemasukan</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                style={styles.menuItem} 
                activeOpacity={0.8}
                onPress={handleGoToInputExpense}
            >
                <View style={styles.menuIconWrap}>
                  <Ionicons name="document-text-outline" size={28} color="#E74C3C" />
                </View>
                <Text style={styles.menuText}>Pengeluaran</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} activeOpacity={0.8}>
                <View style={styles.menuIconWrap}>
                  <Ionicons name="pie-chart-outline" size={28} color="#2ECC71" />
                </View>
                <Text style={styles.menuText}>Laporan</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} activeOpacity={0.8}>
                <View style={styles.menuIconWrap}>
                  <Ionicons name="folder-open" size={28} color="#9B59B6" />
                </View>
                <Text style={styles.menuText}>Detail Proyek</Text>
            </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Histori Transaksi Terakhir</Text>

        <View style={styles.histEmpty}>
          <Ionicons name="document-text-outline" size={20} color="#9AA4B2" />
          <Text style={{ color: "#9AA4B2", marginLeft: 8, fontWeight: '500' }}>Belum ada catatan transaksi keuangan.</Text>
        </View>
      </ScrollView>

      <View style={styles.bottomWrap}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.9}
          onPress={() => navigation.replace("Home", { updatedProject: projectData })}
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

export default ProjectDashboardScreen;

/* styles (copy dari kode awal, sama seperti sebelumnya) */
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F7F9FB" },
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
    marginLeft: 10,
    flexShrink: 1, 
  },
  headerSmall: { color: "#666", fontSize: 13, fontWeight: '500' },
  headerTitle: { fontSize: 24, fontWeight: "900", color: "#0A0A0A" },

  content: { paddingBottom: 140 },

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
    marginBottom: 30,
  },
  dot: {
    height: 8,
    width: 8,
    borderRadius: 4,
    marginHorizontal: 3,
  },

  menuGrid: {
    marginTop: 6,
    paddingHorizontal: 18,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  menuItem: {
    width: (width - 18 * 2 - 12 * 3) / 4,
    height: 100, 
    backgroundColor: "#F7F9FB",
    borderRadius: 18, 
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#A6B1C5",
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#E7ECF3',
  },
  menuIconWrap: {
    width: 55, 
    height: 55,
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

  sectionTitle: {
    marginTop: 30, 
    marginBottom: 12,
    paddingHorizontal: 18,
    fontWeight: "800",
    fontSize: 18,
    color: "#111",
  },
  histEmpty: {
    paddingHorizontal: 18,
    paddingVertical: 22,
    backgroundColor: "#fff",
    marginHorizontal: 18,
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
