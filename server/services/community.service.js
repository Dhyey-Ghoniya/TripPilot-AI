const mongoose = require('mongoose');
const TravelJournal = require('../models/TravelJournal');
const Report = require('../models/Report');
const User = require('../models/User');

const REPORT_REASONS = [
  'Spam or Misleading',
  'Inappropriate Content',
  'Misinformation',
  'Hate Speech or Harassment',
  'Copyright Violation',
  'Other',
];

const fail = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const displayName = (user) =>
  [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || user?.name || 'Traveller';

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

class CommunityService {
  async listPublicJournals({ q, location, sort = 'recent', page = 1, limit = 12 } = {}) {
    const safeLimit = Math.min(24, Math.max(1, parseInt(limit, 10) || 12));
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const skip = (safePage - 1) * safeLimit;

    const match = { isPublic: true };
    if (location) {
      match.location = new RegExp(escapeRegex(String(location).trim()), 'i');
    }
    if (q) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      match.$or = [
        { title: regex },
        { content: regex },
        { location: regex },
        { 'placesVisited.name': regex },
        { highlights: regex },
      ];
    }

    const pipeline = [
      { $match: match },
      {
        $addFields: {
          likesCount: { $size: { $ifNull: ['$likedBy', []] } },
          commentsCount: { $size: { $ifNull: ['$comments', []] } },
        },
      },
      { $sort: sort === 'popular' ? { likesCount: -1, createdAt: -1 } : { createdAt: -1 } },
      { $skip: skip },
      { $limit: safeLimit },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'author',
        },
      },
      { $unwind: { path: '$author', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          title: 1,
          excerpt: { $substrCP: ['$content', 0, 220] },
          location: 1,
          photos: { $slice: [{ $ifNull: ['$photos', []] }, 1] },
          placesVisited: { $slice: [{ $ifNull: ['$placesVisited', []] }, 3] },
          ratings: 1,
          highlights: { $slice: [{ $ifNull: ['$highlights', []] }, 3] },
          likesCount: 1,
          commentsCount: 1,
          createdAt: 1,
          authorId: '$author._id',
          authorName: {
            $trim: {
              input: {
                $concat: [
                  { $ifNull: ['$author.firstName', ''] },
                  ' ',
                  { $ifNull: ['$author.lastName', ''] },
                ],
              },
            },
          },
          authorAvatar: '$author.profileImage',
        },
      },
    ];

    const [journals, total] = await Promise.all([
      TravelJournal.aggregate(pipeline),
      TravelJournal.countDocuments(match),
    ]);

    return {
      journals: journals.map((entry) => ({
        ...entry,
        authorName: entry.authorName || 'Traveller',
      })),
      total,
      page: safePage,
      pages: Math.ceil(total / safeLimit) || 1,
    };
  }

  mapComments(journal, viewerId) {
    const ownerId = String(journal.userId);
    const viewer = viewerId ? String(viewerId) : '';
    return (journal.comments || []).map((comment) => {
      const authorId = String(comment.userId);
      return {
        _id: comment._id,
        authorName: comment.authorName || 'Traveller',
        text: comment.text,
        createdAt: comment.createdAt,
        isMine: Boolean(viewer && authorId === viewer),
        canDelete: Boolean(viewer && (authorId === viewer || ownerId === viewer)),
      };
    });
  }

  async getPublicJournal(journalId, viewerId) {
    if (!mongoose.Types.ObjectId.isValid(journalId)) throw fail('Story not found.', 404);
    const journal = await TravelJournal.findByIdAndUpdate(
      journalId,
      { $inc: { viewsCount: 1 } },
      { new: true }
    );
    if (!journal || !journal.isPublic) throw fail('This story is not available or is private.', 404);

    const author = await User.findById(journal.userId).select('firstName lastName name profileImage');

    return {
      _id: journal._id,
      title: journal.title,
      content: journal.content,
      notes: journal.notes,
      location: journal.location,
      photos: journal.photos || [],
      memories: journal.memories || [],
      highlights: journal.highlights || [],
      placesVisited: journal.placesVisited || [],
      ratings: journal.ratings,
      createdAt: journal.createdAt,
      viewsCount: journal.viewsCount || 0,
      authorName: displayName(author),
      authorAvatar: author?.profileImage || '',
      likesCount: (journal.likedBy || []).length,
      liked: Boolean(viewerId && (journal.likedBy || []).some((id) => String(id) === String(viewerId))),
      isOwner: Boolean(viewerId && String(journal.userId) === String(viewerId)),
      comments: this.mapComments(journal, viewerId),
    };
  }

  async toggleLike(journalId, userId) {
    if (!mongoose.Types.ObjectId.isValid(journalId)) throw fail('Story not found.', 404);
    const journal = await TravelJournal.findOne({ _id: journalId, isPublic: true });
    if (!journal) throw fail('This story is not available or is private.', 404);

    const alreadyLiked = (journal.likedBy || []).some((id) => String(id) === String(userId));
    journal.likedBy = alreadyLiked
      ? journal.likedBy.filter((id) => String(id) !== String(userId))
      : [...(journal.likedBy || []), userId];
    await journal.save();

    return { liked: !alreadyLiked, likesCount: journal.likedBy.length };
  }

  async addComment(journalId, userId, text) {
    if (!mongoose.Types.ObjectId.isValid(journalId)) throw fail('Story not found.', 404);
    const journal = await TravelJournal.findOne({ _id: journalId, isPublic: true });
    if (!journal) throw fail('This story is not available or is private.', 404);

    const cleanText = String(text || '').trim().slice(0, 1000);
    if (!cleanText) throw fail('Write a comment first.', 400);
    if ((journal.comments || []).length >= 200) {
      throw fail('This story has reached the comment limit.', 400);
    }

    const user = await User.findById(userId).select('firstName lastName name');
    journal.comments.push({ userId, authorName: displayName(user), text: cleanText });
    await journal.save();

    return { comments: this.mapComments(journal, userId) };
  }

  async deleteComment(journalId, commentId, userId) {
    if (!mongoose.Types.ObjectId.isValid(journalId)) throw fail('Story not found.', 404);
    const journal = await TravelJournal.findById(journalId);
    if (!journal) throw fail('Story not found.', 404);

    const comment = journal.comments.id(commentId);
    if (!comment) throw fail('Comment not found.', 404);

    const isCommentAuthor = String(comment.userId) === String(userId);
    const isJournalOwner = String(journal.userId) === String(userId);
    if (!isCommentAuthor && !isJournalOwner) {
      throw fail('You can only remove your own comments.', 403);
    }

    comment.deleteOne();
    await journal.save();
    return { comments: this.mapComments(journal, userId) };
  }

  async reportJournal(journalId, user, payload = {}) {
    if (!mongoose.Types.ObjectId.isValid(journalId)) throw fail('Story not found.', 404);
    const journal = await TravelJournal.findOne({ _id: journalId, isPublic: true }).select('title');
    if (!journal) throw fail('This story is not available or is private.', 404);

    const reason = REPORT_REASONS.includes(payload.reason) ? payload.reason : 'Inappropriate Content';

    const existing = await Report.findOne({
      contentType: 'Journal',
      contentId: String(journalId),
      reportedBy: user._id,
      status: 'PENDING',
    });
    if (existing) {
      return { reported: true, message: 'You already reported this story. Our team will review it.' };
    }

    await Report.create({
      contentType: 'Journal',
      contentId: String(journalId),
      contentTitle: journal.title || 'Community story',
      reportedBy: user._id,
      reporterEmail: user.email || '',
      reason,
      details: String(payload.details || '').trim().slice(0, 500),
    });

    return { reported: true, message: 'Report sent. Our team will review this story.' };
  }
}

module.exports = new CommunityService();
module.exports.REPORT_REASONS = REPORT_REASONS;
