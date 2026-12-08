const express = require('express');
const router = express.Router();
const SOSAlert = require('../models/SOSAlert');

router.post('/trigger-sos', async (req, res) => {
  try {
    const { userId, location, snapshot } = req.body;
    const alert = new SOSAlert({ userId, location, snapshot });
    await alert.save();
    res.json({ success: true, message: "EMERGENCY ALERT TRIGGERED", alert });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/capture-image', async (req, res) => {
  // Logic to handle image upload (base64 for simplicity in this project)
  res.json({ success: true });
});

router.post('/send-location', async (req, res) => {
  res.json({ success: true });
});

module.exports = router;
