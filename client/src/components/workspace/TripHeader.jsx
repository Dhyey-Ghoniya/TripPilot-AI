import React from 'react';
import {
  Calendar,
  Users,
  Wallet,
  Plane,
  Share2,
  Clock,
  AlertCircle,
  Printer,
  Bookmark,
  ArrowRight,
} from 'lucide-react';
import Card from '../common/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { getG8TripDestinationPhoto } from '../../utils/g8TripDestinationPhotos';
import { getProxiedImageUrl } from '../../utils/imageUrl';
import ActivityPhoto from '../common/ActivityPhoto';

const TripHeader = ({ trip, itinerary, onBookFlights, onInviteGroup, onShareTrip, onExportTrip, onSaveTrip, isReadOnly = false }) => {
  if (!trip) return null;

  const originName = trip.origin?.name || trip.origin?.city || 'Ahmedabad';
  const destName = trip.destinations?.[0]?.name || trip.destination?.name || 'Destination';
  const destinationPhoto = getG8TripDestinationPhoto(destName);
  const galleryPhotos = [
    { activity: `${destName} coastline and beaches`, location: destName, caption: `${destName} coastline` },
    { activity: `${destName} historic landmarks and architecture`, location: destName, caption: `${destName} historic sites` },
    { activity: `${destName} local cuisine and food`, location: destName, caption: `${destName} local food` },
  ].slice(0, destinationPhoto ? 2 : 3);

  const duration = trip.dates?.durationDays || itinerary?.days?.length || 1;
  const travelersCount = trip.travelers?.count || 2;
  const totalBudget = trip.budget?.total || 50000;
  const currency = trip.budget?.currency === 'INR' ? '₹' : (trip.budget?.currency || '₹');

  const formatDate = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const startDateFormatted = formatDate(trip.dates?.startDate);
  const endDateFormatted = formatDate(trip.dates?.endDate);
  const hasDates = Boolean(startDateFormatted && endDateFormatted);

  return (
    <Card className="relative overflow-hidden p-6 space-y-5">
      {/* Top Row: Status & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DED3C2] dark:border-[#3A362F]">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" size="sm">
            {trip.status?.toUpperCase() || 'PLANNING'}
          </Badge>
          <span className="rounded-md border border-[#DED3C2] bg-[#EFE8DA] px-2.5 py-1 font-mono text-xs font-semibold text-[#24231F] dark:border-[#3A362F] dark:bg-[#2E2B25] dark:text-[#F3EEE3]">
            ID: {trip.shareSettings?.shareCode || trip._id?.slice(-6) || 'TPS-882'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isReadOnly && onSaveTrip && (
            <Button variant="outline" size="sm" icon={Bookmark} onClick={onSaveTrip}>
              Save Itinerary
            </Button>
          )}

          <Button variant="outline" size="sm" icon={Printer} onClick={onExportTrip || (() => window.print())}>
            Export / Print
          </Button>

          {!isReadOnly && (
            <Button variant="outline" size="sm" icon={Share2} onClick={onShareTrip}>
              Share link
            </Button>
          )}

          {onInviteGroup && (
            <Button variant="teal" size="sm" icon={Users} onClick={onInviteGroup}>
              Invite group
            </Button>
          )}

          {onBookFlights && (
            <Button variant="teal" size="sm" icon={Plane} onClick={onBookFlights}>
              Flight Corridors
            </Button>
          )}
        </div>
      </div>

      {/* Main Title & Photo Gallery Strip */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B85C3B] dark:text-[#E8A87C]">
            <span>{originName}</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#8A8173]" aria-hidden="true" />
            <span>{destName}</span>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3] tracking-tight">
            {trip.title || `${duration}-Day Journey to ${destName}`}
          </h1>
        </div>

        {(galleryPhotos.length > 0 || destinationPhoto) && (
          <div className="grid grid-cols-3 gap-2.5">
            {destinationPhoto && (
              <figure className="overflow-hidden rounded-lg border border-[#DED3C2] bg-[#F6F1E8] dark:border-[#3A362F] dark:bg-[#1F1D19]">
                <img
                  src={getProxiedImageUrl(destinationPhoto)}
                  alt={`${destName} destination`}
                  className="h-20 w-full object-cover sm:h-24"
                  decoding="async"
                />
                <figcaption className="truncate px-2 py-1.5 text-[11px] font-medium text-[#6B6257] dark:text-[#C4BCAF]">
                  {destName}
                </figcaption>
              </figure>
            )}
            {galleryPhotos.map((activity) => (
              <figure
                key={activity.caption}
                className="overflow-hidden rounded-lg border border-[#DED3C2] bg-[#F6F1E8] dark:border-[#3A362F] dark:bg-[#1F1D19]"
              >
                <ActivityPhoto
                  activity={activity}
                  destination={destName}
                  activityKey={`trip-header-${destName}-${activity.caption}`}
                  className="h-20 w-full object-cover sm:h-24"
                />
                <figcaption className="truncate px-2 py-1.5 text-[11px] font-medium text-[#6B6257] dark:text-[#C4BCAF]">
                  {activity.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* Structured Info Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#DED3C2] dark:border-[#3A362F] text-xs">
        <div className="space-y-1">
          <span className="text-[#6B6257] dark:text-[#C4BCAF] font-medium flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C]" />
            Travel Dates
          </span>
          {hasDates ? (
            <p className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3] text-sm">
              {startDateFormatted} to {endDateFormatted}
            </p>
          ) : (
            <span className="text-[#9C4A2E] dark:text-[#FFB68C] font-semibold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              Dates to be confirmed
            </span>
          )}
        </div>

        <div className="space-y-1">
          <span className="text-[#6B6257] dark:text-[#C4BCAF] font-medium flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C]" />
            Total Duration
          </span>
          <p className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3] text-sm">
            {duration} Days ({Math.max(1, duration - 1)} Nights)
          </p>
        </div>

        <div className="space-y-1">
          <span className="text-[#6B6257] dark:text-[#C4BCAF] font-medium flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C]" />
            Travelers
          </span>
          <p className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3] text-sm">{travelersCount} Traveler(s)</p>
        </div>

        <div className="space-y-1">
          <span className="text-[#6B6257] dark:text-[#C4BCAF] font-medium flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C]" />
            Estimated Budget
          </span>
          <p className="font-mono font-bold text-[#1B4332] dark:text-[#E8A87C] text-sm">
            {currency}{totalBudget.toLocaleString('en-IN')}
          </p>
        </div>
      </div>
    </Card>
  );
};

export default TripHeader;
