import React from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, Heart, ArrowRight } from 'lucide-react';
import Badge from '../ui/Badge';
import { getProxiedImageUrl } from '../../utils/imageUrl';

const DestinationCard = ({
  destination,
  isSaved = false,
  onWishlistToggle,
  className = '',
}) => {
  if (!destination) return null;

  const destId = destination._id || destination.id;
  const slug = destination.slug || destination.id;
  const name = destination.name || destination.title;
  const coverImg = getProxiedImageUrl(
    destination.coverImage ||
      destination.imageUrl ||
      '/images/stitch/dest_hampi_heritage.jpg'
  );

  const categoryName =
    Array.isArray(destination.categories) && destination.categories.length > 0
      ? destination.categories[0]
      : destination.category || 'India';

  let budgetDisplay = '';
  if (typeof destination.estimatedBudget === 'object' && destination.estimatedBudget?.minPerDay) {
    budgetDisplay = `Est. Rs. ${destination.estimatedBudget.minPerDay.toLocaleString('en-IN')}-${destination.estimatedBudget.maxPerDay.toLocaleString('en-IN')}/day`;
  } else if (typeof destination.estimatedBudget === 'string') {
    budgetDisplay = destination.estimatedBudget;
  }

  const handleHeartClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onWishlistToggle) {
      onWishlistToggle(destId, name);
    }
  };

  return (
    <article
      className={`group rounded-xl bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] overflow-hidden shadow-soft transition-all duration-300 hover:shadow-card hover:-translate-y-1 hover:border-[#B85C3B]/35 dark:hover:border-[#E8A87C]/30 flex flex-col h-full ${className}`}
    >
      <div className="aspect-[4/3] overflow-hidden bg-[#E8DDCC] dark:bg-[#2E2B25] relative">
        <img
          src={coverImg}
          alt={name}
          onError={(e) => {
            if (!e.currentTarget.dataset.fallbackApplied) {
              e.currentTarget.dataset.fallbackApplied = '1';
              e.currentTarget.src = '/images/stitch/dest_hampi_heritage.jpg';
            }
          }}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#24231F]/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" aria-hidden="true" />

        <div className="absolute top-3 left-3">
          <Badge variant="neutral" size="sm" className="bg-white/95 dark:bg-[#25231E]/95 text-[#8A4A2F] dark:text-[#E8A87C] backdrop-blur">
            {categoryName}
          </Badge>
        </div>

        {onWishlistToggle && (
          <button
            type="button"
            onClick={handleHeartClick}
            className={`absolute top-3 right-3 p-2 rounded-lg border transition-all duration-200 shadow-sm hover:scale-105 ${
              isSaved
                ? 'bg-[#BA1A1A] border-[#BA1A1A] text-white'
                : 'bg-white/95 dark:bg-[#25231E]/95 border-[#DED3C2] dark:border-[#443F37] text-[#6B6257] dark:text-[#C4BCAF] hover:text-[#BA1A1A]'
            }`}
            aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
            title={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        )}

        {destination.rating && (
          <div className="absolute bottom-3 left-3 bg-[#24231F]/90 backdrop-blur px-2.5 py-1 rounded-md text-xs font-semibold text-white flex items-center gap-1 tabular-nums">
            <Star className="w-3.5 h-3.5 text-[#F5A65B] fill-current" />
            <span>{destination.rating}</span>
            {destination.reviewCount !== undefined && (
              <span className="text-white/75 font-normal">({destination.reviewCount})</span>
            )}
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3] group-hover:text-[#B85C3B] dark:group-hover:text-[#E8A87C] transition-colors duration-200">
              {name}
            </h3>
            <span className="font-label text-xs text-[#6B6257] dark:text-[#C4BCAF] shrink-0 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              {destination.state || destination.city || 'India'}
            </span>
          </div>
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] line-clamp-2 leading-relaxed">
            {destination.tagline || destination.description || 'Explore routes, local stays, and attractions across India.'}
          </p>
        </div>

        <div className="pt-3 border-t border-[#DED3C2] dark:border-[#3A362F] flex flex-wrap items-center justify-between gap-2">
          {budgetDisplay ? (
            <span className="font-mono text-[11px] text-[#8A8173] dark:text-[#9A9184]">{budgetDisplay}</span>
          ) : (
            <span className="font-mono text-[11px] text-[#8A8173] dark:text-[#9A9184]">India-wide route</span>
          )}
          <div className="flex items-center gap-2">
            {slug && (
              <Link
                to={`/destinations/${slug}`}
                className="rounded-lg bg-[#EFE8DA] dark:bg-[#2E2B25] px-3 py-1.5 text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#F6E7DD] dark:hover:bg-[#B85C3B]/25 transition-colors duration-200"
              >
                Explore
              </Link>
            )}
            <Link
              to={`/plan-trip?destination=${encodeURIComponent(name)}`}
              className="inline-flex items-center gap-1 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] dark:hover:bg-[#F2C4A4] px-3 py-1.5 text-xs font-semibold transition-colors duration-200"
            >
              <span>Plan this trip</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};

export default DestinationCard;
