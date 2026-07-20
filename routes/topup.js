const express = require('express');
const { createTopup, getTopups } = require('../controllers/topupController');

const router = express.Router();

router.post('/', createTopup);
router.get('/', getTopups);

module.exports = router;
