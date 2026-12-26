import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Compass } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import DestinationCard from '../../components/common/DestinationCard';
import DestinationCardSkeleton from '../../components/common/DestinationCardSkeleton';
import EmptyState from '../../components/common/EmptyState';
import useWishlist from '../../hooks/useWishlist';

const Wishlist = () => {
  const { wishlistItems, isLoading, isSaved, toggleWishlist } = useWishlist();

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 border-b border-[#DED3C2] dark:border-[#3A362F] pb-5">
        <div>
          <Badge variant="secondary" size="sm" className="mb-1.5">
            Bookmarked Places
          </Badge>
          <h1 className="font-display text-3xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Saved Wishlist</h1>
          <p className="text-[#6B6257] dark:text-[#C4BCAF] text-sm mt-1">
            Indian destinations you have saved for future trip planning
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-[#6B6257] dark:text-[#C4BCAF] bg-[#EFE8DA] dark:bg-[#2E2B25] border border-[#DED3C2] dark:border-[#3A362F] px-3 py-1.5 rounded-lg">
          {wishlistItems.length} Saved {wishlistItems.length === 1 ? 'Destination' : 'Destinations'}
        </span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 3 }).map((_, i) => (
            <DestinationCardSkeleton key={i} />
          ))}
        </div>
      ) : wishlistItems.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save destinations you would like to explore later while browsing."
          actionLabel="Explore Destinations"
          onAction={() => (window.location.href = '/explore')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {wishlistItems.map((dest) => {
            const id = dest._id || dest.id;
            return (
              <DestinationCard
                key={id}
                destination={dest}
                isSaved={isSaved(id)}
                onWishlistToggle={toggleWishlist}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
