const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./db');
const path = require('path');

const app = express();
const PORT = 3001; // Backend runs on 3001, Frontend on 3000 (usually)

app.use(cors());
app.use(bodyParser.json());

// --- AUTH ENDPOINTS ---

// Login
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [rows] = await db.execute('SELECT * FROM users WHERE username = ? AND password = ?', [username, password]);
        if (rows.length > 0) {
            const user = rows[0];
            // Don't send password back
            const { password, ...userWithoutPass } = user;
            res.json({ success: true, user: userWithoutPass });
        } else {
            res.status(401).json({ success: false, message: 'Geçersiz kullanıcı adı veya şifre' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Sunucu hatası' });
    }
});

// Register (Simplified)
app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        // Check if exists
        const [exists] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
        if (exists.length > 0) {
            return res.status(400).json({ success: false, message: 'Kullanıcı adı zaten alınmış.' });
        }

        await db.execute('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, password, 'student']);
        res.json({ success: true, message: 'Kayıt başarılı! Giriş yapabilirsiniz.' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Kayıt başarısız.' });
    }
});

// --- ADMIN ENDPOINTS ---

// List Users
app.get('/api/admin/users', async (req, res) => {
    try {
        const [users] = await db.execute('SELECT id, username, role, credits, xp, created_at FROM users ORDER BY created_at DESC');
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Credits
app.post('/api/admin/credits', async (req, res) => {
    const { userId, amount } = req.body;
    try {
        await db.execute('UPDATE users SET credits = credits + ? WHERE id = ?', [amount, userId]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- TASK ENDPOINTS ---

// Get All Tasks
app.get('/api/tasks', async (req, res) => {
    try {
        const [tasks] = await db.execute('SELECT * FROM tasks WHERE is_active = TRUE');
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create Task
app.post('/api/tasks', async (req, res) => {
    const { description, targetCount, reward } = req.body;
    try {
        await db.execute('INSERT INTO tasks (description, target_count, reward_credits) VALUES (?, ?, ?)', [description, targetCount, reward]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Complete Task (Mock - in real app would verify logic)
app.post('/api/tasks/complete', async (req, res) => {
    const { userId, taskId, reward } = req.body;
    try {
        // Here we ideally check if already completed today. For now, just give credits.
        await db.execute('UPDATE users SET credits = credits + ? WHERE id = ?', [reward, userId]);
        res.json({ success: true, message: `${reward} Kredi eklendi!` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Backend Server running on http://localhost:${PORT}`);
});
