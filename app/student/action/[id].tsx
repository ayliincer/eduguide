import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function StudentActionScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>{'<'} İptal</Text>
                </TouchableOpacity>
                <Text style={styles.title}>İşlem Seçimi</Text>
            </View>

            <View style={styles.studentInfoBox}>
                <View style={styles.avatar}><Text style={styles.avatarText}>AY</Text></View>
                <Text style={styles.studentName}>Ali Yılmaz</Text>
                <Text style={styles.studentNo}>10/B | No: 105</Text>
            </View>

            <Text style={styles.sectionTitle}>Ne yapmak istersiniz?</Text>

            <TouchableOpacity style={styles.actionBtn} onPress={() => alert('PDF veya Görsel formatında tarama raporu yükleme ekranı açılıyor...')}>
                <View style={[styles.iconBox, {backgroundColor: '#dbeafe'}]}><Text style={styles.icon}>📄</Text></View>
                <View>
                    <Text style={styles.btnTitle}>Bireysel Tarama Raporu / Testi Ekranı</Text>
                    <Text style={styles.btnSub}>Öğrenciye ait PDF/Görsel formatındaki raporları yükleyin veya görüntüleyin.</Text>
                </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/results')}>
                <View style={[styles.iconBox, {backgroundColor: '#dcfce7'}]}><Text style={styles.icon}>📊</Text></View>
                <View>
                    <Text style={styles.btnTitle}>Sınıf Sosyometri Raporu</Text>
                    <Text style={styles.btnSub}>Sınıfın genel durumunu gösteren PNG / Grafik ve Excel analiz ekranı.</Text>
                </View>
            </TouchableOpacity>

        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f5', padding: 20 },
    header: { marginTop: 50, marginBottom: 30, flexDirection: 'row', alignItems: 'center' },
    backBtn: { paddingVertical: 8, paddingHorizontal: 12, marginRight: 15, backgroundColor: '#e4e4e7', borderRadius: 8 },
    backBtnText: { color: '#18181b', fontWeight: 'bold' },
    title: { fontSize: 24, fontWeight: '900', color: '#18181b' },
    studentInfoBox: { alignItems: 'center', backgroundColor: 'white', padding: 30, borderRadius: 20, marginBottom: 30, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
    avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#3b82f6', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
    avatarText: { color: 'white', fontSize: 24, fontWeight: 'bold' },
    studentName: { fontSize: 20, fontWeight: 'bold', color: '#18181b' },
    studentNo: { fontSize: 14, color: '#71717a', marginTop: 5 },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#71717a', marginBottom: 15, marginLeft: 5 },
    actionBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', padding: 20, borderRadius: 16, marginBottom: 15, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 5, elevation: 1 },
    iconBox: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    icon: { fontSize: 24 },
    btnTitle: { fontSize: 16, fontWeight: 'bold', color: '#18181b', marginBottom: 3 },
    btnSub: { fontSize: 13, color: '#71717a', width: '90%' }
});
