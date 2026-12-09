import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, ImageBackground, Image, Animated } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../utils/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const QUOTES = [
    "Bugün bir öğrencinin hayatında fark yaratmak için harika bir gün.",
    "Dinlemek, verebileceğiniz en güzel destektir.",
    "Her çocuk keşfedilmeyi bekleyen bir yıldızdır.",
    "Rehberlik, doğru yolu göstermek değil, kendi yollarını bulmalarına fener olmaktır.",
    "Gülümsemeniz, bir öğrencinin gününü aydınlatabilir."
];

const formatDate = () => {
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', weekday: 'long' };
    return new Date().toLocaleDateString('tr-TR', options);
};

const timeAgo = (dateString: string) => {
    const now = new Date();
    const past = new Date(dateString);
    const diffMins = Math.floor((now.getTime() - past.getTime()) / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) return `${diffMins} dk önce`;
    if (diffHours < 24) return `${diffHours} saat önce`;
    if (diffDays === 1) return `Dün`;
    return `${diffDays} gün önce`;
};

export default function DashboardScreen() {
    const router = useRouter();
    const [userName, setUserName] = useState('');
    const [profilePic, setProfilePic] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    
    const [quote, setQuote] = useState(QUOTES[0]);
    const [greeting, setGreeting] = useState('');
    const [currentDate, setCurrentDate] = useState('');
    
    const [stats, setStats] = useState({
        weeklyScans: 0,
        totalHighRisk: 0,
        untestedStudents: 0,
        totalClasses: 0
    });
    
    const [recentScans, setRecentScans] = useState<any[]>([]);

    const quoteBgImage = 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?q=80&w=800&auto=format&fit=crop';

    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
        setCurrentDate(formatDate());

        const hour = new Date().getHours();
        if (hour >= 6 && hour < 12) setGreeting('Günaydın');
        else if (hour >= 12 && hour < 18) setGreeting('İyi Çalışmalar');
        else if (hour >= 18 && hour < 23) setGreeting('İyi Akşamlar');
        else setGreeting('İyi Geceler');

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
            setUserName(name ? name.split(' ')[0] : 'Uzman');
            
            const userId = await AsyncStorage.getItem('userId');
            if (userId) {
                const savedImage = await AsyncStorage.getItem('profileImage');
                if (savedImage) setProfilePic(savedImage);

                const qClasses = query(collection(db, 'classes'), where('user_id', '==', userId));
                const snapClasses = await getDocs(qClasses);
                const classCount = snapClasses.size;

                const classIds = snapClasses.docs.map(d => d.id);
                let allStudents: any[] = [];
                let highRiskCount = 0;
                
                if (classIds.length > 0) {
                    for (const cId of classIds) {
                        const qs = query(collection(db, 'students'), where('class_id', '==', cId));
                        const sSnap = await getDocs(qs);
                        sSnap.forEach(doc => {
                            const data = doc.data();
                            allStudents.push({id: doc.id, ...data});
                            if (data.risk === 'Yüksek') highRiskCount++;
                        });
                    }
                }

                const qForms = query(collection(db, 'student_observations'), where('user_id', '==', userId));
                const snapForms = await getDocs(qForms);
                
                let allForms: any[] = [];
                let weeklyCount = 0;
                const uniqueTestedStudentIds = new Set();
                const oneWeekAgo = new Date();
                oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

                snapForms.forEach(doc => {
                    const data = doc.data();
                    allForms.push({ id: doc.id, ...data });
                    uniqueTestedStudentIds.add(data.student_id);
                    if (new Date(data.created_at) >= oneWeekAgo) weeklyCount++;
                });

                const untestedCount = allStudents.length - uniqueTestedStudentIds.size;

                setStats({
                    totalClasses: classCount,
                    totalHighRisk: highRiskCount,
                    weeklyScans: weeklyCount,
                    untestedStudents: untestedCount > 0 ? untestedCount : 0
                });

                allForms.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
                setRecentScans(allForms.slice(0, 4));
            }
        } catch (error) {
            console.error("Dashboard verileri yüklenemedi", error);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    return (
        <View style={styles.mainContainer}>
            <LinearGradient colors={['#e0e7ff', '#f3e8ff', '#fdf4ff']} style={StyleSheet.absoluteFillObject} />
            <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: fadeAnim }]}>
                <LinearGradient colors={['#ede9fe', '#e0f2fe', '#ecfeff']} style={StyleSheet.absoluteFillObject} />
            </Animated.View>

            <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                
                <View style={styles.header}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.dateText}>{currentDate}</Text>
                        <Text style={styles.greetingText}>
                            {greeting}, <Text style={styles.userNameText}>{userName}</Text>
                        </Text>
                    </View>
                    <TouchableOpacity onPress={() => router.push('/(tabs)/profile')} style={styles.headerAvatar}>
                        {profilePic ? (
                            <Image source={{ uri: profilePic }} style={styles.profileImage} />
                        ) : (
                            <Ionicons name="person-circle" size={48} color="#a1a1aa" />
                        )}
                    </TouchableOpacity>
                </View>

                <ImageBackground 
                    source={{ uri: quoteBgImage }} 
                    style={styles.quoteBgContainer}
                    imageStyle={{ borderRadius: 24 }}
                >
                    <LinearGradient 
                        colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.4)']} 
                        style={StyleSheet.absoluteFillObject} 
                    />
                    <View style={styles.quoteOverlay}>
                        <View style={styles.quoteIconBg}>
                            <Ionicons name="sparkles" size={20} color="#8b5cf6" />
                        </View>
                        <Text style={styles.quoteText}>{quote}</Text>
                    </View>
                </ImageBackground>

                {loading ? (
                    <ActivityIndicator size="large" color="#8b5cf6" style={{ marginTop: 50 }} />
                ) : (
                    <>
                        <Text style={styles.sectionTitle}>Hızlı İşlemler</Text>
                        
                        <TouchableOpacity style={styles.mainActionBtn} onPress={() => router.push('/(tabs)/scanner')}>
                            <LinearGradient colors={['#4f46e5', '#3b82f6']} start={{x:0, y:0}} end={{x:1, y:1}} style={styles.mainActionGradient}>
                                <View style={styles.mainActionIconBox}>
                                    <Ionicons name="scan" size={28} color="#4f46e5" />
                                </View>
                                <View style={{marginLeft: 15, flex: 1}}>
                                    <Text style={styles.mainActionTitle}>Tarama Başlat</Text>
                                    <Text style={styles.mainActionSub}>Kamerayı aç ve optik form okut</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={24} color="rgba(255,255,255,0.5)" />
                            </LinearGradient>
                        </TouchableOpacity>

                        <View style={styles.rowActions}>
                            <TouchableOpacity style={styles.halfBtn} onPress={() => router.push('/(tabs)/classes')}>
                                <View style={[styles.iconCircle, {backgroundColor: '#dcfce7'}]}>
                                    <Ionicons name="school" size={24} color="#15803d"/>
                                </View>
                                <Text style={styles.halfBtnText}>Sınıflarım</Text>
                                <Text style={styles.halfBtnSub}>{stats.totalClasses} Kayıtlı Sınıf</Text>
                            </TouchableOpacity>
                            
                            <TouchableOpacity style={styles.halfBtn} onPress={() => router.push('/(tabs)/profile')}>
                                <View style={[styles.iconCircle, {backgroundColor: '#fef3c7'}]}>
                                    <Ionicons name="settings" size={24} color="#b45309"/>
                                </View>
                                <Text style={styles.halfBtnText}>Profilim</Text>
                                <Text style={styles.halfBtnSub}>Hesap Ayarları</Text>
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.sectionTitle}>Haftalık Performans</Text>
                        <View style={styles.awardCard}>
                            <View style={styles.awardIconBg}>
                                <Ionicons name="trophy" size={26} color="#d97706" />
                            </View>
                            <View style={{flex: 1, marginLeft: 15}}>
                                <Text style={styles.awardTitle}>Harika Gidiyorsunuz!</Text>
                                <Text style={styles.awardSub}>Bu hafta tam <Text style={{fontWeight: '900', color: '#18181b'}}>{stats.weeklyScans}</Text> adet form dijitalleştirildi.</Text>
                            </View>
                        </View>

                        <Text style={styles.sectionTitle}>Akıllı Asistan</Text>
                        <View style={styles.alertsContainer}>
                            <TouchableOpacity 
                                style={[styles.alertCard, { borderLeftColor: '#ef4444' }]}
                                onPress={() => router.push('/(tabs)/classes')}
                            >
                                <View style={[styles.alertIconBg, { backgroundColor: '#fee2e2' }]}>
                                    <Ionicons name="warning" size={20} color="#ef4444" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.alertTitle}>Kritik Takip</Text>
                                    <Text style={styles.alertDesc}>Durumu <Text style={{fontWeight: 'bold', color: '#ef4444'}}>"Yüksek Riskli"</Text> olan <Text style={{fontWeight: 'bold'}}>{stats.totalHighRisk}</Text> öğrenci bulunuyor.</Text>
                                </View>
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={[styles.alertCard, { borderLeftColor: '#8b5cf6' }]}
                                onPress={() => router.push('/(tabs)/classes')}
                            >
                                <View style={[styles.alertIconBg, { backgroundColor: '#ede9fe' }]}>
                                    <Ionicons name="document-text" size={20} color="#8b5cf6" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.alertTitle}>Eksik Veri Uyarı</Text>
                                    <Text style={styles.alertDesc}>Henüz hiçbir test veya gözlem formu olmayan <Text style={{fontWeight: 'bold', color: '#8b5cf6'}}>{stats.untestedStudents}</Text> öğrenci var.</Text>
                                </View>
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.sectionTitle}>Son İşlemler</Text>
                        <View style={styles.recentScansContainer}>
                            {recentScans.length === 0 ? (
                                <Text style={styles.emptyText}>Henüz form taranmamış.</Text>
                            ) : (
                                recentScans.map((scan, index) => (
                                    <TouchableOpacity 
                                        key={scan.id} 
                                        style={[styles.recentScanItem, index === recentScans.length - 1 && { borderBottomWidth: 0 }]}
                                        onPress={() => router.push(`/student/${scan.student_id}`)}
                                    >
                                        <View style={styles.recentScanIcon}>
                                            <Ionicons name="document-text-outline" size={18} color="#3b82f6" />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 15 }}>
                                            <Text style={styles.recentScanName}>{scan.student_name}</Text>
                                            <Text style={styles.recentScanForm}>{scan.form_name}</Text>
                                        </View>
                                        <Text style={styles.recentScanTime}>{timeAgo(scan.created_at)}</Text>
                                    </TouchableOpacity>
                                ))
                            )}
                        </View>
                    </>
                )}
                <View style={{height: 50}} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    mainContainer: { flex: 1 },
    container: { flex: 1, paddingHorizontal: 20 },
    
    header: { flexDirection: 'row', alignItems: 'center', marginTop: 55, marginBottom: 20 },
    dateText: { fontSize: 13, color: '#6366f1', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 2, letterSpacing: 1 },
    greetingText: { fontSize: 26, color: '#3f3f46', fontWeight: '500' },
    userNameText: { fontWeight: '900', color: '#18181b' },
    headerAvatar: { backgroundColor: 'white', width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 4, overflow: 'hidden' },
    profileImage: { width: '100%', height: '100%', resizeMode: 'cover' },

    quoteBgContainer: { height: 160, borderRadius: 24, overflow: 'hidden', marginBottom: 35, shadowColor: '#8b5cf6', shadowOpacity: 0.2, shadowRadius: 15, elevation: 6 },
    quoteOverlay: { flex: 1, backgroundColor: 'rgba(255,255,255,0.2)', padding: 25, justifyContent: 'center' },
    quoteIconBg: { backgroundColor: 'rgba(255,255,255,0.7)', width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
    quoteText: { fontSize: 18, color: '#1e1b4b', fontStyle: 'italic', fontWeight: '700', lineHeight: 26, textShadowColor: 'rgba(255,255,255,0.8)', textShadowOffset: {width: 0, height: 1}, textShadowRadius: 4 },

    sectionTitle: { fontSize: 18, fontWeight: '900', color: '#27272a', marginBottom: 15, marginLeft: 2 },

    mainActionBtn: { marginBottom: 15, shadowColor: '#3b82f6', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
    mainActionGradient: { flexDirection: 'row', alignItems: 'center', padding: 22, borderRadius: 24 },
    mainActionIconBox: { backgroundColor: 'white', width: 54, height: 54, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
    mainActionTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
    mainActionSub: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 },

    rowActions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 35 },
    halfBtn: { width: '48%', backgroundColor: 'rgba(255,255,255,0.9)', padding: 20, borderRadius: 24, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
    iconCircle: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
    halfBtnText: { fontSize: 17, fontWeight: '800', color: '#18181b' },
    halfBtnSub: { fontSize: 13, color: '#a1a1aa', marginTop: 4, fontWeight: '500' },

    awardCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 24, padding: 20, marginBottom: 35, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 },
    awardIconBg: { width: 58, height: 58, borderRadius: 20, backgroundColor: '#fef3c7', justifyContent: 'center', alignItems: 'center' },
    awardTitle: { fontSize: 17, fontWeight: 'bold', color: '#18181b', marginBottom: 4 },
    awardSub: { fontSize: 14, color: '#52525b', lineHeight: 20 },

    alertsContainer: { marginBottom: 35 },
    alertCard: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.9)', padding: 18, borderRadius: 20, marginBottom: 12, borderLeftWidth: 5, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 8, elevation: 2, alignItems: 'center' },
    alertIconBg: { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    alertTitle: { fontSize: 16, fontWeight: 'bold', color: '#18181b', marginBottom: 3 },
    alertDesc: { fontSize: 14, color: '#52525b', lineHeight: 20 },

    recentScansContainer: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 24, paddingHorizontal: 18, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 10, elevation: 2 },
    recentScanItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#f4f4f5' },
    recentScanIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#f0f9ff', justifyContent: 'center', alignItems: 'center' },
    recentScanName: { fontSize: 16, fontWeight: 'bold', color: '#18181b' },
    recentScanForm: { fontSize: 13, color: '#71717a', marginTop: 4 },
    recentScanTime: { fontSize: 13, color: '#a1a1aa', fontWeight: '600' },
    emptyText: { color: '#a1a1aa', textAlign: 'center', padding: 25, fontSize: 15 }
});
