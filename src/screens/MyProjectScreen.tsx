// src/screens/MyProjectScreen.tsx
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

// IMPORT PROJECT DB DARI HOME
import { MOCK_PROJECT_DB } from "./HomeScreen";

const { width, height } = Dimensions.get("window");

// --- TYPE PROJECT ---
type ProjectParams = {
  id: string;
  name: string;
  nominal: string;
  nilaiKontrak?: string;
  keterangan: string;
  status: "Sedang Berjalan" | "Selesai";
};

const MyProjectScreen: React.FC = () => {
  const navigation = useNavigation<any>();

  const handlePress = (project: ProjectParams) => {
    navigation.navigate("ProjectDashboard", project);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={26} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Project</Text>
      </View>

      {/* LIST */}
      <ScrollView contentContainerStyle={styles.listContainer}>
        {MOCK_PROJECT_DB.length === 0 ? (
          <Text style={styles.empty}>Belum ada project</Text>
        ) : (
          MOCK_PROJECT_DB.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.projectCard}
              activeOpacity={0.9}
              onPress={() => handlePress(p)}
            >
              {/* Icon kiri (Mastercard style) */}
              <View style={styles.iconWrapper}>
                <View style={styles.circleRed} />
                <View style={styles.circleOrange} />
              </View>

              {/* Nama + status */}
              <View style={styles.textWrapper}>
                <Text style={styles.projectName}>{p.name}</Text>
                <Text
                  style={[
                    styles.projectStatus,
                    p.status === "Selesai"
                      ? styles.statusDone
                      : styles.statusProgress,
                  ]}
                >
                  {p.status}
                </Text>
              </View>

              {/* Arrow */}
              <Ionicons
                name="chevron-forward"
                size={22}
                color="#777"
                style={{ marginRight: 5 }}
              />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* HOME BUTTON */}
      <View style={styles.bottomArea}>
        <TouchableOpacity
          style={styles.homeButton}
          activeOpacity={0.8}
          onPress={() => navigation.replace("Home")}
        >
          <View style={styles.homeContent}>
            <Ionicons name="home" size={18} color="#fff" />
            <Text style={styles.homeText}>Home</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default MyProjectScreen;

// --------------------------------------------------------
// STYLE SESUAI GAMBAR
// --------------------------------------------------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
  },

  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#222",
    marginLeft: 10,
  },

  listContainer: {
    paddingHorizontal: 20,
    paddingTop: 5,
    paddingBottom: 120,
  },

  empty: {
    textAlign: "center",
    color: "#aaa",
    marginTop: 40,
  },

  projectCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee",
    elevation: 3,
  },

  // ICON MASTERCARD STYLE
  iconWrapper: {
    width: 48,
    height: 48,
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },

  circleRed: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FF3D00",
    position: "absolute",
    left: 6,
  },

  circleOrange: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FF6D00",
    position: "absolute",
    right: 6,
  },

  textWrapper: {
    flex: 1,
  },

  projectName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
  },

  projectStatus: {
    fontSize: 13,
    marginTop: 3,
  },

  statusProgress: {
    color: "#1976D2",
    fontWeight: "700",
  },

  statusDone: {
    color: "#2E7D32",
    fontWeight: "700",
  },

  bottomArea: {
    position: "absolute",
    bottom: 20,
    width: "100%",
    alignItems: "center",
  },

  homeButton: {
    width: width * 0.40,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
  },

  homeContent: {
    flex: 1,
    backgroundColor: "#6C56F0",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },

  homeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#fff",
    marginLeft: 6,
  },
});
