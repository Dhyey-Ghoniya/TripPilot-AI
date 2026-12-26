import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  PenLine,
  Search,
  Send,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import communityService from '../../services/communityService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const REPORT_REASONS = [
  'Spam or Misleading',
  'Inappropriate Content',
  'Misinformation',
  'Hate Speech or Harassment',
  'Copyright Violation',
  'Other',
];

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'T';

const Community = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [stories, setStories] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [likeBusyId, setLikeBusyId] = useState('');
  const [commentText, setCommentText] = useState('');
  const [isCommenting, setIsCommenting] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [isReporting, setIsReporting] = useState(false);

  const loadStories = useCallback(async (targetPage, append = false) => {
    setIsLoading(true);
    try {
      const params = { sort, page: targetPage, limit: 9 };
      if (query) params.q = query;
      const response = await communityService.listStories(params);
      const result = response?.data || {};
      const list = result.journals || [];
      setStories((current) => (append ? [...current, ...list] : list));
      setTotal(result.total || 0);
      setPages(result.pages || 1);
      setPage(result.page || targetPage);
    } catch (error) {
      showToast(error.customMessage || 'Could not load community stories.', 'error');
      if (!append) setStories([]);
    } finally {
      setIsLoading(false);
    }
  }, [query, sort, showToast]);

  useEffect(() => {
    loadStories(1, false);
  }, [loadStories]);

  const handleSearch = (e) => {
    e.preventDefault();
    setQuery(searchInput.trim());
  };

  const openStory = async (storyId) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoading(true);
    setCommentText('');
    setShowReport(false);
    setReportDetails('');
    try {
      const response = await communityService.getStory(storyId);
      setDetail(response?.data?.story || null);
    } catch (error) {
      showToast(error.customMessage || 'Could not open this story.', 'error');
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleLike = async (storyId) => {
    if (!isAuthenticated) {
      showToast('Log in to like stories.', 'info');
      return;
    }
    if (likeBusyId) return;
    setLikeBusyId(storyId);
    try {
      const response = await communityService.toggleLike(storyId);
      const { liked, likesCount } = response?.data || {};
      setStories((current) =>
        current.map((story) => (story._id === storyId ? { ...story, liked, likesCount } : story))
      );
      setDetail((current) =>
        current && current._id === storyId ? { ...current, liked, likesCount } : current
      );
    } catch (error) {
      showToast(error.customMessage || 'Could not save your like.', 'error');
    } finally {
      setLikeBusyId('');
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!detail || isCommenting) return;
    const text = commentText.trim();
    if (!text) return;
    if (!isAuthenticated) {
      showToast('Log in to comment on stories.', 'info');
      return;
    }
    setIsCommenting(true);
    try {
      const response = await communityService.addComment(detail._id, text);
      setDetail((current) => (current ? { ...current, comments: response?.data?.comments || current.comments } : current));
      setStories((current) =>
        current.map((story) =>
          story._id === detail._id
            ? { ...story, commentsCount: (story.commentsCount || 0) + 1 }
            : story
        )
      );
      setCommentText('');
    } catch (error) {
      showToast(error.customMessage || 'Could not post your comment.', 'error');
    } finally {
      setIsCommenting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!detail) return;
    const confirmed = window.confirm('Remove this comment?');
    if (!confirmed) return;
    try {
      const response = await communityService.deleteComment(detail._id, commentId);
      setDetail((current) => (current ? { ...current, comments: response?.data?.comments || [] } : current));
      setStories((current) =>
        current.map((story) =>
          story._id === detail._id
            ? { ...story, commentsCount: Math.max(0, (story.commentsCount || 1) - 1) }
            : story
        )
      );
    } catch (error) {
      showToast(error.customMessage || 'Could not remove the comment.', 'error');
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!detail || isReporting) return;
    if (!isAuthenticated) {
      showToast('Log in to report a story.', 'info');
      return;
    }
    setIsReporting(true);
    try {
      const response = await communityService.reportStory(detail._id, {
        reason: reportReason,
        details: reportDetails,
      });
      showToast(response?.data?.message || response?.message || 'Report sent. Our team will review this story.', 'success');
      setShowReport(false);
      setReportDetails('');
    } catch (error) {
      showToast(error.customMessage || 'Could not send the report.', 'error');
    } finally {
      setIsReporting(false);
    }
  };

  return (
    <div className="bg-[#F6F1E8] text-[#24231F] dark:bg-[#171613] dark:text-[#F3EEE3]">
      <div className="page-shell space-y-8 py-10 pb-20">
        {/* Header */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <span className="section-kicker">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Travel community
            </span>
            <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Stories from travellers across India
            </h1>
            <p className="text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF] sm:text-base">
              Read trip journals shared by other travellers. These stories are written by users. TripPilot does not verify
              their details, prices or reviews.
            </p>
          </div>
          <Link to={isAuthenticated ? '/journal' : '/register'}>
            <Button variant="primary" icon={PenLine}>
              {isAuthenticated ? 'Write your story' : 'Create account to share'}
            </Button>
          </Link>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form onSubmit={handleSearch} className="flex w-full max-w-md items-center gap-2">
            <label htmlFor="community-search" className="sr-only">Search stories</label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6257] dark:text-[#C4BCAF]" aria-hidden="true" />
              <input
                id="community-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by place, title or highlight"
                className="planner-field pl-9"
              />
            </div>
            <Button type="submit" variant="primary" size="sm">Search</Button>
            {query && (
              <Button type="button" variant="ghost" size="sm" onClick={() => { setSearchInput(''); setQuery(''); }}>
                Clear
              </Button>
            )}
          </form>

          <div className="flex items-center gap-2" role="group" aria-label="Sort stories">
            {[
              { id: 'recent', label: 'Newest' },
              { id: 'popular', label: 'Most liked' },
            ].map((option) => {
              const active = sort === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSort(option.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#24231F] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12]'
                      : 'border border-[#DED3C2] bg-white text-[#24231F] hover:border-[#B85C3B] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#F3EEE3]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feed */}
        {isLoading && stories.length === 0 ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : stories.length === 0 ? (
          <Card className="space-y-2 p-8 text-center">
            <h2 className="font-display text-xl font-semibold">No public stories match this search yet.</h2>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              Public stories come from trip journals that travellers mark as public.
            </p>
          </Card>
        ) : (
          <>
            <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
              {total} public {total === 1 ? 'story' : 'stories'}
              {query ? ` for "${query}"` : ''}
            </p>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {stories.map((story) => (
                <Card key={story._id} className="flex h-full flex-col overflow-hidden p-0">
                  {story.photos?.[0] ? (
                    <button
                      type="button"
                      onClick={() => openStory(story._id)}
                      className="block h-44 w-full overflow-hidden bg-[#E8DDCC] dark:bg-[#2E2B25]"
                      aria-label={`Open story ${story.title}`}
                    >
                      <img
                        src={story.photos[0]}
                        alt={story.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.04]"
                      />
                    </button>
                  ) : null}
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-center gap-2.5">
                      {story.authorAvatar ? (
                        <img src={story.authorAvatar} alt="" className="h-8 w-8 rounded-lg object-cover" />
                      ) : (
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#24231F] font-mono text-xs font-semibold text-white dark:bg-[#E8A87C] dark:text-[#2A1A12]">
                          {initialsOf(story.authorName)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{story.authorName}</p>
                        <p className="text-[11px] text-[#6B6257] dark:text-[#C4BCAF]">
                          {formatDate(story.createdAt)}
                          {story.location ? ` - ${story.location}` : ''}
                        </p>
                      </div>
                    </div>

                    <h2>
                      <button
                        type="button"
                        onClick={() => openStory(story._id)}
                        className="text-left font-display text-xl font-semibold leading-snug hover:text-[#B85C3B] dark:hover:text-[#E8A87C]"
                      >
                        {story.title}
                      </button>
                    </h2>

                    <p className="line-clamp-3 text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
                      {story.excerpt?.trim()}
                    </p>

                    {(story.highlights || []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {story.highlights.slice(0, 3).map((highlight) => (
                          <Badge key={highlight} variant="neutral" size="xs">{highlight}</Badge>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#DED3C2] pt-3 dark:border-[#3A362F]">
                      <div className="flex items-center gap-3 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                        <button
                          type="button"
                          onClick={() => handleLike(story._id)}
                          disabled={likeBusyId === story._id}
                          aria-pressed={Boolean(story.liked)}
                          aria-label={story.liked ? `Remove like from ${story.title}` : `Like ${story.title}`}
                          className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                            story.liked
                              ? 'text-[#B85C3B] dark:text-[#E8A87C]'
                              : 'hover:text-[#B85C3B] dark:hover:text-[#E8A87C]'
                          }`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${story.liked ? 'fill-current' : ''}`} aria-hidden="true" />
                          {story.likesCount || 0}
                        </button>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          {story.commentsCount || 0}
                        </span>
                        {story.ratings?.overall ? (
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-current text-[#D47A45]" aria-hidden="true" />
                            {story.ratings.overall}/5
                          </span>
                        ) : null}
                      </div>
                      <Button variant="outline" size="sm" onClick={() => openStory(story._id)}>
                        Read story
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {page < pages && (
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  isLoading={isLoading}
                  disabled={isLoading}
                  onClick={() => loadStories(page + 1, true)}
                >
                  Load more stories
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Story detail */}
      <Modal
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detail?.title || 'Story'}
        maxWidth="max-w-2xl"
      >
        {detailLoading || !detail ? (
          <div className="flex justify-center py-10"><Spinner size="lg" /></div>
        ) : (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
              <span className="inline-flex items-center gap-2 font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                {detail.authorAvatar ? (
                  <img src={detail.authorAvatar} alt="" className="h-7 w-7 rounded-lg object-cover" />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#24231F] font-mono text-[10px] font-semibold text-white dark:bg-[#E8A87C] dark:text-[#2A1A12]">
                    {initialsOf(detail.authorName)}
                  </span>
                )}
                {detail.authorName}
              </span>
              {detail.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {detail.location}
                </span>
              )}
              <span>{formatDate(detail.createdAt)}</span>
            </div>

            {detail.photos?.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-[#DED3C2] dark:border-[#3A362F]">
                <img src={detail.photos[0]} alt={detail.title} className="max-h-72 w-full object-cover" />
              </div>
            )}

            <div className="space-y-3 text-sm leading-relaxed text-[#24231F] dark:text-[#F3EEE3]">
              {(detail.content || '').split(/\n+/).filter(Boolean).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            {(detail.highlights || []).length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">Highlights</h3>
                <div className="flex flex-wrap gap-1.5">
                  {detail.highlights.map((highlight) => (
                    <Badge key={highlight} variant="secondary" size="sm">{highlight}</Badge>
                  ))}
                </div>
              </div>
            )}

            {(detail.placesVisited || []).length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">Places visited</h3>
                <ul className="space-y-2">
                  {detail.placesVisited.map((place, index) => (
                    <li key={`${place.name}-${index}`} className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2 dark:border-[#3A362F] dark:bg-[#1F1D19]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{place.name}</p>
                        <span className="inline-flex items-center gap-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                          <Star className="h-3.5 w-3.5 fill-current text-[#D47A45]" aria-hidden="true" />
                          {place.rating}/5
                        </span>
                      </div>
                      <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                        {[place.category, place.location].filter(Boolean).join(' - ')}
                        {place.notes ? ` - ${place.notes}` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DED3C2] pt-4 dark:border-[#3A362F]">
              <button
                type="button"
                onClick={() => handleLike(detail._id)}
                disabled={likeBusyId === detail._id}
                aria-pressed={Boolean(detail.liked)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  detail.liked
                    ? 'border-[#B85C3B] bg-[#B85C3B] text-white'
                    : 'border-[#DED3C2] bg-white text-[#24231F] hover:border-[#B85C3B] dark:border-[#443F37] dark:bg-[#25231E] dark:text-[#F3EEE3]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${detail.liked ? 'fill-current' : ''}`} aria-hidden="true" />
                {detail.liked ? 'Liked' : 'Like'} ({detail.likesCount || 0})
              </button>
              <button
                type="button"
                onClick={() => setShowReport((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6257] hover:text-[#B85C3B] dark:text-[#C4BCAF] dark:hover:text-[#E8A87C]"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                {showReport ? 'Close report' : 'Report story'}
              </button>
            </div>

            {showReport && (
              <form onSubmit={handleReport} className="space-y-3 rounded-lg border border-[#DED3C2] bg-[#F6F1E8] p-4 dark:border-[#3A362F] dark:bg-[#1F1D19]">
                <div className="space-y-1">
                  <label htmlFor="report-reason" className="block text-xs font-semibold">Reason</label>
                  <select
                    id="report-reason"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="planner-field"
                  >
                    {REPORT_REASONS.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="report-details" className="block text-xs font-semibold">Details (optional)</label>
                  <textarea
                    id="report-details"
                    rows={2}
                    maxLength={500}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    className="planner-field resize-none"
                  />
                </div>
                <Button type="submit" variant="primary" size="sm" isLoading={isReporting} disabled={isReporting}>
                  Send report
                </Button>
              </form>
            )}

            {/* Comments */}
            <div className="space-y-3 border-t border-[#DED3C2] pt-4 dark:border-[#3A362F]">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <MessageSquare className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                Comments ({detail.comments?.length || 0})
              </h3>

              {(detail.comments || []).length === 0 ? (
                <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">No comments yet. Start the conversation.</p>
              ) : (
                <ul className="space-y-2">
                  {detail.comments.map((comment) => (
                    <li key={comment._id} className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold">
                          {comment.authorName}
                          <span className="ml-2 font-normal text-[#6B6257] dark:text-[#C4BCAF]">{formatDate(comment.createdAt)}</span>
                        </p>
                        {comment.canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment._id)}
                            aria-label="Remove comment"
                            className="rounded-md p-1 text-[#6B6257] hover:text-[#BA1A1A] dark:text-[#C4BCAF]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed">{comment.text}</p>
                    </li>
                  ))}
                </ul>
              )}

              {isAuthenticated ? (
                <form onSubmit={handleComment} className="flex items-end gap-2">
                  <label htmlFor="story-comment" className="sr-only">Write a comment</label>
                  <textarea
                    id="story-comment"
                    rows={2}
                    maxLength={1000}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write a comment"
                    className="planner-field flex-1 resize-none"
                  />
                  <Button type="submit" variant="primary" icon={Send} isLoading={isCommenting} disabled={!commentText.trim() || isCommenting}>
                    Post
                  </Button>
                </form>
              ) : (
                <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                  <Link to="/login" className="font-semibold text-[#B85C3B] hover:underline dark:text-[#E8A87C]">Log in</Link>
                  {' '}to like and comment on stories.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Community;
