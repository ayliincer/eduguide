const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs } = require('firebase/firestore');
const fs = require('fs');

const firebaseConfig = {
    apiKey: "AIzaSyCUXIgxoIn1KgCBWHWg1BB2M89NuUCBKMM",
    authDomain: "edu-c370e.firebaseapp.com",
    projectId: "edu-c370e",
    storageBucket: "edu-c370e.firebasestorage.app",
    messagingSenderId: "1003995570028",
    appId: "1:1003995570028:web:59676f6bca27f64e879d49"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function exportData() {
    const collections = ['users', 'classes', 'students', 'student_observations'];
    const allData = {};

    console.log("🚀 Veriler Firebase'den çekiliyor...");

    for (const colName of collections) {
        const colRef = collection(db, colName);
        const snapshot = await getDocs(colRef);
        allData[colName] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        console.log(`✅ ${colName} tablosundan ${allData[colName].length} kayıt alındı.`);
    }

    fs.writeFileSync('firebase_data.json', JSON.stringify(allData, null, 2));
    console.log("\n⭐ İşlem tamam! 'firebase_data.json' dosyası oluşturuldu.");
    process.exit();
}

exportData().catch(console.error);