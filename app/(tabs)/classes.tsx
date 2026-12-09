import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../../utils/firebaseConfig';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function ClassesScreen() {
    const router = useRouter();
    const [classes, setClasses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const [modalVisible, setModalVisible] = useState(false);
    const [newClassName, setNewClassName] = useState('');

    const loadClasses = async () => {
        setLoading(true);
        try {
            const userId = await AsyncStorage.getItem('userId');
            if (userId) {
                const classesRef = collection(db, 'classes');
                const q = query(classesRef, where('user_id', '==', userId));
                const querySnapshot = await getDocs(q);
                
                const loadedClasses: any[] = [];
                querySnapshot.forEach((doc) => {
                    loadedClasses.push({
                        id: doc.id,
                        ...doc.data()
                    });
                });

                setClasses(loadedClasses);
            }
        } catch (error: any) {
            console.error("Sınıflar yüklenemedi:", error);
            Alert.alert("Hata", "Sınıflar yüklenirken bir sorun oluştu.");
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadClasses();
        }, [])
    );

    const handleAddClass = async () => {
        if (!newClassName) {
            Alert.alert("Hata", "Lütfen sınıf adını girin.");
            return;
        }
        try {
            const userId = await AsyncStorage.getItem('userId');
            if (!userId) return;

            await addDoc(collection(db, 'classes'), {
                user_id: userId,
                grade_and_section: newClassName,
                school_year: '2026-2027',
                created_at: new Date().toISOString()
            });

            setNewClassName('');
            setModalVisible(false);
            loadClasses();
            Alert.alert("Başarılı", "Sınıf başarıyla eklendi.");
            
        } catch (error: any) {
            Alert.alert('Hata', 'Sınıf eklenemedi: ' + error.message);
        }
    };

    if (loading) {
        return (
            <View style={[styles.mainContainer, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#10b981" />
            </View>
        );
    }

    return (
        <View style={styles.mainContainer}>
            <LinearGradient colors={['#f8fafc', '#f1f5f9']} style={StyleSheet.absoluteFillObject} />
            
            <View style={styles.header}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Danışmanlık Sınıflarım</Text>
                    <Text style={styles.subtitle}>Toplam {classes.length} aktif sınıf dosyası</Text>
                </View>
                <TouchableOpacity style={styles.addBtnHeader} onPress={() => setModalVisible(true)}>
                    <Ionicons name="add-circle" size={44} color="#10b981" />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
                {classes.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="folder-open-outline" size={80} color="#cbd5e1" />
                        <Text style={styles.emptyText}>Henüz bir sınıf eklenmemiş.</Text>
                        <TouchableOpacity style={styles.emptyAddBtn} onPress={() => setModalVisible(true)}>
                            <Text style={styles.emptyAddBtnText}>İlk Sınıfı Oluştur</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={styles.gridContainer}>
                        {classes.map((c, index) => (
                            <TouchableOpacity 
                                key={c.id} 
                                style={styles.classCard}
                                onPress={() => router.push({ pathname: '/class/[id]', params: { id: c.id, className: c.grade_and_section }})}
                            >
                                <View style={[styles.cardAccent, { backgroundColor: index % 3 === 0 ? '#3b82f6' : index % 3 === 1 ? '#10b981' : '#f59e0b' }]} />
                                <View style={styles.cardContent}>
                                    <View style={styles.cardHeader}>
                                        <Text style={styles.folderName}>{c.grade_and_section}</Text>
                                        <Ionicons name="chevron-forward" size={18} color="#a1a1aa" />
                                    </View>
                                    <View style={styles.cardFooter}>
                                        <View style={styles.statTag}>
                                            <Ionicons name="people" size={14} color="#71717a" />
                                            <Text style={styles.statText}>Sınıf Dosyası</Text>
                                        </View>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
                <View style={{ height: 100 }} />
            </ScrollView>

            <Modal visible={modalVisible} transparent={true} animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Yeni Sınıf Ekle</Text>
                        <Text style={styles.modalLabel}>Sınıf / Şube Adı</Text>
                        <TextInput 
                            style={styles.modalInput} 
                            placeholder="Örn: 9/A, 12-B Fen..."
                            value={newClassName}
                            onChangeText={setNewClassName}
                            autoFocus
                        />
                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setModalVisible(false)}>
                                <Text style={styles.modalBtnCancelText}>İptal</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.modalBtnSave} onPress={handleAddClass}>
                                <Text style={styles.modalBtnSaveText}>Sınıfı Oluştur</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: '#f8fafc' },
    header: { paddingTop: 60, paddingHorizontal: 20, paddingBottom: 25, backgroundColor: 'white', flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 15, elevation: 5, zIndex: 10 },
    title: { fontSize: 24, fontWeight: '900', color: '#1e293b', letterSpacing: -0.5 },
    subtitle: { fontSize: 13, color: '#64748b', marginTop: 4, fontWeight: '600' },
    addBtnHeader: { padding: 5, marginLeft: 10 },
    listContainer: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
    gridContainer: { flexDirection: 'column' },
    classCard: { backgroundColor: 'white', borderRadius: 20, marginBottom: 16, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2, flexDirection: 'row' },
    cardAccent: { width: 6, height: '100%' },
    cardContent: { flex: 1, padding: 20 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    folderName: { fontSize: 20, fontWeight: '800', color: '#1e293b' },
    cardFooter: { flexDirection: 'row', alignItems: 'center' },
    statTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
    statText: { fontSize: 12, color: '#64748b', fontWeight: '700', marginLeft: 5 },
    emptyState: { alignItems: 'center', marginTop: 100 },
    emptyText: { fontSize: 16, color: '#94a3b8', marginTop: 20, fontWeight: '600' },
    emptyAddBtn: { marginTop: 20, backgroundColor: '#10b981', paddingHorizontal: 25, paddingVertical: 12, borderRadius: 15 },
    emptyAddBtnText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { backgroundColor: 'white', width: '85%', padding: 30, borderRadius: 25, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20, elevation: 10 },
    modalTitle: { fontSize: 22, fontWeight: '900', color: '#1e293b', marginBottom: 5 },
    modalLabel: { fontSize: 14, fontWeight: 'bold', color: '#64748b', marginBottom: 10, marginTop: 15 },
    modalInput: { backgroundColor: '#f1f5f9', padding: 18, borderRadius: 15, fontSize: 16, color: '#1e293b', fontWeight: '600' },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 25 },
    modalBtnCancel: { padding: 15, marginRight: 10 },
    modalBtnCancelText: { color: '#94a3b8', fontWeight: 'bold', fontSize: 15 },
    modalBtnSave: { backgroundColor: '#10b981', paddingVertical: 15, paddingHorizontal: 25, borderRadius: 15, shadowColor: '#10b981', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
    modalBtnSaveText: { color: 'white', fontWeight: 'bold', fontSize: 15 }
});
