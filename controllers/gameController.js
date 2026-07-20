const db = require('../config/db');

// 1. เพิ่มเกมใหม่
async function addGame(req, res) {
  try {
    const { name, image_url } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Game name is required.' });
    }

    const query = 'INSERT INTO games (name, image_url) VALUES ($1, $2) RETURNING *;';
    const result = await db.pool.query(query, [name, image_url || null]);

    return res.status(201).json({
      message: 'Game added successfully.',
      game: result.rows[0]
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Game name already exists.' });
    }
    console.error('Add game error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

// 2. เพิ่มแพ็คเกจเงินในเกม
async function addPackage(req, res) {
  try {
    const { game_id, name, amount, price } = req.body;

    if (!game_id || !name || !amount || !price) {
      return res.status(400).json({ error: 'game_id, name, amount, and price are required.' });
    }

    // ตรวจสอบก่อนว่ามีเกมนี้อยู่ในระบบจริงไหม
    const checkGame = await db.pool.query('SELECT id FROM games WHERE id = $1;', [game_id]);
    if (checkGame.rows.length === 0) {
      return res.status(404).json({ error: 'Game not found.' });
    }

    const query = 'INSERT INTO packages (game_id, name, amount, price) VALUES ($1, $2, $3, $4) RETURNING *;';
    const result = await db.pool.query(query, [game_id, name, amount, price]);

    return res.status(201).json({
      message: 'Package added successfully.',
      package: result.rows[0]
    });
  } catch (error) {
    console.error('Add package error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

// 3. ดึงรายชื่อเกมทั้งหมดพร้อมแพ็คเกจ (แถมให้สำหรับเอาไปแสดงผลหน้าบ้าน)
async function getGamesWithPackages(req, res) {
  try {
    const query = `
      SELECT g.id AS game_id, g.name AS game_name, g.image_url,
             p.id AS package_id, p.name AS package_name, p.amount, p.price
      FROM games g
      LEFT JOIN packages p ON g.id = p.game_id
      ORDER BY g.id ASC, p.price ASC;
    `;
    const result = await db.pool.query(query);
    return res.json({ data: result.rows });
  } catch (error) {
    console.error('Get games error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}
async function updateGame(req, res) {
  try {
    const { id } = req.params; // รับ id เกมจาก URL
    const { name, image_url } = req.body;

    if (!id) {
      return res.status(400).json({ error: 'Game ID is required.' });
    }

    // สร้างคำสั่ง SQL แบบ Dynamic เพื่ออัปเดตเฉพาะฟิลด์ที่ส่งมา
    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (name) {
      fields.push(`name = $${paramIndex}`);
      values.push(name);
      paramIndex++;
    }
    if (image_url !== undefined) {
      fields.push(`image_url = $${paramIndex}`);
      values.push(image_url);
      paramIndex++;
    }

    // ถ้าไม่ได้ส่งอะไรมาแก้ไขเลย
    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields provided for update.' });
    }

    values.push(id);
    const query = `UPDATE games SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *;`;
    const result = await db.pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Game not found.' });
    }

    return res.json({
      message: 'Game updated successfully.',
      game: result.rows[0]
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Game name already exists.' });
    }
    console.error('Update game error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

// 5. แก้ไขข้อมูลแพ็กเกจ (PATCH)
async function updatePackage(req, res) {
  try {
    const { id } = req.params; // รับ id แพ็กเกจจาก URL
    const { name, amount, price } = req.body;

    if (!id) {
      return res.status(400).json({ error: 'Package ID is required.' });
    }

    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (name) {
      fields.push(`name = $${paramIndex}`);
      values.push(name);
      paramIndex++;
    }
    if (amount) {
      fields.push(`amount = $${paramIndex}`);
      values.push(amount);
      paramIndex++;
    }
    if (price) {
      fields.push(`price = $${paramIndex}`);
      values.push(price);
      paramIndex++;
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields provided for update.' });
    }

    values.push(id);
    const query = `UPDATE packages SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *;`;
    const result = await db.pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Package not found.' });
    }

    return res.json({
      message: 'Package updated successfully.',
      package: result.rows[0]
    });
  } catch (error) {
    console.error('Update package error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}
async function getGameById(req, res) {
  try {
    const { id } = req.params;

    // ดึงข้อมูลเกม
    const gameQuery = 'SELECT * FROM games WHERE id = $1;';
    const gameResult = await db.pool.query(gameQuery, [id]);

    if (gameResult.rows.length === 0) {
      return res.status(404).json({ error: 'Game not found.' });
    }

    // ดึงแพ็กเกจทั้งหมดที่ผูกกับเกมนี้
    const packageQuery = 'SELECT * FROM packages WHERE game_id = $1 ORDER BY price ASC;';
    const packageResult = await db.pool.query(packageQuery, [id]);

    // มัดรวมข้อมูลส่งกลับไป
    const gameData = gameResult.rows[0];
    gameData.packages = packageResult.rows;

    return res.json({ data: gameData });
  } catch (error) {
    console.error('Get game by id error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

// 7. ดึงข้อมูลแพ็กเกจแบบเจาะจงชิ้นเดียว (GET by ID)
async function getPackageById(req, res) {
  try {
    const { id } = req.params;

    const query = 'SELECT * FROM packages WHERE id = $1;';
    const result = await db.pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Package not found.' });
    }

    return res.json({ data: result.rows[0] });
  } catch (error) {
    console.error('Get package by id error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}
module.exports = {
  addGame,
  addPackage,
  getGamesWithPackages,
  updateGame,   
  updatePackage,
    getGameById, 
    getPackageById
};