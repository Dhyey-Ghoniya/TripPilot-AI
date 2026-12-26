const express = require('express');
const router = express.Router();
const communityController = require('../controllers/community.controller');
const { authenticate, optionalAuth } = require('../middleware/auth.middleware');

// Public community feed and story detail (optional auth improves the response)
router.get('/journals', optionalAuth, communityController.listStories);
router.get('/journals/:id', optionalAuth, communityController.getStory);

// Interactions require login
router.post('/journals/:id/like', authenticate, communityController.toggleLike);
router.post('/journals/:id/comments', authenticate, communityController.addComment);
router.delete('/journals/:id/comments/:commentId', authenticate, communityController.deleteComment);
router.post('/journals/:id/report', authenticate, communityController.reportStory);

module.exports = router;
