import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { auth, db } from '../utils/firebaseConfig';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

export default function RegisterScreen() {
    const router = useRouter();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!name || !email || !password) {
            Alert.alert("Hata", "Lütfen formdaki tüm kutucukları eksiksiz şekilde doldurunuz.");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            Alert.alert("Geçersiz Format", "Lütfen kutucuğa doğru formatta bir e-posta adresi giriniz.");
            return;
        }

        setLoading(true);

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
            const user = userCredential.user;

            await sendEmailVerification(user);

            await setDoc(doc(db, 'users', user.uid), {
                name: name,
                email: email.trim(),
                role: 'COUNSELOR',
                created_at: new Date().toISOString()
            });

            Alert.alert(
                "Kayıt Başarılı", 
                "Hesabınız oluşturuldu ve doğrulama e-postası gönderildi. Lütfen e-postanızı kontrol edip giriş yapınız.", 
                [{ text: "Tamam", onPress: () => router.replace('/') }]
            );
        } catch (error: any) {
            console.error("Kayıt Hatası:", error);
            let errorMessage = "Kayıt sırasında bir hata oluştu.";
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = "bu e-posta adresi zaten kullanımda.";
            } else if (error.code === 'auth/weak-password') {
                errorMessage = "Şifre en az 6 karakter olmalıdır.";
            }
            Alert.alert("Kayıt Hatası", errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <Text style={styles.backBtnText}>{'<'} Geri</Text>
                    </TouchableOpacity>
                    <Text style={styles.title}>Uzman Kaydı</Text>
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Rehberlik Uzmanı Bilgileri</Text>
                    <Text style={styles.fieldDesc}>Lütfen sisteme giriş yapacağınız şahsi bilgilerinizi giriniz.</Text>
                    
                    <Text style={styles.label}>Adınız ve Soyadınız</Text>
                    <TextInput style={styles.input} placeholder="Örn: Melis Ergun" value={name} onChangeText={setName} />
                    
                    <Text style={styles.label}>E-Posta Adresiniz</Text>
                    <TextInput style={styles.input} placeholder="Örn: rehberlik@okul.com" keyboardType="email-address" value={email} onChangeText={setEmail} autoCapitalize="none" />
                    
                    <Text style={styles.label}>Sisteme Giriş Şifreniz</Text>
                    <TextInput style={styles.input} placeholder="Güçlü bir şifre belirleyin" secureTextEntry value={password} onChangeText={setPassword} />
                </View>

                <TouchableOpacity style={styles.submitBtn} onPress={handleRegister} disabled={loading}>
                    {loading ? <ActivityIndicator color="white" /> : <Text style={styles.submitBtnText}>Hesap Oluştur</Text>}
                </TouchableOpacity>

            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f5' },
    scroll: { padding: 20, paddingTop: 50, paddingBottom: 50 },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    backBtn: { paddingVertical: 8, paddingHorizontal: 12, marginRight: 15, backgroundColor: '#e4e4e7', borderRadius: 8 },
    backBtnText: { color: '#18181b', fontWeight: 'bold' },
    title: { fontSize: 28, fontWeight: '900', color: '#18181b' },
    card: { backgroundColor: 'white', padding: 20, borderRadius: 20, marginBottom: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#10b981', marginBottom: 5 },
    fieldDesc: { fontSize: 13, color: '#71717a', marginBottom: 20 },
    label: { fontSize: 13, fontWeight: '700', color: '#3f3f46', marginBottom: 6, marginLeft: 2 },
    input: { backgroundColor: '#f4f4f5', padding: 15, borderRadius: 10, fontSize: 16, marginBottom: 15 },
    submitBtn: { backgroundColor: '#18181b', padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 10 },
    submitBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
