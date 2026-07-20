const express = require('express');
const router = express.Router();
const gameController = require('../controllers/gameController');

router.post('/add-game', gameController.addGame);
router.post('/add-package', gameController.addPackage);
router.get('/list', gameController.getGamesWithPackages); 
router.get('/package/:id', gameController.getPackageById); 
router.get('/:id', gameController.getGameById);             
router.patch('/edit-game/:id', gameController.updateGame);
router.patch('/edit-package/:id', gameController.updatePackage);

module.exports = router;