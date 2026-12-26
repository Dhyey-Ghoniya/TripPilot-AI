import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import tripService from '../../services/tripService';

const PENDING_INVITE_KEY = 'trippilot_pending_invite';

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const JoinTrip = () => {
  const { inviteCode = '' } = useParams();
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  // Load the invite preview so guests see what trip they are joining.
  useEffect(() => {
    let cancelled = false;
    if (!inviteCode) {
      setPreviewLoading(false);
      setError('This trip invite is invalid or has expired.');
      return undefined;
    }
    setPreviewLoading(true);
    tripService.getInvitePreview(inviteCode)
      .then((response) => {
        if (!cancelled) setPreview(response?.data || response);
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(requestError.customMessage || requestError.response?.data?.message || 'This trip invite is invalid or has expired.');
        }
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => { cancelled = true; };
  }, [inviteCode]);

  useEffect(() => {
    if (isLoading || !inviteCode) return undefined;
    if (!isAuthenticated) {
      localStorage.setItem(PENDING_INVITE_KEY, inviteCode);
      return undefined;
    }

    let cancelled = false;
    setJoining(true);
    setError('');
    tripService.joinTrip(inviteCode)
      .then((response) => {
        localStorage.removeItem(PENDING_INVITE_KEY);
        const result = response?.data || response;
        if (!cancelled) navigate(`/trips/${result.tripId}`, { replace: true });
      })
      .catch((requestError) => {
        localStorage.removeItem(PENDING_INVITE_KEY);
        if (!cancelled) setError(requestError.customMessage || requestError.response?.data?.message || 'This trip invite is invalid or has expired.');
      })
      .finally(() => {
        if (!cancelled) setJoining(false);
      });
    return () => { cancelled = true; };
  }, [inviteCode, isAuthenticated, isLoading, navigate]);

  if (isLoading || joining || previewLoading) {
    return <div className="page-shell flex min-h-[50vh] items-center justify-center"><Spinner size="lg" /></div>;
  }

  const dateRange = preview
    ? [formatDate(preview.dates?.startDate), formatDate(preview.dates?.endDate)].filter(Boolean).join(' to ')
    : '';

  return (
    <div className="page-shell py-16">
      <Card className="mx-auto max-w-xl space-y-6 p-8">
        <div className="space-y-2 text-center">
          <Badge variant="secondary" size="sm">Group trip invite</Badge>
          <h1 className="font-display text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
            {preview ? `Join "${preview.title}"` : 'Join a trip workspace'}
          </h1>
          {preview?.ownerName && (
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              {preview.ownerName} invited you to plan this trip together.
            </p>
          )}
        </div>

        {error ? (
          <div className="space-y-4 text-center">
            <p role="alert" className="text-sm text-[#BA1A1A] dark:text-[#FFB4AB]">{error}</p>
            <Link to="/plan-trip"><Button variant="outline">Plan your own trip</Button></Link>
          </div>
        ) : (
          <>
            {preview && (
              <div className="space-y-3 rounded-xl border border-[#DED3C2] bg-[#F6F1E8] p-5 dark:border-[#3A362F] dark:bg-[#1F1D19]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#24231F] dark:text-[#F3EEE3]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                    {preview.destination?.name || 'India'}{preview.destination?.state ? `, ${preview.destination.state}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                    {dateRange || `${preview.dates?.durationDays || 1} days`}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                    {preview.travelersCount || 1} travellers
                  </span>
                </div>
                <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                  {preview.memberCount || 1} {preview.memberCount === 1 ? 'person is' : 'people are'} already on this trip. You will see the same flights, stays, activities, and budget as the whole group.
                </p>
              </div>
            )}

            {isAuthenticated ? (
              <p className="text-center text-sm text-[#6B6257] dark:text-[#C4BCAF]">Adding you to the shared trip...</p>
            ) : (
              <div className="space-y-3 text-center">
                <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
                  Sign in or create a free account to join the group and edit this plan.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/login"><Button variant="outline">Log in</Button></Link>
                  <Link to="/register"><Button variant="primary" iconRight={ArrowRight}>Create account</Button></Link>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
};

export default JoinTrip;
