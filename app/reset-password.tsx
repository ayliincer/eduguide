import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { confirmPasswordReset, verifyPasswordResetCode, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../utils/firebaseConfig';

export default function ResetPasswordScreen() {
    const router = useRouter();
    const { oobCode } = useLocalSearchParams<{ oobCode: string }>();
    
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [verifying, setVerifying] = useState(!!oobCode);
    const [email, setEmail] = useState('');
    const [requestEmail, setRequestEmail] = useState('');

    useEffect(() => {
        if (oobCode) {
            handleVerifyCode();
        }
    }, [oobCode]);

    const handleVerifyCode = async () => {
        try {
            const userEmail = await verifyPasswordResetCode(auth, oobCode!);
            setEmail(userEmail);
        } catch (error: any) {
            Alert.alert("Hata", "Geçersiz veya süresi dolmuş şifre sıfırlama bağlantısı.");
            router.replace('/');
        } finally {
            setVerifying(false);
        }
    };

    const handleSendResetEmail = async () => {
        if (!requestEmail.trim()) {
            Alert.alert("Hata", "Lütfen e-posta adresinizi girin.");
            return;
        }

        setLoading(true);
        try {
            await sendPasswordResetEmail(auth, requestEmail.trim());
            Alert.alert(
                "✅ E-posta Gönderildi",
                "Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Lütfen gelen kutunuzu (ve spam klasörünü) kontrol edin.",
                [{ text: "Tamam", onPress: () => router.replace('/') }]
            );
        } catch (error: any) {
            console.error("Şifre sıfırlama hatası:", error);
            Alert.alert("Hata", "E-posta gönderilemedi. Bilgilerinizi kontrol edin.");
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async () => {
        if (!newPassword || !confirmPassword) {
            Alert.alert("Hata", "Lütfen tüm alanları doldurun.");
            return;
        }

        if (newPassword.length < 6) {
            Alert.alert("Hata", "Şifre en az 6 karakter olmalıdır.");
            return;
        }

        if (newPassword !== confirmPassword) {
            Alert.alert("Hata", "Şifreler uyuşmuyor.");
            return;
        }

        if (!oobCode) {
            Alert.alert("Hata", "Geçersiz işlem. Lütfen e-postanızdaki bağlantıya tıklayın.");
            return;
        }

        setLoading(true);
        try {
            await confirmPasswordReset(auth, oobCode, newPassword);

            Alert.alert(
                "✅ Başarılı", 
                "Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz.",
                [{ text: "Tamam", onPress: () => router.replace('/') }]
            );
        } catch (error: any) {
            Alert.alert("Hata", "Şifre sıfırlanırken bir hata oluştu: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (verifying) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#10b981" />
                <Text style={styles.loadingText}>Doğrulanıyor...</Text>
            </View>
        );
    }

    if (!oobCode) {
        return (
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.container}
            >
                <View style={styles.formContainer}>
                    <Text style={styles.title}>Şifremi Unuttum</Text>
                    <Text style={styles.subtitle}>E-posta adresinizi girin, size bir sıfırlama bağlantısı gönderelim.</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>E-Posta</Text>
                        <TextInput 
                            style={styles.input}
                            placeholder="E-posta adresiniz"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            value={requestEmail}
                            onChangeText={setRequestEmail}
                        />
                    </View>

                    <TouchableOpacity style={styles.btn} onPress={handleSendResetEmail} disabled={loading}>
                        {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Sıfırlama Bağlantısı Gönder</Text>}
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.backBtn} onPress={() => router.replace('/')}>
                        <Text style={styles.backBtnText}>Geri Dön</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        );
    }

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <View style={styles.formContainer}>
                <Text style={styles.title}>Şifre Yenileme</Text>
                {email ? <Text style={styles.subtitle}>{email} adresi için yeni şifre belirleyin.</Text> : null}

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Yeni Şifre</Text>
                    <TextInput 
                        style={styles.input}
                        placeholder="••••••••"
                        secureTextEntry
                        value={newPassword}
                        onChangeText={setNewPassword}
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Yeni Şifre (Tekrar)</Text>
                    <TextInput 
                        style={styles.input}
                        placeholder="••••••••"
                        secureTextEntry
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                    />
                </View>

                <TouchableOpacity style={styles.btn} onPress={handleResetPassword} disabled={loading}>
                    {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Şifreyi Güncelle</Text>}
                </TouchableOpacity>

                <TouchableOpacity style={styles.backBtn} onPress={() => router.replace('/')}>
                    <Text style={styles.backBtnText}>Giriş Ekranına Dön</Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f5', justifyContent: 'center' },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4f4f5' },
    formContainer: { padding: 30, backgroundColor: 'white', marginHorizontal: 20, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 20, elevation: 5 },
    title: { fontSize: 28, fontWeight: '900', color: '#18181b', textAlign: 'center', marginBottom: 10 },
    subtitle: { fontSize: 14, color: '#71717a', textAlign: 'center', marginBottom: 30, fontWeight: '600' },
    inputGroup: { marginBottom: 20 },
    label: { fontSize: 14, fontWeight: 'bold', color: '#3f3f46', marginBottom: 8 },
    input: { backgroundColor: '#f4f4f5', padding: 15, borderRadius: 10, fontSize: 16 },
    btn: { backgroundColor: '#10b981', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 10 },
    btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
    loadingText: { marginTop: 15, color: '#71717a', fontWeight: '600' },
    backBtn: { marginTop: 20, alignItems: 'center' },
    backBtnText: { color: '#71717a', fontWeight: '600', fontSize: 14 }
});
