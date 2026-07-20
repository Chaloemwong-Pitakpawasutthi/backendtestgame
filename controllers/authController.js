const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// ลับสุดยอด: ปกติควรอ่านจากไฟล์ .env (เช่น JWT_SECRET=mysecretkey)
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_123'; 

// 1. ฟังก์ชันสมัครสมาชิก (Register)
async function register(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    // เข้ารหัสพาสเวิร์ดก่อนเซฟลง DB เพื่อความปลอดภัย
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const insertQuery = 'INSERT INTO users (email, password) VALUES ($1, $2) RETURNING id, email;';
    const result = await db.pool.query(insertQuery, [email, hashedPassword]);
    
    return res.status(201).json({
      message: 'User registered successfully.',
      user: result.rows[0]
    });
  } catch (error) {
    // ดัก Error กรณีอีเมลซ้ำกันในระบบ
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Email already exists.' });
    }
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

// 2. ฟังก์ชันเข้าสู่ระบบ (Login)
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    // ค้นหา User จาก Email
    const userQuery = 'SELECT * FROM users WHERE email = $1;';
    const result = await db.pool.query(userQuery, [email]);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // ตรวจสอบความถูกต้องของพาสเวิร์ด
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // สร้างตั๋ว JWT Token ให้กิ๊ฟติดตัวไปใช้ยืนยันตนเวลาเติมเงิน
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      'super_secret_key_123', // หรือเปลี่ยนเป็นตัวแปรระบบตามที่คุณตั้งไว้
      { expiresIn: '1d' }
    );

    return res.json({
      message: 'Login successful.',
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

module.exports = {
  register,
  login
};