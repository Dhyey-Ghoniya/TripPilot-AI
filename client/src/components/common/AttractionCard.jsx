import React from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, Clock, Tag, Sparkles, Compass } from 'lucide-react';
import { TiltCard } from './MotionPrimitives';
import { getProxiedImageUrl } from '../../utils/imageUrl';

const AttractionCard = ({ attraction }) => {
  const {
    name,
    slug,
    destination,
    coverImage,
    category,
    type,
    rating,
    reviewCount,
    ticketPrice,
    estimatedVisitDuration,
    tags,
    isFeatured,
    shortDescription,
  } = attraction;

  const destinationName = destination?.name || 'Destination';
  const priceDisplay = ticketPrice?.isFree || ticketPrice?.amount === 0 ? 'Free' : `₹${ticketPrice?.amount?.toLocaleString('en-IN')}`;

  const formatDuration = () => {
    if (!estimatedVisitDuration) return '1-2 hrs';
    const min = Math.round(estimatedVisitDuration.minMinutes / 60 * 10) / 10;
    const max = Math.round(estimatedVisitDuration.maxMinutes / 60 * 10) / 10;
    return `${min}-${max} hrs`;
  };

  return (
    <TiltCard className="h-full rounded-xl">
      <div className="group relative bg-white dark:bg-[#25231E] rounded-xl overflow-hidden border border-[#DED3C2] dark:border-[#3A362F] shadow-soft hover:shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-[#B85C3B]/35 dark:hover:border-[#E8A87C]/30 flex flex-col h-full">
        {/* Cover Image Container */}
        <div className="relative aspect-[16/10] overflow-hidden bg-[#E8DDCC] dark:bg-[#2E2B25]">
          <img
            src={getProxiedImageUrl(coverImage || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80')}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-[1.08] transition-transform duration-700 ease-out"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#24231F]/75 via-transparent to-transparent opacity-80" />


          {isFeatured && (
            <div className="absolute top-3 left-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#D47A45] text-white shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                Featured
              </span>
            </div>
          )}

          <div className="absolute top-3 right-3">
            <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#24231F]/80 text-white border border-white/15 backdrop-blur">
              {category}
            </span>
          </div>

          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
            <div className="flex items-center gap-1 text-stone-200 font-medium truncate">
              <MapPin className="w-3.5 h-3.5 text-[#E8A87C] shrink-0" />
              <span className="truncate">{destinationName}</span>
            </div>
            <div className="flex items-center gap-1 bg-[#24231F]/80 px-2 py-0.5 rounded-md backdrop-blur text-[#F5A65B] font-semibold shrink-0">
              <Star className="w-3.5 h-3.5 fill-[#F5A65B]" />
              <span>{rating ? rating.toFixed(1) : '4.5'}</span>
              <span className="text-stone-400 text-[10px]">({reviewCount || 0})</span>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-5 flex flex-col flex-grow justify-between gap-4">
          <div>
            <Link to={`/explore/attractions/${slug}`} className="block">
              <h3 className="text-lg font-bold text-[#24231F] dark:text-[#F3EEE3] group-hover:text-[#B85C3B] dark:group-hover:text-[#E8A87C] transition-colors duration-200 line-clamp-1">
                {name}
              </h3>
            </Link>
            <p className="mt-1 text-xs text-[#6B6257] dark:text-[#C4BCAF] line-clamp-2 leading-relaxed">
              {shortDescription}
            </p>
          </div>

          {/* Key Details: Price & Duration */}
          <div className="grid grid-cols-2 gap-2 py-2 px-3 rounded-lg bg-[#F6F1E8] dark:bg-[#1F1D19] border border-[#DED3C2] dark:border-[#3A362F] text-xs">
            <div className="flex items-center gap-1.5 text-[#6B6257] dark:text-[#C4BCAF]">
              <Clock className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C] shrink-0" />
              <span>Visit: <strong>{formatDuration()}</strong></span>
            </div>
            <div className="flex items-center justify-end gap-1.5 text-[#6B6257] dark:text-[#C4BCAF]">
              <Tag className="w-3.5 h-3.5 text-[#747653] shrink-0" />
              <span>Ticket: <strong className={ticketPrice?.isFree ? 'text-[#8A4A2F] dark:text-[#A9AB84]' : ''}>{priceDisplay}</strong></span>
            </div>
          </div>

          {/* Tags */}
          {tags && tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.slice(0, 3).map((tag, idx) => (
                <span key={idx} className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#EFE8DA] dark:bg-[#2E2B25] text-[#6B6257] dark:text-[#C4BCAF]">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Action CTA */}
          <div className="pt-2 border-t border-[#DED3C2] dark:border-[#3A362F] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#8A8173] dark:text-[#9A9184]">
              {type || 'Attraction'}
            </span>
            <Link
              to={`/explore/attractions/${slug}`}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#B85C3B] dark:text-[#E8A87C] hover:text-[#24231F] dark:hover:text-white transition-colors"
            >
              <span>Explore Place</span>
              <Compass className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-45" />
            </Link>
          </div>
        </div>
      </div>
    </TiltCard>
  );
};

export default AttractionCard;
