const express = require('express');
const router = express.Router();
const llmChat = require('../services/llmChat.service');

router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'TripPilot AI API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    module: 'Module 1 - Foundation & UI System',
    llm: llmChat.healthStatus,
  });
});

module.exports = router;
