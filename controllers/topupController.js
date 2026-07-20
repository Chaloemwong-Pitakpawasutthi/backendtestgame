const db = require('../config/db');
const crypto = require('crypto'); // ใช้สำหรับสุ่มสร้าง ID ของ Transaction

function normalizeCardNumber(cardNumber) {
  return String(cardNumber).replace(/\D/g, '');
}

function isValidLuhn(cardNumber) {
  const digits = normalizeCardNumber(cardNumber).split('').reverse().map(Number);
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    let digit = digits[i];
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

function isExpired(month, year) {
  const expiryMonth = Number(month);
  const expiryYear = Number(year);
  if (!expiryMonth || !expiryYear || expiryMonth < 1 || expiryMonth > 12) return true;

  const now = new Date();
  const cardExpiry = new Date(expiryYear, expiryMonth - 1, 1);
  cardExpiry.setMonth(cardExpiry.getMonth() + 1);
  return cardExpiry <= now;
}

async function createTopup(req, res) {
  try {
    const { uid, zone, gameId, packageId, cardNumber, expiryMonth, expiryYear, cvv, customerEmail } = req.body;

    // 1. ตรวจสอบข้อมูลที่จำเป็นต้องส่งมา
    if (!uid || !gameId || !packageId || !cardNumber || !expiryMonth || !expiryYear || !cvv || !customerEmail) {
      return res.status(400).json({ error: 'Missing required fields.' });
    }

    // 2. ตรวจสอบความถูกต้องของบัตรเครดิต (Validation)
    const normalizedCard = normalizeCardNumber(cardNumber);
    if (normalizedCard.length < 12 || normalizedCard.length > 19 || !isValidLuhn(normalizedCard)) {
      return res.status(400).json({ error: 'Invalid card number.' });
    }
    if (!/^[0-9]{3,4}$/.test(String(cvv))) {
      return res.status(400).json({ error: 'Invalid CVV.' });
    }
    if (isExpired(expiryMonth, expiryYear)) {
      return res.status(400).json({ error: 'Card is expired.' });
    }

    // 3. ดึงข้อมูลราคาจากตาราง packages มาบันทึก (ป้องกันการปลอมแปลงราคาจากหน้าบ้าน)
    const packageQuery = 'SELECT price, currency FROM packages WHERE id = $1 AND game_id = $2 AND is_active = true;';
    const packageResult = await db.pool.query(packageQuery, [packageId, gameId]);
    
    if (packageResult.rows.length === 0) {
      return res.status(404).json({ error: 'Package not found or inactive.' });
    }
    
    const { price, currency } = packageResult.rows[0];

    // 4. เตรียมข้อมูลลงตาราง transactions
    const transactionId = 'TXN-' + crypto.randomBytes(8).toString('hex').toUpperCase(); // สุ่มไอดี เช่น TXN-A1B2C3D4
    const paymentStatus = 'completed'; // สมมติว่าผ่านฉลุย
    const topupStatus = 'completed';

    const insertQuery = `
      INSERT INTO transactions (id, game_id, package_id, game_uid, game_zone, amount, currency, customer_email, payment_status, topup_status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, created_at;
    `;

    const result = await db.pool.query(insertQuery, [
      transactionId, gameId, packageId, uid, zone || null, price, currency, customerEmail, paymentStatus, topupStatus
    ]);
    
    const txn = result.rows[0];

    return res.status(201).json({
      message: 'Top-up completed successfully.',
      transaction: {
        id: txn.id,
        uid,
        zone,
        amount: price,
        currency,
        customerEmail,
        paymentStatus,
        createdAt: txn.created_at
      }
    });

  } catch (error) {
    console.error('Top-up error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

async function getTopups(req, res) {
  try {
    // เปลี่ยนมาดึงข้อมูลจากตาราง transactions ที่มีอยู่จริง
    const result = await db.pool.query('SELECT id, game_id, package_id, game_uid, amount, currency, payment_status, created_at FROM transactions ORDER BY created_at DESC LIMIT 50;');
    return res.json({ topups: result.rows });
  } catch (error) {
    console.error('Get topups error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

module.exports = {
  createTopup,
  getTopups,
};