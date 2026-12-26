const communityService = require('../services/community.service');
const ApiResponse = require('../utils/apiResponse');

class CommunityController {
  async listStories(req, res, next) {
    try {
      const result = await communityService.listPublicJournals({
        q: req.query.q,
        location: req.query.location,
        sort: req.query.sort,
        page: req.query.page,
        limit: req.query.limit,
      });
      return ApiResponse.success(res, result, 'Community stories retrieved');
    } catch (error) { next(error); }
  }

  async getStory(req, res, next) {
    try {
      const story = await communityService.getPublicJournal(req.params.id, req.user?._id);
      return ApiResponse.success(res, { story }, 'Story retrieved');
    } catch (error) { next(error); }
  }

  async toggleLike(req, res, next) {
    try {
      const result = await communityService.toggleLike(req.params.id, req.user._id);
      return ApiResponse.success(res, result, result.liked ? 'Story liked' : 'Like removed');
    } catch (error) { next(error); }
  }

  async addComment(req, res, next) {
    try {
      const result = await communityService.addComment(req.params.id, req.user._id, req.body.text);
      return ApiResponse.success(res, result, 'Comment posted', 201);
    } catch (error) { next(error); }
  }

  async deleteComment(req, res, next) {
    try {
      const result = await communityService.deleteComment(req.params.id, req.params.commentId, req.user._id);
      return ApiResponse.success(res, result, 'Comment removed');
    } catch (error) { next(error); }
  }

  async reportStory(req, res, next) {
    try {
      const result = await communityService.reportJournal(req.params.id, req.user, req.body);
      return ApiResponse.success(res, result, result.message);
    } catch (error) { next(error); }
  }
}

module.exports = new CommunityController();
