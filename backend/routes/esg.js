const express = require('express');
const { saveFeatures, analyze, getResult, getActivities, addActivity } = require('../controllers/esgController');

const router = express.Router();

router.post('/features', saveFeatures);
router.post('/analyze/:user_id', analyze);
router.post('/activities', addActivity);
router.get('/result/:user_id', getResult);
router.get('/activities/:user_id', getActivities);

module.exports = router;
