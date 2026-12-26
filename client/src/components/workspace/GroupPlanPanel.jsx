import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Globe2,
  Link2,
  Lock,
  Mail,
  MessageCircle,
  RefreshCw,
  Share2,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import Card from '../common/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Spinner from '../ui/Spinner';
import tripService from '../../services/tripService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ROLE_LABEL = {
  owner: 'Owner',
  editor: 'Can edit',
  viewer: 'View only',
};

const copyText = async (value) => {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const helper = document.createElement('textarea');
  helper.value = value;
  helper.setAttribute('readonly', '');
  helper.style.position = 'fixed';
  helper.style.opacity = '0';
  document.body.appendChild(helper);
  helper.select();
  document.execCommand('copy');
  document.body.removeChild(helper);
};

const GroupPlanPanel = ({ trip, itinerary, onTripUpdated }) => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [members, setMembers] = useState([]);
  const [inviteCode, setInviteCode] = useState(trip?.shareSettings?.inviteCode || '');
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const isOwner = Boolean(trip?.isOwner);
  const canViewPublicLink = Boolean(trip?.shareSettings?.isPublic);
  const publicLink = trip?.shareSettings?.shareCode
    ? `${window.location.origin}/share/trip/${trip.shareSettings.shareCode}`
    : '';
  const inviteLink = inviteCode ? `${window.location.origin}/join/${inviteCode}` : '';
  const inviteMessage = inviteLink
    ? `Join our ${trip?.destinations?.[0]?.name || 'India'} trip plan on TripPilot: ${inviteLink}`
    : '';

  const refresh = useCallback(async () => {
    if (!trip?._id) return;
    try {
      const membersResponse = await tripService.getCollaborators(trip._id);
      setMembers(membersResponse?.data?.collaborators || []);
      if (isOwner) {
        const inviteResponse = await tripService.getInvite(trip._id);
        setInviteCode(inviteResponse?.data?.inviteCode || '');
      }
    } catch (error) {
      addToast(error.customMessage || 'Could not load the group for this trip.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [trip?._id, isOwner, addToast]);

  useEffect(() => {
    setIsLoading(true);
    refresh();
  }, [refresh]);

  const markCopied = (key) => {
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((current) => (current === key ? '' : current)), 2200);
  };

  const handleCopy = async (value, key, message) => {
    if (!value) return;
    try {
      await copyText(value);
      markCopied(key);
      addToast(message, 'success');
    } catch {
      addToast('Copy is blocked in this browser. Select the link and copy it manually.', 'error');
    }
  };

  const handleTogglePublic = async () => {
    if (!isOwner || isBusy) return;
    setIsBusy(true);
    try {
      const response = await tripService.setSharing(trip._id, !canViewPublicLink);
      const updatedTrip = response?.data || response;
      onTripUpdated?.(updatedTrip);
      addToast(
        !canViewPublicLink
          ? 'Read-only link is on. Anyone in the group can now view this plan.'
          : 'Read-only link is off. Only invited members can see the plan.',
        'success'
      );
    } catch (error) {
      addToast(error.customMessage || 'Could not change the read-only link.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRotateInvite = async () => {
    if (!isOwner || isBusy) return;
    setIsBusy(true);
    try {
      const response = await tripService.getInvite(trip._id, true);
      setInviteCode(response?.data?.inviteCode || '');
      addToast('A new invite link is ready. The old link no longer works.', 'success');
    } catch (error) {
      addToast(error.customMessage || 'Could not create a new invite link.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleNativeShare = async () => {
    if (inviteLink && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'TripPilot group trip', text: inviteMessage, url: inviteLink });
      } catch (error) {
        if (error?.name !== 'AbortError') addToast('Could not open the share menu.', 'error');
      }
    } else {
      handleCopy(inviteLink, 'invite', 'Invite link copied.');
    }
  };

  const currentUserId = String(user?._id || user?.id || '');
  const currentUserEmail = String(user?.email || '').toLowerCase();
  const isCurrentUser = (member) =>
    (member.id && String(member.id) === currentUserId) ||
    (member.email && String(member.email).toLowerCase() === currentUserEmail);

  const flightCount = (trip?.flights || []).length;
  const hotelCount = (trip?.hotels || []).length;
  const activityCount = (itinerary?.days || []).reduce(
    (sum, day) => sum + (day.activities?.length || 0),
    0
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <Card className="space-y-6 p-6">
        <div className="space-y-1.5">
          <p className="section-kicker">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            One plan for the whole group
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3]">
            Everyone sees the same trip plan
          </h2>
          <p className="text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
            Send one link to your group. Members sign in, join this trip, and see the same flights,
            stays, activities, budget, and chat. Every change shows up for everyone.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Flights', value: flightCount },
            { label: 'Stays', value: hotelCount },
            { label: 'Activities', value: activityCount },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]"
            >
              <p className="font-mono text-xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                {item.value}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">
                {item.label}
              </p>
            </div>
          ))}
        </div>

        {/* Group invite link (editable access) */}
        <div className="space-y-3 rounded-xl border border-[#B85C3B]/25 bg-[#F6E7DD]/60 p-4 dark:border-[#E8A87C]/20 dark:bg-[#B85C3B]/10">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#B85C3B] dark:bg-[#B85C3B]/25 dark:text-[#E8A87C]">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-[#24231F] dark:text-[#F3EEE3]">Group invite link</h3>
              <p className="text-xs leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
                Members who join with this link can edit the plan, shortlist stays, add activities, and
                post in the group chat.
              </p>
            </div>
          </div>

          {isOwner ? (
            <>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  aria-label="Group invite link"
                  value={inviteLink}
                  placeholder={isLoading ? 'Preparing invite link...' : 'Invite link is unavailable'}
                  onFocus={(event) => event.target.select()}
                  className="min-w-0 flex-1 rounded-lg border border-[#DED3C2] bg-white px-3 py-2 font-mono text-xs text-[#24231F] outline-none dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#F3EEE3]"
                />
                <Button
                  variant="primary"
                  size="sm"
                  icon={copiedKey === 'invite' ? Check : Copy}
                  disabled={!inviteLink}
                  onClick={() => handleCopy(inviteLink, 'invite', 'Group invite link copied.')}
                >
                  {copiedKey === 'invite' ? 'Copied' : 'Copy invite'}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={inviteLink ? `https://wa.me/?text=${encodeURIComponent(inviteMessage)}` : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={!inviteLink}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    inviteLink
                      ? 'border-[#B85C3B]/40 bg-white text-[#B85C3B] hover:bg-[#F6E7DD] dark:bg-[#25231E] dark:text-[#E8A87C] dark:hover:bg-[#2E2B25]'
                      : 'pointer-events-none border-[#DED3C2] text-[#8A8173] dark:border-[#3A362F]'
                  }`}
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
                <a
                  href={
                    inviteLink
                      ? `mailto:?subject=${encodeURIComponent('Join my TripPilot trip plan')}&body=${encodeURIComponent(inviteMessage)}`
                      : undefined
                  }
                  aria-disabled={!inviteLink}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    inviteLink
                      ? 'border-[#B85C3B]/40 bg-white text-[#B85C3B] hover:bg-[#F6E7DD] dark:bg-[#25231E] dark:text-[#E8A87C] dark:hover:bg-[#2E2B25]'
                      : 'pointer-events-none border-[#DED3C2] text-[#8A8173] dark:border-[#3A362F]'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Email
                </a>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  disabled={!inviteLink}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#B85C3B]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#B85C3B] transition-colors hover:bg-[#F6E7DD] disabled:pointer-events-none disabled:border-[#DED3C2] disabled:text-[#8A8173] dark:bg-[#25231E] dark:text-[#E8A87C] dark:hover:bg-[#2E2B25] dark:disabled:border-[#3A362F]"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Share
                </button>
                <button
                  type="button"
                  onClick={handleRotateInvite}
                  disabled={isBusy || !inviteCode}
                  className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6257] hover:text-[#B85C3B] disabled:opacity-50 dark:text-[#C4BCAF] dark:hover:text-[#E8A87C]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                  New link
                </button>
              </div>
              <p className="flex items-center gap-1.5 text-[11px] text-[#6B6257] dark:text-[#C4BCAF]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Only people with this link and a TripPilot account can join and edit.
              </p>
            </>
          ) : (
            <p className="rounded-lg border border-[#DED3C2] bg-white px-3 py-2.5 text-xs text-[#6B6257] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#C4BCAF]">
              Ask the trip owner to send an invite link if another person needs edit access.
            </p>
          )}
        </div>

        {/* Public read-only link */}
        <div className="space-y-3 rounded-xl border border-[#DED3C2] bg-white p-4 dark:border-[#3A362F] dark:bg-[#25231E]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFE8DA] text-[#24231F] dark:bg-[#2E2B25] dark:text-[#F3EEE3]">
                <Globe2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-[#24231F] dark:text-[#F3EEE3]">Read-only group view</h3>
                <p className="text-xs leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
                  Anyone with this link can view the full plan without signing in. They cannot edit it.
                </p>
              </div>
            </div>
            <Badge variant={canViewPublicLink ? 'emerald' : 'neutral'} size="sm">
              {canViewPublicLink ? 'On' : 'Off'}
            </Badge>
          </div>

          {canViewPublicLink && publicLink ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                aria-label="Read-only trip link"
                value={publicLink}
                onFocus={(event) => event.target.select()}
                className="min-w-0 flex-1 rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2 font-mono text-xs text-[#24231F] outline-none dark:border-[#3A362F] dark:bg-[#1F1D19] dark:text-[#F3EEE3]"
              />
              <Button
                variant="outline"
                size="sm"
                icon={copiedKey === 'public' ? Check : Copy}
                onClick={() => handleCopy(publicLink, 'public', 'Read-only link copied.')}
              >
                {copiedKey === 'public' ? 'Copied' : 'Copy link'}
              </Button>
            </div>
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              The read-only link is off. Turn it on to let friends view the plan without an account.
            </p>
          )}

          {isOwner && (
            <Button
              variant={canViewPublicLink ? 'outline' : 'teal'}
              size="sm"
              icon={ShieldCheck}
              disabled={isBusy}
              onClick={handleTogglePublic}
            >
              {canViewPublicLink ? 'Turn off read-only link' : 'Turn on read-only link'}
            </Button>
          )}
        </div>
      </Card>

      <div className="space-y-5">
        <Card className="space-y-4 p-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">
              <Users className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              Group members
            </h3>
            <span className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF]">
              {members.length} {members.length === 1 ? 'person' : 'people'}
            </span>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : members.length === 0 ? (
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              No members yet. Copy the invite link and send it to your group.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {members.map((member) => {
                const displayName = member.name || member.email || 'Trip member';
                const initials = displayName
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0]?.toUpperCase())
                  .join('');
                return (
                  <li
                    key={`${member.id || member.email}-${member.role}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#24231F] font-mono text-xs font-semibold text-white dark:bg-[#E8A87C] dark:text-[#2A1A12]">
                        {initials || 'TM'}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                          {displayName}
                          {isCurrentUser(member) && (
                            <span className="ml-1.5 text-[11px] font-medium text-[#B85C3B] dark:text-[#E8A87C]">
                              (you)
                            </span>
                          )}
                        </p>
                        {member.email && member.name && (
                          <p className="truncate text-[11px] text-[#6B6257] dark:text-[#C4BCAF]">
                            {member.email}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={member.role === 'owner' ? 'secondary' : 'neutral'} size="xs">
                      {ROLE_LABEL[member.role] || member.role}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="space-y-3 p-6">
          <h3 className="text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">How the group plans together</h3>
          <ol className="space-y-3">
            {[
              'Copy the group invite link and send it in your group chat.',
              'Each member signs in or creates a free account, then joins this trip.',
              'Everyone edits one shared plan: flights, stays, activities, and budget.',
            ].map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F6E7DD] font-mono text-xs font-semibold text-[#B85C3B] dark:bg-[#B85C3B]/25 dark:text-[#E8A87C]">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
};

export default GroupPlanPanel;
