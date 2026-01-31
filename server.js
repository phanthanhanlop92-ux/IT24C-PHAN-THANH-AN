/**
 * SERVER.JS - TRAVELMATE (MSQUARE REPLICA EDITION)
 * Backend: Node.js + SQLite
 */
const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
const app = express();
const port = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let db;

// Dữ liệu mẫu giả lập Shop Msquare
const standardItems = [
    { name: 'Vali TravelLink 24 inch - Black', category: 'Vali', weight: 3.5, is_shopping: 0, assigned_to: 'Bố' },
    { name: 'Túi đựng mỹ phẩm Msquare Business', category: 'Phụ kiện', weight: 0.3, is_shopping: 1, assigned_to: 'Mẹ' },
    { name: 'Gối hơi kê cổ chữ U cao cấp', category: 'Phụ kiện', weight: 0.1, is_shopping: 0, assigned_to: 'Tôi' },
    { name: 'Bao da hộ chiếu Passport Cover', category: 'Ví', weight: 0.1, is_shopping: 0, assigned_to: 'Bố' },
    { name: 'Bộ chiết mỹ phẩm Silicon (3 lọ)', category: 'Mỹ phẩm', weight: 0.2, is_shopping: 1, assigned_to: 'Mẹ' },
    { name: 'Túi hút chân không quần áo (Set 4)', category: 'Túi', weight: 0.4, is_shopping: 1, assigned_to: 'Bà' },
    { name: 'Ổ cắm điện đa năng Universal', category: 'Công nghệ', weight: 0.2, is_shopping: 0, assigned_to: 'Tôi' },
    { name: 'Dây đai an toàn Vali TSA', category: 'Phụ kiện', weight: 0.1, is_shopping: 0, assigned_to: 'Bố' }
];

async function initDB() {
    db = await open({ filename: 'travelmate.db', driver: sqlite3.Database });
    
    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE, password TEXT, name TEXT);
        CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, name TEXT, category TEXT, packed INTEGER DEFAULT 0, weight REAL DEFAULT 0.0, is_shopping INTEGER DEFAULT 0, assigned_to TEXT);
    `);
    
    // Auto tạo user admin
    const user = await db.get('SELECT * FROM users WHERE username = ?', ['admin']);
    if (!user) {
        const res = await db.run('INSERT INTO users (username, password, name) VALUES (?, ?, ?)', ['admin', '123', 'Admin']);
        const uid = res.lastID;
        for (const i of standardItems) await db.run('INSERT INTO items (user_id, name, category, weight, is_shopping, assigned_to) VALUES (?, ?, ?, ?, ?, ?)', [uid, i.name, i.category, i.weight, i.is_shopping, i.assigned_to]);
    }
    console.log("✅ Server Ready: http://localhost:3000");
}
initDB();

// API Routes (Async/Await chuẩn)
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await db.get('SELECT * FROM users WHERE username = ? AND password = ?', [username, password]);
    user ? res.json({ success: true, user }) : res.status(401).json({ success: false });
});

app.get('/api/items', async (req, res) => {
    const userId = req.headers['x-user-id'];
    if(!userId) return res.status(401).send();
    // Lấy danh sách, sắp xếp item mới lên đầu
    const items = await db.all('SELECT * FROM items WHERE user_id = ? ORDER BY id DESC', [userId]);
    res.json(items);
});

app.post('/api/items', async (req, res) => {
    const userId = req.headers['x-user-id'];
    const { name, category, weight, is_shopping, assigned_to } = req.body;
    await db.run('INSERT INTO items (user_id, name, category, weight, is_shopping, assigned_to) VALUES (?,?,?,?,?,?)', [userId, name, category, weight, is_shopping, assigned_to]);
    res.json({ success: true });
});

app.patch('/api/items/:id', async (req, res) => {
    const userId = req.headers['x-user-id'];
    const item = await db.get('SELECT packed FROM items WHERE id=? AND user_id=?', [req.params.id, userId]);
    if(item) {
        await db.run('UPDATE items SET packed = ? WHERE id = ?', [item.packed ? 0 : 1, req.params.id]);
        res.json({ success: true });
    }
});

app.delete('/api/items/:id', async (req, res) => {
    await db.run('DELETE FROM items WHERE id=? AND user_id=?', [req.params.id, req.headers['x-user-id']]);
    res.json({ success: true });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.listen(port, () => {});