import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Dimensions } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../utils/firebaseConfig';
import { BarChart } from 'react-native-chart-kit';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';

export default function ResultsScreen() {
    const router = useRouter();
    const { test_id, class_id } = useLocalSearchParams();

    const [className, setClassName] = useState<string>('');
    const [testName, setTestName] = useState<string>('Sosyometri (Likert)');
    
    const [classStats, setClassStats] = useState({ avgA: 0, avgB: 0, avgC: 0, avgTotal: 0 });
    const [riskStudents, setRiskStudents] = useState<any[]>([]);
    const [allTestResults, setAllTestResults] = useState<any[]>([]);

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRealResults = async () => {
            if (!test_id || !class_id) {
                setLoading(false);
                return;
            }
            try {
                const classDoc = await getDoc(doc(db, 'classes', class_id as string));
                if (classDoc.exists()) setClassName(classDoc.data().grade_and_section);

                const qStudents = query(collection(db, 'students'), where('class_id', '==', class_id));
                const snapStudents = await getDocs(qStudents);
                const sMap: any = {};
                snapStudents.forEach(doc => {
                    sMap[doc.id] = doc.data().full_name || doc.data().name || 'İsimsiz';
                });

                const qTests = query(collection(db, 'student_filled_tests'), 
                                     where('class_id', '==', class_id),
                                     where('template_id', '==', test_id));
                const snapTests = await getDocs(qTests);
                
                let sumA = 0, sumB = 0, sumC = 0, sumTotal = 0;
                let count = 0;
                
                const results: any[] = [];
                const highRisk: any[] = [];

                snapTests.forEach(doc => {
                    const data = doc.data();
                    setTestName(data.test_name || 'Likert Analizi');
                    
                    const a = data.score_a || 0;
                    const b = data.score_b || 0;
                    const c = data.score_c || 0;
                    const tot = data.total_score || (a+b+c);
                    const perc = data.percentage || 0;
                    
                    sumA += a; sumB += b; sumC += c; sumTotal += tot;
                    count++;

                    let riskLevel = 'Düşük Riskli';
                    if (perc < 40) riskLevel = 'Yüksek Riskli';
                    else if (perc <= 70) riskLevel = 'Orta Düzey';

                    const studentData = {
                        student_name: sMap[data.student_id] || 'Bilinmeyen',
                        score_a: a,
                        score_b: b,
                        score_c: c,
                        total_score: tot,
                        percentage: perc,
                        risk: riskLevel
                    };

                    results.push(studentData);

                    if (perc < 40) {
                        highRisk.push(studentData);
                    }
                });

                if (count > 0) {
                    setClassStats({
                        avgA: Math.round(sumA / count),
                        avgB: Math.round(sumB / count),
                        avgC: Math.round(sumC / count),
                        avgTotal: Math.round(sumTotal / count)
                    });
                }

                setAllTestResults(results);
                setRiskStudents(highRisk.sort((a, b) => a.percentage - b.percentage));

            } catch (error) {
                console.error("Test sonuçları yüklenirken hata:", error);
                Alert.alert("Hata", "Test sonuçları yüklenemedi.");
            } finally {
                setLoading(false);
            }
        };
        fetchRealResults();
    }, [test_id, class_id]);

    const generateExcel = async () => {
        try {
            const matrixData: any[][] = [];

            matrixData.push([
                "Öğrenci Adı Soyadı", 
                "Sosyal Etkileşim (A)", 
                "Arkadaş Seçimi (B)", 
                "Sosyal Algılar (C)", 
                "Toplam Puan", 
                "Uyum Yüzdesi", 
                "Risk Durumu"
            ]);

            allTestResults.forEach(res => {
                matrixData.push([
                    res.student_name,
                    res.score_a,
                    res.score_b,
                    res.score_c,
                    res.total_score,
                    `%${res.percentage}`,
                    res.risk
                ]);
            });

            matrixData.push([]);
            matrixData.push([
                "SINIF ORTALAMASI",
                classStats.avgA,
                classStats.avgB,
                classStats.avgC,
                classStats.avgTotal,
                `%${Math.round((classStats.avgTotal / 75) * 100) || 0}`,
                "-"
            ]);
            
            const ws = XLSX.utils.aoa_to_sheet(matrixData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Likert Sonuçları");

            const base64 = XLSX.write(wb, { type: "base64", bookType: "xlsx" });
            const uri = FileSystem.cacheDirectory + `${className || 'Sinif'}_Likert_Sonuclari.xlsx`;

            await FileSystem.writeAsStringAsync(uri, base64, { encoding: FileSystem.EncodingType.Base64 });

            await Sharing.shareAsync(uri, {
                mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                dialogTitle: 'Likert Sonuçlarını İndir'
            });

        } catch (error) {
            Alert.alert("Hata", "Excel dosyası oluşturulurken hata oluştu.");
            console.error(error);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#18181b" />
            </View>
        );
    }

    const chartData = {
        labels: ["A. Sosyal Etk.", "B. Uyum", "C. Algı"],
        datasets: [{ data: [classStats.avgA, classStats.avgB, classStats.avgC] }]
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>{'<'} Geri</Text>
                </TouchableOpacity>
                <Text style={styles.title}>{className} {testName}</Text>
            </View>

            <View style={styles.graphCard}>
                <Text style={styles.graphTitle}>Sınıf Kategori Ortalamaları</Text>
                <Text style={styles.graphSub}>Her kategori maksimum 25 puan üzerinden değerlendirilmiştir.</Text>
                
                {allTestResults.length > 0 ? (
                    <BarChart
                        data={chartData}
                        width={Dimensions.get("window").width - 90}
                        height={240}
                        yAxisLabel=""
                        yAxisSuffix="p"
                        fromZero={true}
                        chartConfig={{
                            backgroundColor: "#ffffff",
                            backgroundGradientFrom: "#ffffff",
                            backgroundGradientTo: "#ffffff",
                            decimalPlaces: 0,
                            color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
                            labelColor: (opacity = 1) => `rgba(63, 63, 70, ${opacity})`,
                            style: { borderRadius: 16 },
                            barPercentage: 0.6
                        }}
                        style={{ marginVertical: 8, borderRadius: 16 }}
                    />
                ) : (
                    <Text style={{color: '#ef4444', marginTop: 20}}>Henüz bu test için veri girişi yapılmamış.</Text>
                )}

                <View style={styles.legend}>
                    <Text style={styles.legendText}>Genel Uyum Yüzdesi: <Text style={{color: '#10b981', fontSize: 16}}>%{(classStats.avgTotal / 75 * 100).toFixed(1) || 0}</Text></Text>
                </View>
            </View>

            <Text style={styles.sectionTitle}>Yüksek Riskli Öğrenciler (Uyum {'<'} %40)</Text>
            {riskStudents.length === 0 ? (
                <Text style={{color: '#71717a'}}>Risk grubunda (sosyal uyumu düşük) öğrenci bulunmuyor.</Text>
            ) : (
                riskStudents.map((s, idx) => (
                    <View key={idx} style={styles.studentCard}>
                        <View>
                            <Text style={styles.studentName}>{s.student_name}</Text>
                            <Text style={styles.studentDetails}>Toplam Puan: {s.total_score}/75</Text>
                            <Text style={styles.puntoInfo}>Sosyal destek gerektirir</Text>
                        </View>
                        <View style={[styles.riskBadge, styles.bgRed]}>
                            <Text style={styles.riskText}>%{s.percentage} Uyum</Text>
                        </View>
                    </View>
                ))
            )}

            <TouchableOpacity style={styles.exportBtn} onPress={generateExcel} disabled={allTestResults.length === 0}>
                <Text style={styles.exportText}>📊 Detaylı Analizi Excel'e Aktar</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f5', padding: 20 },
    header: { marginTop: 50, marginBottom: 30, flexDirection: 'row', alignItems: 'center' },
    backBtn: { paddingVertical: 8, paddingHorizontal: 12, marginRight: 15, backgroundColor: '#e4e4e7', borderRadius: 8 },
    backBtnText: { color: '#18181b', fontWeight: 'bold', fontSize: 16 },
    title: { fontSize: 20, fontWeight: '900', color: '#18181b', letterSpacing: -0.5, flexShrink: 1 },
    graphCard: { backgroundColor: '#fff', padding: 25, borderRadius: 24, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 15, elevation: 4, alignItems: 'center', marginBottom: 35 },
    graphTitle: { fontSize: 18, fontWeight: '800', color: '#18181b', textAlign: 'center' }, 
    graphSub: { fontSize: 12, color: '#71717a', marginBottom: 15, marginTop: 5, textAlign: 'center' },
    legend: { width: '100%', marginTop: 20, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#f4f4f5', alignItems: 'center' },
    legendText: { fontSize: 14, fontWeight: 'bold', color: '#3f3f46' },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#3f3f46', marginBottom: 15 },
    studentCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 20, borderRadius: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 5, elevation: 1 },
    studentName: { fontSize: 16, fontWeight: 'bold', color: '#18181b' },
    studentDetails: { fontSize: 13, color: '#71717a', marginTop: 4 },
    puntoInfo: { fontSize: 11, color: '#ef4444', marginTop: 4, fontWeight: 'bold' },
    riskBadge: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
    bgRed: { backgroundColor: '#fee2e2' },
    bgOrange: { backgroundColor: '#ffedd5' },
    riskText: { fontSize: 14, fontWeight: '900', color: '#b91c1c' },
    exportBtn: { backgroundColor: '#18181b', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 25, marginBottom: 50, elevation: 3, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8 },
    exportText: { color: '#fff', fontWeight: '900', fontSize: 16 }
});
