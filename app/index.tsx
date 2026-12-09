import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../utils/firebaseConfig';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const router = useRouter();

    const [loading, setLoading] = useState(false);
    const [showOtpModal, setShowOtpModal] = useState(false);
    const [otpCode, setOtpCode] = useState('');
    const [generatedOtp, setGeneratedOtp] = useState('');
    const [tempUser, setTempUser] = useState<any>(null);

    const generateOTP = () => {
        return Math.floor(100000 + Math.random() * 900000).toString();
    };

    const sendOtpEmail = async (email: string, code: string) => {
        const serviceId = "service_3crze6l";
        const templateId = "template_imw0lyj";
        const publicKey = "6i4kZXcFQoFD27LXg";

        try {
            const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    service_id: serviceId,
                    template_id: templateId,
                    user_id: publicKey,
                    template_params: {
                        email: email,
                        passcode: code,
                        app_name: "EduGuide PDR"
                    }
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                console.error("EmailJS Error Response:", errorData);
            }

            return response.ok;
        } catch (error) {
            console.error("Email gönderim hatası:", error);
            return false;
        }
    };

    const handleLogin = async () => {
        if (email.trim() === '' || password === '') {
            Alert.alert("Hata", "Lütfen tüm alanları doldurun.");
            return;
        }
        
        setLoading(true);
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
            const user = userCredential.user;

            if (!user.emailVerified) {
                Alert.alert(
                    "Doğrulanmamış Hesap", 
                    "Lütfen e-posta adresinize gönderilen bağlantıya tıklayarak hesabınızı doğrulayın.",
                    [{ text: "Tamam" }]
                );
                setLoading(false);
                return;
            }

            const newOtp = generateOTP();
            setGeneratedOtp(newOtp);
            setTempUser(user);
            
            const sent = await sendOtpEmail(email.trim(), newOtp);
            
            if (sent) {
                setOtpCode('');
                setShowOtpModal(true);
            } else {
                Alert.alert("Hata", "Güvenlik kodu e-posta ile gönderilemedi. Lütfen internet bağlantınızı veya EmailJS ayarlarınızı kontrol edin.");
            }
            
        } catch (error: any) {
            console.error("Giriş Hatası:", error);
            let errorMessage = "E-posta veya şifre hatalı.";
            if (error.code === 'auth/network-request-failed') {
                errorMessage = "İnternet bağlantınızı kontrol edin.";
            }
            Alert.alert("Giriş Başarısız", errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const verifyOtp = async () => {
        if (otpCode === generatedOtp) {
            const userDoc = await getDoc(doc(db, 'users', tempUser.uid));
            let userName = "Kullanıcı";
            if (userDoc.exists()) userName = userDoc.data().name || "Kullanıcı";

            await AsyncStorage.setItem('userToken', tempUser.uid);
            await AsyncStorage.setItem('userId', tempUser.uid);
            await AsyncStorage.setItem('userName', userName);

            setShowOtpModal(false);
            router.replace('/(tabs)/dashboard' as any);
        } else {
            Alert.alert("Hata", "Girdiğiniz güvenlik kodu hatalı.");
        }
    };

    const handleForgotPassword = () => {
        router.push('/reset-password');
    };

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <View style={styles.formContainer}>
                <Text style={styles.title}>EduGuide</Text>
                <Text style={styles.subtitle}>Dijital PDR Servisi - Uzman Girişi</Text>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>E-Posta</Text>
                    <TextInput 
                        style={styles.input}
                        placeholder="E-posta adresiniz"
                        autoCapitalize="none"
                        keyboardType="email-address"
                        value={email}
                        onChangeText={setEmail}
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Şifre</Text>
                    <TextInput 
                        style={styles.input}
                        placeholder="Şifreniz"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                    />
                </View>

                <TouchableOpacity style={styles.forgotPasswordBtn} onPress={handleForgotPassword}>
                    <Text style={styles.forgotPasswordText}>Şifremi Unuttum?</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.btn} onPress={handleLogin} disabled={loading}>
                    {loading ? <Text style={styles.btnText}>Giriş Yapılıyor...</Text> : <Text style={styles.btnText}>Sisteme Giriş Yap</Text>}
                </TouchableOpacity>

                <View style={styles.registerContainer}>
                    <Text style={styles.registerLabel}>Hesabınız yok mu?</Text>
                    <TouchableOpacity onPress={() => router.push('/register')}>
                        <Text style={styles.registerLink}>Hemen Kayıt Olun</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <Modal visible={showOtpModal} transparent animationType="slide">
                <View style={styles.otpOverlay}>
                    <View style={styles.otpContent}>
                        <Text style={styles.otpTitle}>Güvenlik Doğrulaması</Text>
                        <Text style={styles.otpDesc}>E-posta adresinize gönderilen 6 haneli kodu giriniz.</Text>
                        
                        <TextInput 
                            style={[styles.otpInput, { letterSpacing: 10 }]}
                            placeholder="000000"
                            keyboardType="number-pad"
                            maxLength={6}
                            value={otpCode}
                            onChangeText={setOtpCode}
                            textAlign="center"
                        />

                        <TouchableOpacity style={styles.otpVerifyBtn} onPress={verifyOtp}>
                            <Text style={styles.otpVerifyBtnText}>Doğrula ve Giriş Yap</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={{marginTop: 20}} onPress={() => setShowOtpModal(false)}>
                            <Text style={{color: '#71717a'}}>İptal Et</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f5', justifyContent: 'center' },
    formContainer: { padding: 30, backgroundColor: 'white', marginHorizontal: 20, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 20, elevation: 5 },
    title: { fontSize: 36, fontWeight: '900', color: '#10b981', textAlign: 'center', marginBottom: 5 },
    subtitle: { fontSize: 14, color: '#71717a', textAlign: 'center', marginBottom: 40, fontWeight: '600' },
    inputGroup: { marginBottom: 20 },
    label: { fontSize: 14, fontWeight: 'bold', color: '#3f3f46', marginBottom: 8 },
    input: { backgroundColor: '#f4f4f5', padding: 15, borderRadius: 10, fontSize: 16 },
    btn: { backgroundColor: '#18181b', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 10 },
    btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
    forgotPasswordBtn: { alignSelf: 'flex-end', marginBottom: 20, marginTop: -10 },
    forgotPasswordText: { color: '#10b981', fontSize: 13, fontWeight: '600' },
    registerContainer: { flexDirection: 'row', justifyContent: 'center', marginTop: 25 },
    registerLabel: { color: '#71717a', marginRight: 5 },
    registerLink: { color: '#10b981', fontWeight: 'bold' },
    
    otpOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
    otpContent: { backgroundColor: 'white', padding: 30, borderRadius: 25, width: '85%', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 15, elevation: 10 },
    otpTitle: { fontSize: 22, fontWeight: 'bold', color: '#18181b', marginBottom: 10 },
    otpDesc: { fontSize: 14, color: '#71717a', textAlign: 'center', marginBottom: 25 },
    otpInput: { backgroundColor: '#f4f4f5', width: '100%', padding: 15, borderRadius: 15, fontSize: 24, fontWeight: 'bold', color: '#10b981', marginBottom: 20 },
    otpVerifyBtn: { backgroundColor: '#10b981', width: '100%', padding: 18, borderRadius: 15, alignItems: 'center' },
    otpVerifyBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
