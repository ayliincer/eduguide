import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, ActivityIndicator, Platform } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { db } from '../../utils/firebaseConfig';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';

const getAvatarColor = (name: string) => {
    const colors = ['#f87171', '#fb923c', '#fbbf24', '#34d399', '#2dd4bf', '#38bdf8', '#818cf8', '#a78bfa', '#f472b6'];
    let hash = 0;
    const studentName = name || "Öğrenci";
    for (let i = 0; i < studentName.length; i++) hash = studentName.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
};

export default function ClassFolderScreen() {
    const { id, className } = useLocalSearchParams();
    const router = useRouter();

    const [students, setStudents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const [modalVisible, setModalVisible] = useState(false);
    const [newStudentName, setNewStudentName] = useState('');
    const [newStudentNo, setNewStudentNo] = useState('');

    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('all'); 

    const loadData = async () => {
        setLoading(true);
        try {
            if (id) {
                const q = query(collection(db, 'students'), where('class_id', '==', id));
                const querySnapshot = await getDocs(q);
                
                const studentList: any[] = [];
                querySnapshot.forEach((doc) => {
                    const data = doc.data();
                    studentList.push({
                        id: doc.id,
                        name: data.full_name,
                        no: data.student_no,
                        risk: data.risk || "Belirlenmedi",
                        testCount: 0
                    });
                });

                studentList.sort((a: any, b: any) => a.name.localeCompare(b.name));
                setStudents(studentList);
            }
        } catch (error) {
            console.error("Veriler yüklenemedi:", error);
            Alert.alert("Hata", "Öğrenci listesi alınamadı.");
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [id])
    );

    const handleAddStudent = async () => {
        if (!newStudentName || !newStudentNo) {
            Alert.alert('Hata', 'Lütfen tüm alanları doldurun.');
            return;
        }
        
        try {
            await addDoc(collection(db, 'students'), {
                class_id: id,
                full_name: newStudentName,
                student_no: newStudentNo,
                risk: "Test Bekleniyor",
                created_at: new Date().toISOString()
            });

            setNewStudentName('');
            setNewStudentNo('');
            setModalVisible(false);
            loadData();
        } catch (error: any) {
            Alert.alert('Hata', 'Öğrenci eklenemedi: ' + error.message);
        }
    };

    const exportPDF = async () => {
        try {
            const Print = await import('expo-print');
            const html = `
                <html>
                <head>
                    <style>
                        body { font-family: 'Helvetica'; padding: 20px; }
                        h1 { color: #10b981; text-align: center; }
                        h2 { color: #71717a; text-align: center; font-size: 16px; margin-bottom: 30px; }
                        table { width: 100%; border-collapse: collapse; }
                        th { background-color: #f4f4f5; color: #18181b; padding: 12px; text-align: left; border: 1px solid #e4e4e7; }
                        td { padding: 12px; border: 1px solid #e4e4e7; color: #3f3f46; }
                        .risk-high { color: #ef4444; font-weight: bold; }
                        .risk-normal { color: #10b981; }
                        .footer { margin-top: 50px; font-size: 12px; color: #a1a1aa; text-align: center; }
                    </style>
                </head>
                <body>
                    <h1>EduGuide Sınıf Raporu</h1>
                    <h2>Sınıf: ${className} | Tarih: ${new Date().toLocaleDateString('tr-TR')}</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>Öğrenci Ad Soyad</th>
                                <th>Numara</th>
                                <th>Risk Durumu</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${students.map(s => `
                                <tr>
                                    <td>${s.name}</td>
                                    <td>${s.no}</td>
                                    <td class="${s.risk === 'Yüksek' ? 'risk-high' : 'risk-normal'}">${s.risk}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    <div class="footer">
                        Bu rapor EduGuide PDR Asistanı tarafından otomatik olarak oluşturulmuştur.
                    </div>
                </body>
                </html>
            `;

            const { uri } = await Print.printToFileAsync({ html });
            
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
            }
        } catch (error) {
            Alert.alert("Hata", "PDF Rapor oluşturulurken bir hata oluştu.");
            console.error(error);
        }
    };

    const totalStudents = students.length;
    const highRiskCount = students.filter(s => s.risk === 'Yüksek').length;

    const filteredStudents = useMemo(() => {
        return students.filter(s => {
            const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || String(s.no).includes(searchQuery);
            const matchesFilter = 
                filterType === 'all' ? true :
                filterType === 'high_risk' ? s.risk === 'Yüksek' : 
                filterType === 'no_test' ? s.risk === 'Test Bekleniyor' : true;
            return matchesSearch && matchesFilter;
        });
    }, [students, searchQuery, filterType]);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#18181b" />
                </TouchableOpacity>
                <Text style={styles.title}>{className}</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="#10b981" style={{ marginTop: 50 }} />
            ) : (
                <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
                    
                    <View style={styles.dashboardContainer}>
                        <View style={styles.dashCardRow}>
                            <View style={[styles.dashCard, { borderLeftColor: '#3b82f6', borderLeftWidth: 4 }]}>
                                <Text style={styles.dashCardTitle}>Öğrenci</Text>
                                <Text style={styles.dashCardValue}>{totalStudents}</Text>
                            </View>
                            <View style={[styles.dashCard, { borderLeftColor: '#ef4444', borderLeftWidth: 4 }]}>
                                <Text style={styles.dashCardTitle}>Yüksek Risk</Text>
                                <Text style={[styles.dashCardValue, { color: '#ef4444' }]}>{highRiskCount}</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.actionButtonsContainer}>
                        <TouchableOpacity style={styles.actionBtnPrimary} onPress={() => router.push('/(tabs)/scanner')}>
                            <Ionicons name="scan" size={20} color="white" />
                            <Text style={styles.actionBtnPrimaryText}>Hızlı Tarama</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtnSecondary} onPress={exportPDF}>
                            <Ionicons name="document-text-outline" size={20} color="#10b981" />
                            <Text style={styles.actionBtnSecondaryText}>Rapor Oluştur</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Sınıf Listesi</Text>
                        <TouchableOpacity onPress={() => setModalVisible(true)}>
                            <Ionicons name="person-add" size={22} color="#10b981" />
                        </TouchableOpacity>
                    </View>

                    <View style={{ paddingHorizontal: 20, marginBottom: 15 }}>
                        <View style={styles.searchBox}>
                            <Ionicons name="search" size={20} color="#a1a1aa" style={{ marginRight: 10 }} />
                            <TextInput 
                                style={styles.searchInput}
                                placeholder="Öğrenci adı veya no..."
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                            />
                        </View>
                    </View>

                    <View style={styles.filterRow}>
                        <TouchableOpacity 
                            style={[styles.filterBtn, filterType === 'all' && styles.filterBtnActive]} 
                            onPress={() => setFilterType('all')}
                        >
                            <Text style={[styles.filterBtnText, filterType === 'all' && styles.textWhite]}>Tümü</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={[styles.filterBtn, filterType === 'high_risk' && { backgroundColor: '#ef4444' }]} 
                            onPress={() => setFilterType('high_risk')}
                        >
                            <Text style={[styles.filterBtnText, filterType === 'high_risk' && styles.textWhite]}>Yüksek Risk</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={[styles.filterBtn, filterType === 'no_test' && { backgroundColor: '#71717a' }]} 
                            onPress={() => setFilterType('no_test')}
                        >
                            <Text style={[styles.filterBtnText, filterType === 'no_test' && styles.textWhite]}>İşlemsizler</Text>
                        </TouchableOpacity>
                    </View>
                    
                    {filteredStudents.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyStateText}>Öğrenci bulunamadı.</Text>
                        </View>
                    ) : (
                        <View style={styles.studentsList}>
                            {filteredStudents.map(student => (
                                <View key={student.id} style={styles.studentCardWrapper}>
                                    <TouchableOpacity 
                                        style={styles.studentCardContent}
                                        onPress={() => router.push(`/student/${student.id}`)}
                                    >
                                        <View style={[styles.studentAvatar, { backgroundColor: getAvatarColor(student.name) }]}>
                                            <Text style={styles.studentAvatarText}>
                                                {student.name.substring(0, 2).toUpperCase()}
                                            </Text>
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.studentName}>{student.name}</Text>
                                            <Text style={styles.studentNo}>No: {student.no}</Text>
                                        </View>
                                        <View style={[styles.riskBadge, student.risk === 'Yüksek' ? styles.bgRed : styles.bgGreen]}>
                                            <Text style={[styles.riskText, student.risk === 'Yüksek' ? {color: '#b91c1c'} : {color: '#15803d'}]}>{student.risk}</Text>
                                        </View>
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    )}
                </ScrollView>
            )}

            <Modal visible={modalVisible} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Yeni Öğrenci Ekle</Text>
                        
                        <Text style={styles.inputLabel}>Öğrenci Ad Soyad</Text>
                        <TextInput style={styles.input} placeholder="Örn: Ali Yılmaz" value={newStudentName} onChangeText={setNewStudentName} />
                        
                        <Text style={styles.inputLabel}>Öğrenci Numarası</Text>
                        <TextInput style={styles.input} placeholder="Örn: 451" keyboardType="numeric" value={newStudentNo} onChangeText={setNewStudentNo} />
                        
                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                                <Text style={{fontWeight: 'bold', color: '#71717a'}}>İptal</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.saveBtn} onPress={handleAddStudent}>
                                <Text style={{color:'white', fontWeight: 'bold'}}>Öğrenciyi Ekle</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f5' },
    header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 15, backgroundColor: 'white', flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 2, zIndex: 10 },
    backBtn: { padding: 8, marginRight: 10 },
    title: { fontSize: 24, fontWeight: '900', color: '#18181b' },
    dashboardContainer: { padding: 20 },
    dashCardRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
    dashCard: { backgroundColor: 'white', flex: 1, padding: 15, borderRadius: 16, marginHorizontal: 5, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 5, elevation: 1 },
    dashCardTitle: { fontSize: 13, color: '#71717a', fontWeight: 'bold', marginBottom: 5 },
    dashCardValue: { fontSize: 28, fontWeight: '900', color: '#18181b' },
    actionButtonsContainer: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 20 },
    actionBtnPrimary: { flex: 1, flexDirection: 'row', backgroundColor: '#10b981', padding: 12, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
    actionBtnPrimaryText: { color: 'white', fontWeight: 'bold', fontSize: 15, marginLeft: 8 },
    actionBtnSecondary: { flex: 1, flexDirection: 'row', backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#6ee7b7', padding: 12, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    actionBtnSecondaryText: { color: '#059669', fontWeight: 'bold', fontSize: 15, marginLeft: 8 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 15 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#3f3f46' },
    searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 12 },
    searchInput: { flex: 1, fontSize: 15, color: '#18181b' },
    filterRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 20 },
    filterBtn: { paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20, backgroundColor: 'white', marginRight: 10, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 1 },
    filterBtnActive: { backgroundColor: '#18181b' },
    filterBtnText: { fontSize: 13, fontWeight: 'bold', color: '#71717a' },
    textWhite: { color: 'white' },
    inputLabel: { fontSize: 14, fontWeight: 'bold', color: '#3f3f46', marginBottom: 8, marginTop: 10 },
    emptyState: { alignItems: 'center', marginTop: 40 },
    emptyStateText: { marginTop: 10, color: '#a1a1aa', fontSize: 15 },
    studentsList: { paddingHorizontal: 20 },
    studentCardWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, marginBottom: 12 },
    studentCardContent: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 12 },
    studentAvatar: { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    studentAvatarText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
    studentName: { fontSize: 16, fontWeight: 'bold', color: '#18181b' },
    studentNo: { fontSize: 12, color: '#71717a', marginTop: 2 },
    riskBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, marginLeft: 10 },
    bgRed: { backgroundColor: '#fee2e2' },
    bgGreen: { backgroundColor: '#dcfce7' },
    riskText: { fontSize: 11, fontWeight: '900' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { backgroundColor: 'white', padding: 25, borderRadius: 20, width: '100%' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
    input: { backgroundColor: '#f4f4f5', padding: 15, borderRadius: 12, marginBottom: 15, fontSize: 16 },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end' },
    cancelBtn: { padding: 15, marginRight: 10 },
    saveBtn: { backgroundColor: '#10b981', padding: 15, borderRadius: 12, paddingHorizontal: 25 }
});
