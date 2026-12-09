import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, ActivityIndicator, Image, Animated } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../../utils/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';

export default function ProfileScreen() {
    const router = useRouter();

    const [classes, setClasses] = useState<any[]>([]);
    const [stats, setStats] = useState({ totalStudents: 0, totalForms: 0 });
    const [recentActivities, setRecentActivities] = useState<any[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [newClassName, setNewClassName] = useState('');
    const [loading, setLoading] = useState(true);
    const [userData, setUserData] = useState<any>({});
    const [profileImage, setProfileImage] = useState<string | null>(null);

    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(fadeAnim, { toValue: 1, duration: 6000, useNativeDriver: true }),
                Animated.timing(fadeAnim, { toValue: 0, duration: 6000, useNativeDriver: true })
            ])
        ).start();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const name = await AsyncStorage.getItem('userName');
            const email = await AsyncStorage.getItem('userEmail');
            const role = await AsyncStorage.getItem('userRole');
            const userId = await AsyncStorage.getItem('userId');
            const savedImage = await AsyncStorage.getItem('profileImage');
            
            if (savedImage) setProfileImage(savedImage);
            setUserData({ name, email, role, userId });

            if (userId) {
                const { doc, getDoc } = await import('firebase/firestore');
                const userDoc = await getDoc(doc(db, 'users', userId));
                if (userDoc.exists()) {
                    const data = userDoc.data();
                    setUserData((prev: any) => ({ ...prev, ...data }));
                    if (data.profileImage) setProfileImage(data.profileImage);
                }

                const qClasses = query(collection(db, 'classes'), where('user_id', '==', userId));
                const classSnap = await getDocs(qClasses);
                const userClasses: any[] = [];
                classSnap.forEach(d => userClasses.push({ id: d.id, ...d.data() }));

                let totalStudentsCount = 0;

                const classPromises = userClasses.map(async (c) => {
                    const qStudents = query(collection(db, 'students'), where('class_id', '==', c.id));
                    const studentSnap = await getDocs(qStudents);
                    const count = studentSnap.docs.length;
                    totalStudentsCount += count;
                    return {
                        id: c.id,
                        name: c.grade_and_section,
                        studentCount: count
                    };
                });
                
                const classesWithCounts = await Promise.all(classPromises);
                classesWithCounts.sort((a,b) => a.name.localeCompare(b.name));
                setClasses(classesWithCounts);

                const qForms = query(collection(db, 'student_observations'), where('user_id', '==', userId));
                const formSnap = await getDocs(qForms);
                const formsData = formSnap.docs.map(d => ({id: d.id, ...d.data()}));
                
                formsData.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
                
                setStats({
                    totalStudents: totalStudentsCount,
                    totalForms: formsData.length
                });

                setRecentActivities(formsData.slice(0, 5));
            }
        } catch (error) {
            console.error("Veri yüklenemedi:", error);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const removeImage = async () => {
        setProfileImage(null);
        await AsyncStorage.removeItem('profileImage');
        try {
            const userId = await AsyncStorage.getItem('userId');
            if (userId) {
                const { doc, updateDoc, deleteField } = await import('firebase/firestore');
                await updateDoc(doc(db, 'users', userId), {
                    profileImage: deleteField()
                });
                Alert.alert("Başarılı", "Profil fotoğrafı kaldırıldı.");
            }
        } catch (error) {
            console.error("Fotoğraf silinemedi:", error);
        }
    };

    const handleProfileImagePress = () => {
        const options = ["Yeni Fotoğraf Seç", "Fotoğrafı Kaldır", "İptal"];
        
        Alert.alert(
            "Profil Fotoğrafı",
            "Ne yapmak istersiniz?",
            [
                { text: "Yeni Fotoğraf Seç", onPress: pickImage },
                { 
                    text: "Fotoğrafı Kaldır", 
                    onPress: removeImage,
                    style: "destructive"
                },
                { text: "İptal", style: "cancel" }
            ]
        );
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
        });

        if (!result.canceled) {
            const uri = result.assets[0].uri;
            setProfileImage(uri);
            await AsyncStorage.setItem('profileImage', uri);
            
            try {
                const userId = await AsyncStorage.getItem('userId');
                if (userId) {
                    const { doc, updateDoc } = await import('firebase/firestore');
                    await updateDoc(doc(db, 'users', userId), {
                        profileImage: uri
                    });
                }
            } catch (error) {
                console.error("Profil resmi Firestore'a kaydedilemedi:", error);
            }
        }
    };

    const handleLogout = () => {
        Alert.alert("Çıkış Yap", "Hesabınızdan çıkış yapmak istediğinize emin misiniz?", [
            { text: "İptal", style: "cancel" },
            { 
                text: "Evet, Çık", 
                onPress: async () => {
                    await AsyncStorage.removeItem('userToken');
                    await AsyncStorage.removeItem('userId');
                    await AsyncStorage.removeItem('userName');
                    await AsyncStorage.removeItem('userEmail');
                    await AsyncStorage.removeItem('userRole');
                    
                    try {
                        const { getAuth, signOut } = await import('firebase/auth');
                        const auth = getAuth();
                        await signOut(auth);
                    } catch (error) {
                        console.error('Firebase cikis hatasi:', error);
                    }

                    if (router.dismissAll) router.dismissAll();
                    router.replace('/' as any);
                } 
            }
        ]);
    };

    const handleAddClass = async () => {
        if (!newClassName) {
            Alert.alert("Hata", "Lütfen sınıf adını girin.");
            return;
        }
        try {
            await addDoc(collection(db, 'classes'), {
                user_id: userData.userId,
                grade_and_section: newClassName,
                school_year: '2025-2026',
                created_at: new Date().toISOString()
            });
            setNewClassName('');
            setModalVisible(false);
            loadData();
        } catch (error: any) {
            Alert.alert('Hata', error.message || 'Sınıf eklenemedi.');
        }
    };

    const formatTimeAgo = (dateString: string) => {
        if (!dateString) return '';
        const now = new Date();
        const past = new Date(dateString);
        const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);
        
        if (diffInSeconds < 60) return 'Az önce';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} dakika önce`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} saat önce`;
        return `${Math.floor(diffInSeconds / 86400)} gün önce`;
    };

    return (
        <View style={styles.mainContainer}>
            <LinearGradient colors={['#e0c3fc', '#8ec5fc']} style={StyleSheet.absoluteFillObject} />
            <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: fadeAnim }]}>
                <LinearGradient colors={['#a18cd1', '#fbc2eb']} style={StyleSheet.absoluteFillObject} />
            </Animated.View>

            <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <Text style={styles.title}>Danışman Profili</Text>
                </View>

                <View style={styles.profileCard}>
                    <View style={styles.profileHeader}>
                        <TouchableOpacity onPress={handleProfileImagePress} style={styles.avatar}>
                            {profileImage ? (
                                <Image source={{ uri: profileImage }} style={styles.avatarImage} />
                            ) : (
                                <Text style={styles.avatarText}>{userData.name ? userData.name.substring(0,2).toUpperCase() : 'ME'}</Text>
                            )}
                            <View style={styles.cameraIconBadge}>
                                <Ionicons name="camera" size={14} color="white" />
                            </View>
                        </TouchableOpacity>
                        <View style={styles.profileInfo}>
                            <Text style={styles.name}>{userData.name || 'Yükleniyor...'}</Text>
                            <Text style={styles.role}>
                                <Ionicons name="shield-checkmark" size={14} color="#10b981" /> {userData.role === 'COUNSELOR' ? 'Psikolojik Danışman' : (userData.role || 'Uzman')}
                            </Text>
                            <Text style={styles.email}>{userData.email}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.statsContainer}>
                    <View style={styles.statCard}>
                        <View style={[styles.statIconBox, { backgroundColor: '#dcfce7' }]}>
                            <Ionicons name="people" size={24} color="#10b981" />
                        </View>
                        <Text style={styles.statNumber}>{stats.totalStudents}</Text>
                        <Text style={styles.statLabel}>Öğrenci</Text>
                    </View>
                    <View style={styles.statCard}>
                        <View style={[styles.statIconBox, { backgroundColor: '#e0e7ff' }]}>
                            <Ionicons name="school" size={24} color="#6366f1" />
                        </View>
                        <Text style={styles.statNumber}>{classes.length}</Text>
                        <Text style={styles.statLabel}>Sınıf</Text>
                    </View>
                    <View style={styles.statCard}>
                        <View style={[styles.statIconBox, { backgroundColor: '#fef3c7' }]}>
                            <Ionicons name="scan" size={24} color="#f59e0b" />
                        </View>
                        <Text style={styles.statNumber}>{stats.totalForms}</Text>
                        <Text style={styles.statLabel}>Tarama</Text>
                    </View>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Sorumlu Olduğu Sınıflar</Text>
                    <TouchableOpacity onPress={() => setModalVisible(true)} style={styles.addBtn}>
                        <Ionicons name="add" size={18} color="white" />
                        <Text style={styles.addBtnText}>Yeni</Text>
                    </TouchableOpacity>
                </View>
                
                <View style={styles.cardBox}>
                    {classes.length === 0 ? (
                        <Text style={styles.emptyText}>Henüz bir sınıf eklenmemiş.</Text>
                    ) : (
                        classes.map((c, index) => (
                            <View key={c.id} style={[styles.listRow, index === classes.length - 1 && { borderBottomWidth: 0 }]}>
                                <TouchableOpacity 
                                    style={styles.rowContent}
                                    onPress={() => router.push({ pathname: '/class/[id]', params: { id: c.id, className: c.name }})}
                                >
                                    <View style={styles.folderIconBox}>
                                        <Ionicons name="folder-open" size={20} color="#3b82f6" />
                                    </View>
                                    <View>
                                        <Text style={styles.folderName}>{c.name}</Text>
                                        <Text style={styles.folderSubtext}>{c.studentCount} Öğrenci</Text>
                                    </View>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={styles.deleteBtn}
                                    onPress={() => {
                                        Alert.alert("Sınıfı Sil", `${c.name} sınıfını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`, [
                                            { text: "İptal", style: "cancel" },
                                            { 
                                                text: "Sil", 
                                                style: "destructive", 
                                                onPress: async () => {
                                                    try {
                                                        const { doc, deleteDoc } = await import('firebase/firestore');
                                                        await deleteDoc(doc(db, 'classes', c.id));
                                                        setClasses(classes.filter(cls => cls.id !== c.id));
                                                        Alert.alert("Başarılı", "Sınıf silindi.");
                                                    } catch (error) {
                                                        Alert.alert("Hata", "Sınıf silinirken bir sorun oluştu.");
                                                    }
                                                } 
                                            }
                                        ]);
                                    }}
                                >
                                    <Ionicons name="trash-outline" size={20} color="#ef4444" />
                                </TouchableOpacity>
                            </View>
                        ))
                    )}
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Son Aktiviteler</Text>
                </View>
                
                <View style={styles.cardBox}>
                    {recentActivities.length === 0 ? (
                        <Text style={styles.emptyText}>Henüz bir tarama işlemi yapılmamış.</Text>
                    ) : (
                        recentActivities.map((act, index) => (
                            <View key={act.id} style={[styles.listRow, index === recentActivities.length - 1 && { borderBottomWidth: 0 }]}>
                                <View style={styles.activityIconBox}>
                                    <Ionicons name="document-text" size={20} color="#10b981" />
                                </View>
                                <View style={styles.activityContent}>
                                    <Text style={styles.activityTitle} numberOfLines={1}>
                                        <Text style={{fontWeight: 'bold'}}>{act.student_name}</Text>
                                    </Text>
                                    <Text style={styles.activityDesc} numberOfLines={1}>{act.form_name}</Text>
                                </View>
                                <Text style={styles.activityTime}>{formatTimeAgo(act.created_at)}</Text>
                            </View>
                        ))
                    )}
                </View>

                <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                    <Ionicons name="log-out-outline" size={20} color="#ef4444" style={{marginRight: 8}} />
                    <Text style={styles.logoutBtnText}>Sistemden Çıkış Yap</Text>
                </TouchableOpacity>

                <Modal visible={modalVisible} transparent animationType="slide">
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <Text style={styles.modalTitle}>Yeni Sınıf Ekle</Text>
                            <TextInput 
                                style={styles.input} 
                                placeholder="Sınıf Adı (örn: 11/C Sınıfı)" 
                                value={newClassName}
                                onChangeText={setNewClassName}
                            />
                            <View style={styles.modalActions}>
                                <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                                    <Text style={styles.cancelBtnText}>İptal</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.saveBtn} onPress={handleAddClass}>
                                    <Text style={styles.saveBtnText}>Kaydet</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    mainContainer: { flex: 1 },
    container: { flex: 1, padding: 20 },
    header: { marginTop: 50, marginBottom: 20 },
    title: { fontSize: 32, fontWeight: '900', color: '#18181b', letterSpacing: -1, textShadowColor: 'rgba(255, 255, 255, 0.7)', textShadowOffset: {width: 0, height: 1}, textShadowRadius: 5 },
    
    profileCard: { backgroundColor: 'rgba(255, 255, 255, 0.85)', padding: 20, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 15, elevation: 5, marginBottom: 20 },
    profileHeader: { flexDirection: 'row', alignItems: 'center' },
    avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#10b981', justifyContent: 'center', alignItems: 'center', marginRight: 15, shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 8, elevation: 5 },
    avatarText: { color: 'white', fontSize: 24, fontWeight: 'bold' },
    avatarImage: { width: 76, height: 76, borderRadius: 38 },
    cameraIconBadge: { position: 'absolute', bottom: -5, right: -5, backgroundColor: '#3b82f6', borderRadius: 12, padding: 4, borderWidth: 2, borderColor: 'white' },
    profileInfo: { flex: 1 },
    name: { fontSize: 20, fontWeight: 'bold', color: '#18181b', marginBottom: 4 },
    role: { fontSize: 14, color: '#10b981', fontWeight: 'bold', marginBottom: 4 },
    email: { fontSize: 13, color: '#52525b' },
    
    statsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
    statCard: { backgroundColor: 'rgba(255, 255, 255, 0.85)', flex: 1, padding: 15, borderRadius: 20, alignItems: 'center', marginHorizontal: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
    statIconBox: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
    statNumber: { fontSize: 22, fontWeight: '900', color: '#18181b' },
    statLabel: { fontSize: 12, color: '#71717a', fontWeight: '600', marginTop: 2 },
    
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingHorizontal: 5 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#3f3f46', textShadowColor: 'rgba(255, 255, 255, 0.8)', textShadowOffset: {width: 0, height: 1}, textShadowRadius: 3 },
    addBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#3b82f6', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, shadowColor: '#3b82f6', shadowOpacity: 0.3, shadowRadius: 5, elevation: 3 },
    addBtnText: { color: 'white', fontWeight: 'bold', fontSize: 14, marginLeft: 4 },
    
    cardBox: { backgroundColor: 'rgba(255, 255, 255, 0.85)', padding: 15, borderRadius: 20, marginBottom: 30, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
    emptyText: { color: '#a1a1aa', textAlign: 'center', padding: 10, fontStyle: 'italic' },
    
    listRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)', justifyContent: 'space-between' },
    rowContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    folderIconBox: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#eff6ff', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    folderName: { fontSize: 16, fontWeight: 'bold', color: '#27272a' },
    folderSubtext: { fontSize: 13, color: '#71717a', marginTop: 2 },
    deleteBtn: { padding: 10 },
    
    activityIconBox: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#dcfce7', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    activityContent: { flex: 1 },
    activityTitle: { fontSize: 15, color: '#27272a' },
    activityDesc: { fontSize: 13, color: '#71717a', marginTop: 2 },
    activityTime: { fontSize: 12, color: '#a1a1aa', fontWeight: '500' },
    
    logoutBtn: { flexDirection: 'row', backgroundColor: 'rgba(254, 226, 226, 0.9)', padding: 18, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 50, shadowColor: '#ef4444', shadowOpacity: 0.2, shadowRadius: 8, elevation: 3 },
    logoutBtnText: { color: '#ef4444', fontWeight: 'bold', fontSize: 16 },
    
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { backgroundColor: 'white', padding: 25, borderRadius: 20, width: '100%' },
    modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, color: '#18181b' },
    input: { backgroundColor: '#f4f4f5', padding: 15, borderRadius: 12, marginBottom: 15, fontSize: 16 },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
    cancelBtn: { padding: 15, marginRight: 10 },
    cancelBtnText: { color: '#71717a', fontWeight: 'bold', fontSize: 16 },
    saveBtn: { backgroundColor: '#10b981', padding: 15, borderRadius: 12, paddingHorizontal: 25 },
    saveBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
