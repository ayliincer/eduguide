const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { connectDB } = require('../db');

router.post('/register', async (req, res) => {
    const { name, email, password } = req.body;

    try {
        if (!name || !email || !password) return res.status(400).json({ error: 'Eksik bilgi girdiniz.' });

        const pool = await connectDB();

        const [rows] = await pool.execute('SELECT * FROM USERS WHERE email = ?', [email]);

        if (rows.length > 0) {
            return res.status(400).json({ error: 'Bu e-posta adresi zaten kullanımda.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const [result] = await pool.execute(
            'INSERT INTO USERS (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [name, email, hashedPassword, 'COUNSELOR']
        );

        res.status(201).json({ message: 'Kullanıcı başarıyla kaydedildi.', userId: result.insertId });

    } catch (error) {
        console.error("Register Error:", error);
        res.status(500).json({ error: 'Kayıt sırasında bir sunucu hatası oluştu.' });
    }
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const pool = await connectDB();
        const [rows] = await pool.execute('SELECT * FROM USERS WHERE email = ?', [email]);

        if (rows.length === 0) {
            return res.status(400).json({ error: 'E-posta veya şifre hatalı.' });
        }

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) {
            return res.status(400).json({ error: 'E-posta veya şifre hatalı.' });
        }

        const payload = {
            user: {
                id: user.user_id,
                role: user.role
            }
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '10h' });

        res.json({ token, user: { id: user.user_id, name: user.full_name, email: user.email, role: user.role } });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ error: 'Giriş sırasında sunucu hatası oluştu.' });
    }
});

module.exports = router;
