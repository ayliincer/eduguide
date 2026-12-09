const express = require('express');
const router = express.Router();
const multer = require('multer');
const sociometryService = require('../services/sociometry');

const Tesseract = require('tesseract.js');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.post('/upload', upload.single('testImage'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Lütfen bir resim yükleyin.' });
        }

        console.log('OCR işlemi başlatılıyor...');
        
        const { data: { text } } = await Tesseract.recognize(
            req.file.buffer,
            'tur',
            { 
                logger: m => console.log(m)
            }
        );

        console.log('OCR Tamamlandı:', text);

        res.json({
            message: 'Metin başarıyla okundu.',
            text: text,
            imageSize: req.file.size
        });
    } catch (error) {
        console.error('OCR Hatası:', error);
        res.status(500).json({ error: 'Resim üzerindeki yazılar okunamadı.' });
    }
});

module.exports = router;
