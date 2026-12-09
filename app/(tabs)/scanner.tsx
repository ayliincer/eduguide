import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Modal, ScrollView, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { analyzeImageWithGemini } from '../../utils/geminiService';
import { db } from '../../utils/firebaseConfig';
import { collection, query, where, getDocs, addDoc, updateDoc, doc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

const FORM_TYPES = [
    { id: 'gozlem_kaydi', name: 'Öğrenci Gözlem Kaydı' },
    { id: 'likert_testi', name: 'Likert Testi Analizi' },
    { id: 'genel_form', name: 'Genel PDR Formu' }
];

export default function ScannerScreen() {
    const [isScanning, setIsScanning] = useState(false);
    const router = useRouter();

    const [classes, setClasses] = useState<any[]>([]);
    const [selectedClass, setSelectedClass] = useState<any>(null);
    const [selectedFormType, setSelectedFormType] = useState(FORM_TYPES[0]);
    const [isSettingsVisible, setIsSettingsVisible] = useState(false);

    useFocusEffect(
        useCallback(() => {
            const loadClasses = async () => {
                try {
                    const userId = await AsyncStorage.getItem('userId');
                    if (!userId) return;
                    const q = query(collection(db, 'classes'), where('user_id', '==', userId));
                    const snap = await getDocs(q);
                    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    setClasses(data);
                    if (data.length > 0 && (!selectedClass || !data.find(c => c.id === selectedClass.id))) {
                        setSelectedClass(data[0]);
                    }
                } catch (e) { console.error("Sınıf yükleme hatası", e); }
            };
            loadClasses();
        }, [selectedClass])
    );

    const buildPrompt = (formType: string) => {
        return `
            Sen bir PDR uzmanı asistanısın. Görseldeki form bir "Öğrenci Gözlem Kaydı" formudur. Lütfen metinleri dikkatlice oku ve SADECE aşağıdaki yapıda bir JSON döndür. Başka hiçbir açıklama yazma.
            JSON yapısı şu şekilde olmalı:
            {
                "ogrenci_adi": "Mert Aktaş vb. tespit edilen isim",
                "ogrenci_no": "tespit edilen numara veya sınıf/no",
                "gozlem_nedeni": "Gözlem Yapılacak Davranış (örn: Dikkat eksikliği...)",
                "gozlem_detay": "Öğretmenin Gözlemleri ve Gözlem Sürecinin Değerlendirilmesi kısımlarının detaylı özeti",
                "yapilan_calisma": "Gözlem Sürecinin Planlaması kısmındaki bilgiler",
                "sonuc_ve_oneriler": "Sonuç ve Öneriler kısmındaki metin",
                "uyum_yuzdesi": "Durumun olumluluğuna göre 0-100 arası mantıklı bir sayısal değer tahmin et",
                "ai_tavsiyesi": "Eğer riskli bir durum varsa 'REHBERLIK_SERVISINE_YONLENDIR', normal ise 'NORMAL' yaz",
                "ai_analiz_notu": "Tüm bu forma bakarak PDR uzmanı olarak senin 2-3 cümlelik profesyonel risk/durum analizin."
            }
            Not: Eğer bir alan formda yoksa veya okunamıyorsa "Belirtilmemiş" yaz.
        `;
    };

    const handleScan = async () => {
        if (!selectedClass) {
            Alert.alert("Hata", "Lütfen önce bir sınıf seçin.");
            return;
        }

        try {
            const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.5,
                base64: true,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                setIsScanning(true);
                const photoBase64 = result.assets[0].base64;
                if (!photoBase64) {
                    Alert.alert("Hata", "Görsel verisi alınamadı.");
                    setIsScanning(false);
                    return;
                }

                const prompt = buildPrompt(selectedFormType.name);
                const rawResponse = await analyzeImageWithGemini(photoBase64, prompt);
                
                let parsed: any = {};
                try {
                    const match = rawResponse.match(/\{[\s\S]*\}/);
                    parsed = JSON.parse(match ? match[0] : rawResponse);
                } catch (e) {
                    console.error("JSON Parse Hatası", e);
                    parsed = { ogrenci_adi: "Bilinmiyor", uyum_yuzdesi: 50 };
                }

                const userId = await AsyncStorage.getItem('userId');
                
                let matchedStudentId = "";
                try {
                    const studentsQuery = query(collection(db, 'students'), where('class_id', '==', selectedClass.id));
                    const studentsSnap = await getDocs(studentsQuery);
                    const studentsList = studentsSnap.docs.map(d => ({ id: d.id, ...d.data() as any }));
                    
                    let found = studentsList.find(s => {
                        const dbNo = String(s.no || s.student_no || "").trim();
                        const scanNo = String(parsed.ogrenci_no || "").trim();
                        return dbNo !== "" && dbNo === scanNo;
                    });
                    
                    if (!found && parsed.ogrenci_adi) {
                        found = studentsList.find(s => {
                            const dbName = String(s.name || s.full_name || "").toLocaleLowerCase('tr-TR').trim();
                            const scannedName = String(parsed.ogrenci_adi).toLocaleLowerCase('tr-TR').trim();
                            return dbName.includes(scannedName) || scannedName.includes(dbName);
                        });
                    }
                    
                    if (found) {
                        matchedStudentId = found.id;
                    } else {
                        console.warn("Öğrenci veritabanında bulunamadı! Eşleşme yapılamadı.");
                    }
                } catch (err) {
                    console.error("Öğrenci eşleştirme hatası", err);
                }
                
                await addDoc(collection(db, 'student_observations'), {
                    user_id: userId,
                    class_id: selectedClass.id,
                    student_id: matchedStudentId,
                    student_name: parsed.ogrenci_adi || "Bilinmiyor",
                    student_no: parsed.ogrenci_no || "",
                    form_type: selectedFormType.id,
                    form_name: selectedFormType.name,
                    gozlem_nedeni: parsed.gozlem_nedeni || "Belirtilmemiş",
                    gozlem_detay: parsed.gozlem_detay || "Belirtilmemiş",
                    yapilan_calisma: parsed.yapilan_calisma || "Belirtilmemiş",
                    sonuc_ve_oneriler: parsed.sonuc_ve_oneriler || "Belirtilmemiş",
                    uyum_yuzdesi: parsed.uyum_yuzdesi || 0,
                    ai_tavsiyesi: parsed.ai_tavsiyesi || "NORMAL",
                    ai_analiz_notu: parsed.ai_analiz_notu || "Analiz başarılı.",
                    created_at: new Date().toISOString()
                });

                if (matchedStudentId) {
                    await addDoc(collection(db, 'student_results'), {
                        student_id: matchedStudentId,
                        test_name: selectedFormType.name,
                        score: parsed.uyum_yuzdesi || 0,
                        details: `Gözlem Analizi Yapıldı. AI Notu: ${parsed.ai_tavsiyesi}`,
                        created_at: new Date().toISOString()
                    });

                    let riskStatus = 'Orta';
                    if (String(parsed.ai_tavsiyesi).includes('REHBERLIK_SERVISINE_YONLENDIR')) {
                        riskStatus = 'Yüksek';
                    } else {
                        const uyum = parseInt(parsed.uyum_yuzdesi || '50');
                        if (uyum < 40) riskStatus = 'Yüksek';
                        else if (uyum >= 40 && uyum < 75) riskStatus = 'Orta';
                        else riskStatus = 'Düşük';
                    }

                    await updateDoc(doc(db, 'students', matchedStudentId), {
                        risk: riskStatus,
                        updated_at: new Date().toISOString()
                    });
                }

                Alert.alert("Başarılı", `${parsed.ogrenci_adi} için tarama başarıyla kaydedildi.`);
                setIsScanning(false);
                router.push('/dashboard');
            }
        } catch (error: any) {
            Alert.alert("Hata", "Kamera başlatılamadı: " + error.message);
            setIsScanning(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.contentWrapper}>
                <Ionicons name="document-text-outline" size={80} color="#10b981" style={{ marginBottom: 20 }} />
                <Text style={styles.infoText}>{selectedFormType.name} Taranacak</Text>
            </View>
            
            <View style={styles.topOverlay}>
                <TouchableOpacity style={styles.settingsBtn} onPress={() => setIsSettingsVisible(true)}>
                    <Text style={styles.settingsBtnText}>⚙️ {selectedClass?.grade_and_section || "Sınıf Seç"}</Text>
                </TouchableOpacity>
            </View>

            <Modal visible={isSettingsVisible} animationType="fade" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Tarama Ayarları</Text>
                        
                        <Text style={styles.label}>Sınıf Seçin:</Text>
                        <View style={styles.selectorWrapper}>
                            <ScrollView style={styles.selectorScroll} showsVerticalScrollIndicator={true} keyboardShouldPersistTaps="handled">
                                {classes.length === 0 ? (
                                    <Text style={{ padding: 15, color: '#9ca3af', textAlign: 'center' }}>Sınıf bulunamadı. Lütfen "Sınıflar" sekmesinden sınıf ekleyin.</Text>
                                ) : (
                                    classes.map(c => (
                                    <TouchableOpacity 
                                        key={c.id} 
                                        style={[styles.item, selectedClass?.id === c.id && styles.selectedItem]} 
                                        onPress={() => setSelectedClass(c)}
                                    >
                                        <Ionicons 
                                            name={selectedClass?.id === c.id ? "radio-button-on" : "radio-button-off"} 
                                            size={20} 
                                            color={selectedClass?.id === c.id ? "#10b981" : "#9ca3af"} 
                                            style={{ marginRight: 10 }}
                                        />
                                        <Text style={[styles.itemText, selectedClass?.id === c.id && { fontWeight: 'bold', color: '#10b981' }]}>
                                            {c.grade_and_section}
                                        </Text>
                                    </TouchableOpacity>
                                )))}
                            </ScrollView>
                        </View>

                        <Text style={styles.label}>Form Tipi:</Text>
                        <View style={styles.row}>
                            {FORM_TYPES.map(f => (
                                <TouchableOpacity key={f.id} style={[styles.chip, selectedFormType.id === f.id && styles.selectedChip]} onPress={() => setSelectedFormType(f)}>
                                    <Text style={styles.chipText}>{f.name}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TouchableOpacity style={styles.closeBtn} onPress={() => setIsSettingsVisible(false)}>
                            <Text style={styles.closeBtnText}>KAYDET VE KAPAT</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            <View style={styles.overlay}>
                <TouchableOpacity 
                    style={[styles.captureBtn, isScanning && { opacity: 0.7 }]} 
                    onPress={handleScan} 
                    disabled={isScanning}
                >
                    {isScanning ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.captureText}>TARAMAYI BAŞLAT</Text>
                    )}
                </TouchableOpacity>
                {isScanning && (
                    <Text style={styles.scanningText}>Görsel yapay zeka ile analiz ediliyor...</Text>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000' },
    contentWrapper: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
    topOverlay: { position: 'absolute', top: 50, left: 20 },
    settingsBtn: { backgroundColor: 'rgba(255,255,255,0.15)', padding: 12, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 5, elevation: 4 },
    settingsBtnText: { color: '#fff', fontWeight: 'bold' },
    overlay: { position: 'absolute', bottom: 60, left: 0, right: 0, alignItems: 'center' },
    infoText: { color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' },
    captureBtn: { backgroundColor: '#10b981', paddingHorizontal: 30, paddingVertical: 20, borderRadius: 40, width: '85%', alignItems: 'center', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 10, elevation: 8 },
    captureText: { color: '#fff', fontWeight: '900', fontSize: 18, letterSpacing: 1.5 },
    scanningText: { color: '#a1a1aa', marginTop: 15, fontSize: 13, fontWeight: '600' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
    modalContent: { backgroundColor: '#fff', borderRadius: 20, padding: 20, maxHeight: '80%' },
    modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    label: { fontSize: 16, fontWeight: 'bold', marginTop: 15, marginBottom: 10, color: '#374151' },
    selectorWrapper: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 15, overflow: 'hidden' },
    selectorScroll: { maxHeight: 200 },
    item: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#f3f4f6', flexDirection: 'row', alignItems: 'center' },
    selectedItem: { backgroundColor: '#f0fdf4' },
    itemText: { fontSize: 16, color: '#374151' },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    chip: { padding: 10, borderRadius: 15, backgroundColor: '#f3f4f6' },
    selectedChip: { backgroundColor: '#10b981' },
    chipText: { fontSize: 12, fontWeight: '500' },
    closeBtn: { backgroundColor: '#1f2937', padding: 15, borderRadius: 15, marginTop: 30 },
    closeBtnText: { color: '#fff', textAlign: 'center', fontWeight: 'bold' }
});
