const { Pool } = require('pg');
require('dotenv').config();

// ดึงค่าการตั้งค่าจากไฟล์ .env
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  // ตั้งค่า Pool เสริมเพื่อประสิทธิภาพ
  max: 20, // จำนวนคิวเชื่อมต่อสูงสุดที่เปิดพร้อมกันได้
  idleTimeoutMillis: 30000, // ปิดคิวที่ไม่ได้ใช้งานภายใน 30 วินาที
  connectionTimeoutMillis: 2000, // ถ้ารอเชื่อมต่อนานเกิน 2 วินาทีให้ฟ้อง Error
});

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS topups (
      id SERIAL PRIMARY KEY,
      uid VARCHAR(100) NOT NULL,
      zone VARCHAR(100) NOT NULL,
      amount NUMERIC(10, 2) NOT NULL,
      card_type VARCHAR(50),
      card_last4 VARCHAR(4),
      status VARCHAR(50) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);
}

// ทดสอบเชื่อมต่อครั้งแรก
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Database connection failed:', err.stack);
  } else {
    console.log('✅ PostgreSQL Connected successfully at:', res.rows[0].now);
  }
});

module.exports = {
  pool,
  init,
};
