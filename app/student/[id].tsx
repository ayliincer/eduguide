import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator, Alert, Modal, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { LineChart } from 'react-native-chart-kit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, collection, query, where, getDocs, addDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../utils/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { analyzeImageWithGemini } from '../../utils/geminiService';

export default function StudentDetailScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();

    const [student, setStudent] = useState<any>(null);
    const [testResults, setTestResults] = useState<any[]>([]);
    const [observations, setObservations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedObs, setSelectedObs] = useState<any>(null);
    const [obsModalVisible, setObsModalVisible] = useState(false);

    const loadStudentDetails = async () => {
        if (!id) return;
        setLoading(true);
        try {
            const docRef = doc(db, 'students', id as string);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                setStudent({ id: docSnap.id, ...docSnap.data() });
            }

            const q = query(collection(db, 'student_results'), where('student_id', '==', id));
            const querySnapshot = await getDocs(q);
            const resultsData: any[] = [];
            querySnapshot.forEach((resDoc) => {
                resultsData.push({ id: resDoc.id, ...resDoc.data() });
            });
            resultsData.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
            setTestResults(resultsData);

            const qObs = query(collection(db, 'student_observations'), where('student_id', '==', id));
            const obsSnap = await getDocs(qObs);
            const obsData: any[] = [];
            obsSnap.forEach((oDoc) => {
                obsData.push({ id: oDoc.id, ...oDoc.data() });
            });
            obsData.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            setObservations(obsData);

        } catch (error) {
            console.error("Veriler yüklenemedi:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStudentDetails();
    }, [id]);

    const [modalVisible, setModalVisible] = useState(false);
    const [templates, setTemplates] = useState<any[]>([]);
    const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
    const [selectedFile, setSelectedFile] = useState<any>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isScanning, setIsScanning] = useState(false);

    const loadTemplates = async () => {
        try {
            const userId = await AsyncStorage.getItem('userId');
            const tQuery = query(collection(db, 'test_templates'), where('user_id', '==', userId));
            const tSnap = await getDocs(tQuery);
            const tData: any[] = [];
            tSnap.forEach(doc => tData.push({ id: doc.id, ...doc.data() }));
            setTemplates(tData);
            if (tData.length > 0) setSelectedTemplate(tData[0]);
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        if (modalVisible) {
            loadTemplates();
        }
    }, [modalVisible]);

    const performRealOCRAndSave = async (file: any) => {
        setIsScanning(true);
        setIsSaving(true);
        
        try {
            const base64File = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
            
            const prompt = `Sen uzman bir psikolojik danışman asistanısın. Görseldeki ${selectedTemplate.name} anket formunu (muhtemelen Sosyometri veya Likert) analiz et. SADECE aşağidaki JSON formatında cevap ver, başka hiçbir metin veya açıklama yazma:
            {
              "form_bilgileri": {
                "form_adi": "${selectedTemplate.name}",
                "olcek_tipi": "Likert"
              },
              "puanlama_anahtari": {
                "1": "Hiç Katılmıyorum",
                "2": "Katılmıyorum",
                "3": "Kararsızım",
                "4": "Katılıyorum",
                "5": "Tamamen Katılıyorum"
              },
              "uzman_asistani_ozeti": "Öğrencinin sosyal uyumu ve cevaplarına dair profesyonel klinik yorumunuz (2-3 cümle).",
              "baslik": "SOSYAL ETKİLEŞİM VE UYUM",
              "maddeler": [
                { "ifade": "formdaki 1. ifade metni", "no": 1, "puan": 4 },
                { "ifade": "formdaki 2. ifade metni", "no": 2, "puan": 2 }
              ],
              "total_score": 50,
              "percentage": 85,
              "score_a": 15,
              "score_b": 15,
              "score_c": 20
            }
            Lütfen formdaki işaretli seçenekleri 1 ile 5 arasında puanlayarak maddeler içine ekle. Toplam puanları ve A, B, C kategorisi tahmini puanlarını (her biri maks 25) kendin doldur.`;

            const rawResponse = await analyzeImageWithGemini(base64File, prompt);
            
            let parsed: any = {};
            try {
                const match = rawResponse.match(/\{[\s\S]*\}/);
                parsed = JSON.parse(match ? match[0] : rawResponse);
            } catch (e) {
                throw new Error("Yapay Zeka yanıtı JSON olarak çözümlenemedi.");
            }

            const totalScore = parsed.total_score || 0;
            const percentage = parsed.percentage || 0;

            await addDoc(collection(db, 'student_filled_tests'), {
                student_id: id,
                class_id: student.class_id,
                template_id: selectedTemplate.id,
                test_name: selectedTemplate.name,
                score_a: parsed.score_a || 0,
                score_b: parsed.score_b || 0,
                score_c: parsed.score_c || 0,
                total_score: totalScore,
                percentage: percentage,
                file_name: file.name,
                file_uri: file.uri,
                analysis_result: parsed,
                created_at: new Date().toISOString()
            });

            await addDoc(collection(db, 'student_results'), {
                student_id: id,
                test_name: selectedTemplate.name,
                score: percentage,
                details: `OCR Analizi Yapıldı. Uyum: %${percentage}`,
                created_at: new Date().toISOString()
            });

            let riskStatus = 'Orta';
            if (percentage < 40) riskStatus = 'Yüksek';
            else if (percentage >= 40 && percentage < 75) riskStatus = 'Orta';
            else riskStatus = 'Düşük';

            await updateDoc(doc(db, 'students', id as string), {
                risk: riskStatus,
                updated_at: new Date().toISOString()
            });

            setModalVisible(false);
            setSelectedFile(null);
            setIsScanning(false);
            setIsSaving(false);
            loadStudentDetails();
            
            Alert.alert("Başarılı!", `Yapay Zeka formu okudu ve veritabanına kaydetti.\nGenel Uyum: %${percentage}`);
        } catch (e: any) {
            Alert.alert("Hata", e.message || "Test kaydedilemedi.");
            console.error(e);
            setIsScanning(false);
            setIsSaving(false);
        }
    };

    const handleFilePick = async () => {
        if (!selectedTemplate) {
            Alert.alert("Hata", "Lütfen önce bir test şablonu seçiniz.");
            return;
        }

        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf', 'image/*'],
                copyToCacheDirectory: true
            });
            if (!result.canceled) {
                const pickedFile = result.assets[0];
                setSelectedFile(pickedFile);
                
                if (selectedTemplate.type === 'SOCIOMETRY') {
                    performRealOCRAndSave(pickedFile);
                }
            }
        } catch (error) {
            Alert.alert("Hata", "Dosya seçilemedi.");
        }
    };

    const handleSaveRealTest = async () => {
        Alert.alert("Bilgi", "Sosyometri testlerinde puan girişi dosya yüklediğiniz an otomatik yapılmaktadır.");
    };

    const chartLabels = testResults.length > 0 
        ? testResults.map(r => {
            const date = new Date(r.created_at);
            return `${date.getDate()}/${date.getMonth() + 1}`;
          }) 
        : ["Veri Yok"];
    const chartDataValues = testResults.length > 0 ? testResults.map(r => r.score || 0) : [0];

    const data = {
        labels: chartLabels,
        datasets: [{ data: chartDataValues, strokeWidth: 3, color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})` }],
    };

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#3b82f6" />
            </View>
        );
    }

    if (!student) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <Text>Öğrenci bulunamadı.</Text>
                <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
                    <Text style={{ color: '#3b82f6' }}>Geri Dön</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#18181b" />
                </TouchableOpacity>
                <Text style={styles.title}>Öğrenci Detayı</Text>
            </View>

            <View style={styles.profileCard}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                        {student.name ? student.name.substring(0, 2).toUpperCase() : student.full_name ? student.full_name.substring(0, 2).toUpperCase() : 'ÖĞ'}
                    </Text>
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.studentName}>{student.name || student.full_name}</Text>
                    <Text style={styles.studentInfo}>Öğrenci No: {student.no || student.student_no}</Text>
                </View>
                <View style={[styles.riskBadge, 
                    student.risk === 'Yüksek' ? { backgroundColor: '#fee2e2' } : 
                    student.risk === 'Orta' ? { backgroundColor: '#ffedd5' } : 
                    student.risk === 'Düşük' ? { backgroundColor: '#dcfce7' } : { backgroundColor: '#e4e4e7' }
                ]}>
                    <Text style={[styles.riskText, 
                        student.risk === 'Yüksek' ? { color: '#b91c1c' } : 
                        student.risk === 'Orta' ? { color: '#c2410c' } : 
                        student.risk === 'Düşük' ? { color: '#15803d' } : { color: '#3f3f46' }
                    ]}>{student.risk}</Text>
                </View>
            </View>

            <Text style={styles.sectionTitle}>Gözlem Kayıtları ve AI Analizi</Text>
            {observations.length === 0 ? (
                <View style={styles.emptyObsCard}>
                    <Text style={{ color: '#71717a', textAlign: 'center' }}>Bu öğrenci için henüz taranmış bir gözlem formu bulunmuyor.</Text>
                </View>
            ) : (
                observations.map(obs => (
                    <View key={obs.id} style={styles.obsCard}>
                        <View style={styles.obsHeader}>
                            <Text style={styles.obsFormName}>{obs.form_name}</Text>
                            <Text style={styles.obsDate}>{new Date(obs.created_at).toLocaleDateString('tr-TR')}</Text>
                        </View>
                        
                        <View style={styles.aiRecommendationBox}>
                            <View style={[styles.aiBadge, obs.ai_tavsiyesi === 'REHBERLIK_SERVISINE_YONLENDIR' ? {backgroundColor: '#fef2f2'} : {backgroundColor: '#f0fdf4'}]}>
                                <Text style={[styles.aiBadgeText, obs.ai_tavsiyesi === 'REHBERLIK_SERVISINE_YONLENDIR' ? {color: '#ef4444'} : {color: '#22c55e'}]}>
                                    {obs.ai_tavsiyesi === 'REHBERLIK_SERVISINE_YONLENDIR' ? '⚠️ Rehberlik Gerekli' : '✅ Durum Normal'}
                                </Text>
                            </View>
                            <Text style={styles.aiNoteText}>{obs.ai_analiz_notu}</Text>
                        </View>

                        <View style={styles.obsDetails}>
                            <View style={{ marginBottom: 8 }}>
                                <Text style={styles.obsDetailLabel}>Gözlem Nedeni:</Text>
                                <Text style={styles.obsDetailValue} numberOfLines={1}>{obs.gozlem_nedeni || 'Belirtilmemiş'}</Text>
                            </View>
                            <View>
                                <Text style={styles.obsDetailLabel}>Sonuç ve Öneriler:</Text>
                                <Text style={styles.obsDetailValue} numberOfLines={1}>{obs.sonuc_ve_oneriler || 'Belirtilmemiş'}</Text>
                            </View>
                        </View>

                        <TouchableOpacity 
                            style={styles.readMoreBtn} 
                            onPress={() => {
                                setSelectedObs(obs);
                                setObsModalVisible(true);
                            }}
                        >
                            <Text style={styles.readMoreBtnText}>Tam Metni ve Analizi Oku</Text>
                            <Ionicons name="arrow-forward" size={16} color="#3b82f6" />
                        </TouchableOpacity>
                    </View>
                ))
            )}

            <Text style={[styles.sectionTitle, {marginTop: 25}]}>Gelişim Grafiği (Test Sonuçları)</Text>
            <View style={styles.chartContainer}>
                <LineChart
                    data={data}
                    width={Dimensions.get("window").width - 40}
                    height={220}
                    chartConfig={{
                        backgroundColor: "#ffffff",
                        backgroundGradientFrom: "#ffffff",
                        backgroundGradientTo: "#ffffff",
                        decimalPlaces: 0,
                        color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
                        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                        style: { borderRadius: 16 },
                        propsForDots: { r: "6", strokeWidth: "2", stroke: "#047857" }
                    }}
                    bezier
                    style={{ marginVertical: 8, borderRadius: 16 }}
                />
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                <Text style={styles.sectionTitle}>Uygulanan Testler</Text>
                <TouchableOpacity onPress={() => setModalVisible(true)}>
                    <Text style={{ color: '#10b981', fontWeight: 'bold' }}>+ Sonuç/Test Ekle</Text>
                </TouchableOpacity>
            </View>
            
            {testResults.length === 0 ? (
                <Text style={{ color: '#71717a' }}>Öğrenciye ait test kaydı bulunamadı.</Text>
            ) : (
                testResults.map(res => (
                    <View key={res.id} style={styles.testCard}>
                        <Text style={styles.testName}>{res.test_name}</Text>
                        <Text style={styles.testScore}>Sonuç: {res.details}</Text>
                    </View>
                ))
            )}
            
            <View style={{height: 50}} />

            <Modal visible={modalVisible} transparent={true} animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Otomatik Optik Okuma</Text>
                        
                        <ScrollView style={{maxHeight: 400}} showsVerticalScrollIndicator={false}>
                            <Text style={styles.label}>1. Test Şablonunu Seçin</Text>
                            {templates.length === 0 ? (
                                <Text style={{color: '#ef4444', marginBottom: 15}}>Önce Ana Panel'den "Test Yükle" diyerek bir boş şablon eklemelisiniz.</Text>
                            ) : (
                                <View style={styles.templateList}>
                                    {templates.map(t => (
                                        <TouchableOpacity 
                                            key={t.id} 
                                            style={[styles.templateBtn, selectedTemplate?.id === t.id && styles.templateBtnActive]}
                                            onPress={() => setSelectedTemplate(t)}
                                        >
                                            <Text style={[styles.templateBtnText, selectedTemplate?.id === t.id && styles.templateBtnTextActive]}>
                                                {t.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}

                            {isScanning ? (
                                <View style={{ alignItems: 'center', marginVertical: 30 }}>
                                    <ActivityIndicator size="large" color="#10b981" />
                                    <Text style={{ marginTop: 15, fontSize: 16, fontWeight: 'bold', color: '#10b981' }}>
                                        Yapay Zeka Formu Analiz Ediyor...
                                    </Text>
                                    <Text style={{ marginTop: 5, fontSize: 13, color: '#71717a' }}>
                                        Puanlar otomatik hesaplanıyor, lütfen bekleyin.
                                    </Text>
                                </View>
                            ) : (
                                <View>
                                    <Text style={styles.label}>2. Öğrencinin Doldurduğu Formu Yükle</Text>
                                    <TouchableOpacity style={styles.fileBtn} onPress={handleFilePick}>
                                        <Text style={styles.fileBtnText}>📷 Kamerayı Aç veya Dosya Seç</Text>
                                    </TouchableOpacity>
                                    <Text style={{fontSize: 12, color: '#64748b', textAlign: 'center', marginTop: 5}}>
                                        Formu yüklediğiniz an sistem otomatik okuyup kaydedecektir.
                                    </Text>
                                </View>
                            )}
                        </ScrollView>

                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setModalVisible(false)} disabled={isSaving}>
                                <Text style={styles.modalBtnCancelText}>İptal / Kapat</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal visible={obsModalVisible} transparent={true} animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { width: '94%', maxHeight: '85%' }]}>
                        <View style={styles.obsModalHeader}>
                            <View>
                                <Text style={styles.obsModalTitle}>{selectedObs?.form_name}</Text>
                                <Text style={styles.obsModalDate}>{selectedObs ? new Date(selectedObs.created_at).toLocaleDateString('tr-TR') : ''}</Text>
                            </View>
                            <TouchableOpacity onPress={() => setObsModalVisible(false)}>
                                <Ionicons name="close-circle" size={32} color="#94a3b8" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false} style={styles.obsModalScroll}>
                            <View style={[styles.aiRecommendationBox, { marginBottom: 20 }]}>
                                <Text style={styles.detailLabel}>🤖 YAPAY ZEKA ANALİZİ</Text>
                                <View style={[styles.aiBadge, selectedObs?.ai_tavsiyesi === 'REHBERLIK_SERVISINE_YONLENDIR' ? {backgroundColor: '#fee2e2'} : {backgroundColor: '#dcfce7'}]}>
                                    <Text style={[styles.aiBadgeText, selectedObs?.ai_tavsiyesi === 'REHBERLIK_SERVISINE_YONLENDIR' ? {color: '#b91c1c'} : {color: '#15803d'}]}>
                                        {selectedObs?.ai_tavsiyesi === 'REHBERLIK_SERVISINE_YONLENDIR' ? 'REHBERLİK SERVİSİNE YÖNLENDİRİLMELİ' : 'DURUM NORMAL / TAKİP EDİLEBİLİR'}
                                    </Text>
                                </View>
                                <Text style={styles.aiFullNote}>{selectedObs?.ai_analiz_notu}</Text>
                            </View>

                            <View style={styles.detailItem}>
                                <Text style={styles.detailLabel}>GÖZLEM NEDENİ</Text>
                                <Text style={styles.detailValueText}>{selectedObs?.gozlem_nedeni || 'Bilgi yok'}</Text>
                            </View>

                            <View style={styles.detailItem}>
                                <Text style={styles.detailLabel}>GÖZLEM DETAYLARI</Text>
                                <Text style={styles.detailValueText}>{selectedObs?.gozlem_detay || 'Bilgi yok'}</Text>
                            </View>

                            <View style={styles.detailItem}>
                                <Text style={styles.detailLabel}>YAPILAN ÇALIŞMA</Text>
                                <Text style={styles.detailValueText}>{selectedObs?.yapilan_calisma || 'Bilgi yok'}</Text>
                            </View>

                            <View style={styles.detailItem}>
                                <Text style={styles.detailLabel}>SONUÇ VE ÖNERİLER</Text>
                                <Text style={styles.detailValueText}>{selectedObs?.sonuc_ve_oneriler || 'Bilgi yok'}</Text>
                            </View>
                        </ScrollView>

                        <TouchableOpacity style={styles.closeBtn} onPress={() => setObsModalVisible(false)}>
                            <Text style={styles.closeBtnText}>Kapat</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f5', padding: 20 },
    header: { marginTop: 50, marginBottom: 20, flexDirection: 'row', alignItems: 'center' },
    backBtn: { paddingVertical: 8, paddingHorizontal: 12, marginRight: 15, backgroundColor: '#e4e4e7', borderRadius: 8 },
    backBtnText: { color: '#18181b', fontWeight: 'bold' },
    title: { fontSize: 22, fontWeight: 'bold', color: '#18181b' },
    profileCard: { backgroundColor: 'white', padding: 20, borderRadius: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 30, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
    avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#3b82f6', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    avatarText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
    studentName: { fontSize: 18, fontWeight: 'bold', color: '#18181b' },
    studentInfo: { fontSize: 14, color: '#71717a', marginTop: 5 },
    riskBadge: { marginLeft: 'auto', backgroundColor: '#fee2e2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
    riskText: { color: '#b91c1c', fontWeight: 'bold', fontSize: 12 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#3f3f46', marginBottom: 15 },
    chartContainer: { backgroundColor: 'white', padding: 10, borderRadius: 16, marginBottom: 30, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
    testCard: { backgroundColor: 'white', padding: 15, borderRadius: 12, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: '#3b82f6' },
    testName: { fontSize: 16, fontWeight: 'bold', color: '#18181b' },
    testScore: { fontSize: 14, color: '#71717a', marginTop: 5 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { backgroundColor: 'white', width: '90%', padding: 25, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, color: '#18181b', textAlign: 'center' },
    label: { fontSize: 15, fontWeight: 'bold', color: '#3f3f46', marginBottom: 8, marginTop: 15 },
    templateList: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
    templateBtn: { paddingHorizontal: 15, paddingVertical: 10, backgroundColor: '#f4f4f5', borderRadius: 8, marginRight: 10, marginBottom: 10, borderWidth: 1, borderColor: '#e4e4e7' },
    templateBtnActive: { backgroundColor: '#eff6ff', borderColor: '#3b82f6' },
    templateBtnText: { color: '#3f3f46', fontWeight: '500' },
    templateBtnTextActive: { color: '#2563eb', fontWeight: 'bold' },
    fileBtn: { backgroundColor: '#f0fdf4', borderWidth: 2, borderColor: '#10b981', borderStyle: 'dashed', padding: 15, borderRadius: 10, alignItems: 'center', marginVertical: 10 },
    fileBtnText: { color: '#10b981', fontWeight: 'bold', fontSize: 15 },
    modalInput: { backgroundColor: '#f4f4f5', padding: 15, borderRadius: 10, fontSize: 15, color: '#18181b', borderWidth: 1, borderColor: '#e4e4e7' },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#f4f4f5' },
    modalBtnCancel: { padding: 15, marginRight: 10 },
    modalBtnCancelText: { color: '#71717a', fontWeight: 'bold', fontSize: 15 },
    modalBtnSave: { backgroundColor: '#10b981', padding: 15, borderRadius: 10, paddingHorizontal: 25 },
    modalBtnSaveText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
    
    obsCard: { backgroundColor: 'white', padding: 18, borderRadius: 16, marginBottom: 15, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
    obsHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, alignItems: 'center' },
    obsFormName: { fontSize: 15, fontWeight: 'bold', color: '#18181b' },
    obsDate: { fontSize: 12, color: '#a1a1aa' },
    aiRecommendationBox: { backgroundColor: '#f8fafc', padding: 12, borderRadius: 12, marginBottom: 12 },
    aiBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 8 },
    aiBadgeText: { fontSize: 12, fontWeight: 'bold' },
    aiNoteText: { fontSize: 13, color: '#475569', fontStyle: 'italic', lineHeight: 18 },
    obsDetails: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 10 },
    obsDetailLabel: { fontSize: 12, fontWeight: 'bold', color: '#64748b', marginBottom: 4 },
    obsDetailValue: { fontSize: 14, color: '#334155', lineHeight: 22 },
    emptyObsCard: { backgroundColor: 'rgba(255,255,255,0.5)', padding: 30, borderRadius: 16, borderStyle: 'dashed', borderWidth: 2, borderColor: '#e2e8f0', marginBottom: 20 },
    readMoreBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 15, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
    readMoreBtnText: { color: '#3b82f6', fontWeight: 'bold', fontSize: 14, marginRight: 5 },

    obsModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    obsModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
    obsModalDate: { fontSize: 13, color: '#64748b', marginTop: 2 },
    obsModalScroll: { marginBottom: 15 },
    detailItem: { marginBottom: 20 },
    detailLabel: { fontSize: 11, fontWeight: '900', color: '#94a3b8', letterSpacing: 1, marginBottom: 8 },
    detailValueText: { fontSize: 15, color: '#334155', lineHeight: 24 },
    aiFullNote: { fontSize: 14, color: '#475569', lineHeight: 22, fontWeight: '500' },
    closeBtn: { backgroundColor: '#f1f5f9', padding: 16, borderRadius: 12, alignItems: 'center' },
    closeBtnText: { color: '#475569', fontWeight: 'bold', fontSize: 16 }
});
