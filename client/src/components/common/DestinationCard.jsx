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
      className={`group rounded-lg bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] overflow-hidden shadow-soft transition-all duration-150 hover:shadow-card hover:-translate-y-0.5 flex flex-col h-full ${className}`}
    >
      <div className="aspect-[4/3] overflow-hidden bg-[#EFEAE2] dark:bg-[#1B2638] relative">
        <img
          src={coverImg}
          alt={name}
          onError={(e) => {
            if (!e.currentTarget.dataset.fallbackApplied) {
              e.currentTarget.dataset.fallbackApplied = '1';
              e.currentTarget.src = '/images/stitch/dest_hampi_heritage.jpg';
            }
          }}
          className="w-full h-full object-cover transition-transform duration-image-zoom ease-image-zoom group-hover:scale-[1.03]"
          loading="lazy"
        />

        <div className="absolute top-3 left-3">
          <Badge variant="neutral" size="sm" className="bg-white/95 dark:bg-[#151F2E]/95 text-[#1B4332] dark:text-[#90D2D0]">
            {categoryName}
          </Badge>
        </div>

        {onWishlistToggle && (
          <button
            type="button"
            onClick={handleHeartClick}
            className={`absolute top-3 right-3 p-2 rounded-lg border transition-colors duration-150 shadow-sm ${
              isSaved
                ? 'bg-[#BA1A1A] border-[#BA1A1A] text-white'
                : 'bg-white/95 dark:bg-[#151F2E]/95 border-[#DFD9D0] dark:border-[#2C3A50] text-[#57534E] dark:text-[#C4C6CC] hover:text-[#BA1A1A]'
            }`}
            aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
            title={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        )}

        {destination.rating && (
          <div className="absolute bottom-3 left-3 bg-[#0F1E2E]/90 px-2.5 py-1 rounded-md text-xs font-semibold text-white flex items-center gap-1 tabular-nums">
            <Star className="w-3.5 h-3.5 text-[#D97736] fill-current" />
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
            <h3 className="font-headline text-lg font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] group-hover:text-[#226867] dark:group-hover:text-[#90D2D0] transition-colors">
              {name}
            </h3>
            <span className="font-label text-xs text-[#57534E] dark:text-[#C4C6CC] shrink-0 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
              {destination.state || destination.city || 'India'}
            </span>
          </div>
          <p className="text-sm text-[#57534E] dark:text-[#C4C6CC] line-clamp-2 leading-relaxed">
            {destination.tagline || destination.description || 'Explore routes, local stays, and attractions across India.'}
          </p>
        </div>

        <div className="pt-3 border-t border-[#DFD9D0] dark:border-[#2C3A50] flex flex-wrap items-center justify-between gap-2">
          {budgetDisplay ? (
            <span className="font-mono text-[11px] text-[#78716C] dark:text-[#8E9196]">{budgetDisplay}</span>
          ) : (
            <span className="font-mono text-[11px] text-[#78716C] dark:text-[#8E9196]">India-wide route</span>
          )}
          <div className="flex items-center gap-2">
            {slug && (
              <Link
                to={`/destinations/${slug}`}
                className="rounded-lg bg-[#F5F1EB] dark:bg-[#1B2638] px-3 py-1.5 text-xs font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] hover:bg-[#EFEAE2] dark:hover:bg-[#233044] transition-colors"
              >
                Explore
              </Link>
            )}
            <Link
              to={`/plan-trip?destination=${encodeURIComponent(name)}`}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0F1E2E] hover:bg-[#226867] text-white dark:bg-[#90D2D0] dark:text-[#003736] dark:hover:bg-[#ABEFED] px-3 py-1.5 text-xs font-semibold transition-colors"
            >
              <span>Plan this trip</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};

export default DestinationCard;
