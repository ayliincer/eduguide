import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { Auth, getAuth, initializeAuth, Persistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const { getReactNativePersistence } = FirebaseAuth as unknown as {
    getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
};

const firebaseConfig = {
    apiKey: 'AIzaSyCUXIgxoIn1KgCBWHWg1BB2M89NuUCBKMM',
    authDomain: 'edu-c370e.firebaseapp.com',
    projectId: 'edu-c370e',
    storageBucket: 'edu-c370e.firebasestorage.app',
    messagingSenderId: '1003995570028',
    appId: '1:1003995570028:web:59676f6bca27f64e879d49',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createAuth(): Auth {
    if (Platform.OS === 'web') return getAuth(app);
    try {
        return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
    } catch {
        return getAuth(app);
    }
}

export const auth = createAuth();
export const db = getFirestore(app);
export default app;
