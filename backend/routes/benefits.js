const express = require('express');
const { getByGrade, getByUser } = require('../controllers/benefitController');

const router = express.Router();

router.get('/user/:user_id', getByUser);
router.get('/:grade', getByGrade);

module.exports = router;
