import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Star,
  Heart,
  Calendar,
  Wallet,
  Compass,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  Info,
  Layers,
  Maximize2,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import Modal from '../../components/common/Modal';
import ImageLightboxModal from '../../components/common/ImageLightboxModal';
import destinationService from '../../services/destinationService';
import attractionService from '../../services/attractionService';
import AttractionCard from '../../components/common/AttractionCard';
import useWishlist from '../../hooks/useWishlist';
import { getProxiedImageUrl } from '../../utils/imageUrl';
import { StaggerItem } from '../../components/common/MotionPrimitives';

const DestinationDetails = () => {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [destination, setDestination] = useState(null);
  const [attractions, setAttractions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const { isSaved, toggleWishlist, isAuthModalOpen, setIsAuthModalOpen } = useWishlist();

  useEffect(() => {
    const fetchDetail = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await destinationService.getDestinationBySlug(slug);
        if (response && response.success && response.data?.destination) {
          const dest = response.data.destination;
          setDestination(dest);

          try {
            const attrRes = await attractionService.getAttractionsByDestination(dest._id, { limit: 6 });
            if (attrRes.success && attrRes.data?.attractions) {
              setAttractions(attrRes.data.attractions);
            }
          } catch (attrErr) {
            console.warn('Could not load destination attractions:', attrErr);
          }
        } else {
          setError(response?.message || 'Destination not found');
        }
      } catch (err) {
        setError(err.customMessage || err.message || 'Failed to load destination details');
      } finally {
        setIsLoading(false);
      }
    };
    fetchDetail();
  }, [slug]);

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <LoadingState message="Loading destination details..." />
      </div>
    );
  }

  if (error || !destination) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <ErrorState
          title="Destination Not Found"
          message={error || "The destination you're looking for doesn't exist."}
          onRetry={() => navigate('/explore')}
        />
      </div>
    );
  }

  const destId = destination._id || destination.id;
  const saved = isSaved(destId);

  const galleryImages = [
    destination.coverImage,
    ...(destination.images || []),
  ].filter(Boolean);

  const budget = destination.estimatedBudget || {};
  const bestTime = destination.bestTimeToVisit || {};
  const duration = destination.averageDuration || { minDays: 3, maxDays: 5 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-10 pb-20">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B6257] dark:text-[#C4BCAF] hover:text-[#24231F] dark:hover:text-[#EFE8DA]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Explore India</span>
        </Link>
        <Badge variant="secondary" size="sm">Dynamically Resolved Indian Destination</Badge>
      </div>

      {/* Hero Cover & Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 group rounded-2xl overflow-hidden border border-[#DED3C2] dark:border-[#3A362F] aspect-[16/10] bg-[#E8DDCC] dark:bg-[#2E2B25] shadow-card animate-scaleIn">
          <img
            src={getProxiedImageUrl(destination.coverImage)}
            alt={destination.name}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4 animate-fadeUp animation-delay-100">
          <span className="text-xs font-semibold text-[#B85C3B] dark:text-[#E8A87C] uppercase tracking-wider flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            {[destination.city, destination.state, destination.country].filter(Boolean).join(', ')}
          </span>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
            {destination.name}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            {(destination.categories || []).map((cat) => (
              <Badge key={cat} variant="neutral" size="sm">{cat}</Badge>
            ))}
            {destination.rating && (
              <Badge variant="accent" size="sm">
                <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                <span>{destination.rating} ({destination.reviewCount || 0})</span>
              </Badge>
            )}
          </div>

          <p className="text-sm sm:text-base text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed">
            {destination.shortDescription || destination.description}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-[#EFE8DA] dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-3.5">
              <span className="text-[11px] font-medium text-[#6B6257] dark:text-[#C4BCAF] block">Recommended Stay</span>
              <span className="font-mono text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                {duration.minDays} - {duration.maxDays} Days
              </span>
            </div>
            <div className="rounded-lg bg-[#EFE8DA] dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-3.5">
              <span className="text-[11px] font-medium text-[#6B6257] dark:text-[#C4BCAF] block">Est. Daily Budget</span>
              <span className="font-mono text-sm font-semibold text-[#1B4332] dark:text-[#E8A87C]">
                ₹{budget.minPerDay?.toLocaleString('en-IN') || '2,500'} - ₹{budget.maxPerDay?.toLocaleString('en-IN') || '5,000'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={`/plan-trip?destination=${encodeURIComponent(destination.name)}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Plan a Trip Here</span>
            </Link>
            <Button
              variant="outline"
              size="md"
              icon={Heart}
              onClick={() => toggleWishlist(destId, destination.name)}
              className={saved ? 'text-[#BA1A1A] border-[#BA1A1A]/40' : ''}
            >
              {saved ? 'Saved to Profile' : 'Save Destination'}
            </Button>
          </div>
        </div>
      </section>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Card className="p-6 sm:p-8 space-y-4 animate-fadeUp">
            <h2 className="font-headline text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
              About {destination.name}
            </h2>
            <p className="text-[#6B6257] dark:text-[#C4BCAF] text-sm sm:text-base leading-relaxed whitespace-pre-line">
              {destination.description}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-[#DED3C2] dark:border-[#3A362F] text-xs">
              <div>
                <span className="text-[#8A8173] block font-semibold">Climate</span>
                <span className="font-semibold text-[#24231F] dark:text-[#F3EEE3]">{destination.climate || 'Seasonal'}</span>
              </div>
              <div>
                <span className="text-[#8A8173] block font-semibold">Languages</span>
                <span className="font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                  {(destination.languages || ['Hindi', 'English']).join(', ')}
                </span>
              </div>
              <div>
                <span className="text-[#8A8173] block font-semibold">Local Transport</span>
                <span className="font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                  {destination.localTransport || 'Taxis, rentals'}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#DED3C2] dark:border-[#3A362F]">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-lg bg-[#F6E7DD] dark:bg-[#6E3320] text-[#B85C3B] dark:text-[#E8A87C]">
                  <Wallet className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3]">Estimated Daily Budget</h3>
                  <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">Per person per day in INR</p>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-lg font-semibold text-[#1B4332] dark:text-[#E8A87C]">
                  ₹{budget.minPerDay?.toLocaleString('en-IN') || '2,500'} - ₹{budget.maxPerDay?.toLocaleString('en-IN') || '5,000'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#EFE8DA] dark:bg-[#1F1D19] space-y-1">
                <span className="text-[#6B6257] dark:text-[#C4BCAF] font-semibold block">Accommodation</span>
                <span className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                  ₹{budget.accommodation?.min || 1200} - ₹{budget.accommodation?.max || 3000}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#EFE8DA] dark:bg-[#1F1D19] space-y-1">
                <span className="text-[#6B6257] dark:text-[#C4BCAF] font-semibold block">Food &amp; Dining</span>
                <span className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                  ₹{budget.food?.min || 500} - ₹{budget.food?.max || 1200}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#EFE8DA] dark:bg-[#1F1D19] space-y-1">
                <span className="text-[#6B6257] dark:text-[#C4BCAF] font-semibold block">Local Transport</span>
                <span className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                  ₹{budget.localTransport?.min || 300} - ₹{budget.localTransport?.max || 800}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#EFE8DA] dark:bg-[#1F1D19] space-y-1">
                <span className="text-[#6B6257] dark:text-[#C4BCAF] font-semibold block">Activities</span>
                <span className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                  ₹{budget.activities?.min || 200} - ₹{budget.activities?.max || 800}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#8A8173] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Estimated costs are informational and vary with season and travel choices.
            </p>
          </Card>

          <Card className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#DED3C2] dark:border-[#3A362F]">
              <div className="p-2.5 rounded-lg bg-[#FFEDE5] dark:bg-[#753400]/60 text-[#9C4A2E] dark:text-[#FFB68C]">
                <Calendar className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3]">Best Time to Visit</h3>
                <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">Seasonal conditions across the year</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="accent" size="md">{bestTime.season || 'Oct - Mar'}</Badge>
              <span className="text-sm font-medium text-[#24231F] dark:text-[#F3EEE3]">
                {(bestTime.months || ['October', 'November', 'December', 'January']).join(', ')}
              </span>
            </div>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed">
              {bestTime.description || 'Comfortable weather for outdoor exploration, scenic drives, and local dining.'}
            </p>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Card className="p-6 space-y-3">
              <h3 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1B4332] dark:text-[#E8A87C]" aria-hidden="true" />
                <span>Travel Tips</span>
              </h3>
              <ul className="space-y-2 text-xs text-[#6B6257] dark:text-[#C4BCAF] list-disc pl-4">
                {(destination.travelTips || [
                  'Carry valid Indian government photo ID for check-ins and permits.',
                  'Pre-book local transport during peak festival and holiday weeks.',
                  'Carry modest UPI + cash backup for smaller towns and hill routes.',
                ]).map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </Card>

            <Card className="p-6 space-y-3">
              <h3 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                <span>Safety &amp; Local Info</span>
              </h3>
              <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed">
                {destination.safetyInformation || 'Standard Indian travel precautions apply. Confirm road and weather updates before remote hill or monsoon routes.'}
              </p>
            </Card>
          </div>
        </div>

        <div className="space-y-6 animate-fadeUp animation-delay-100">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline font-semibold text-base text-[#24231F] dark:text-[#F3EEE3] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#B85C3B]" aria-hidden="true" />
                <span>Photo Gallery</span>
              </h3>
              <span className="font-mono text-xs text-[#8A8173]">{galleryImages.length} Photos</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {galleryImages.map((img, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => {
                    setLightboxIndex(idx);
                    setIsLightboxOpen(true);
                  }}
                  className="relative h-28 rounded-lg overflow-hidden cursor-pointer group border border-[#DED3C2] dark:border-[#3A362F]"
                >
                  <img
                    src={getProxiedImageUrl(img)}
                    alt={`${destination.name} gallery ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-[#24231F]/20 group-hover:bg-[#24231F]/40 transition flex items-center justify-center text-white opacity-0 group-hover:opacity-100">
                    <Maximize2 className="w-4 h-4" aria-hidden="true" />
                  </div>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-6 bg-[#24231F] text-white space-y-4 border-[#24231F]">
            <h3 className="font-headline text-xl font-semibold text-white">Ready to visit {destination.name}?</h3>
            <p className="text-xs text-stone-300 leading-relaxed">
              Generate a geographically clustered itinerary with matched photos, nearby stays, dining picks, and INR budgets.
            </p>
            <Link to={`/plan-trip?destination=${encodeURIComponent(destination.name)}`} className="block">
              <Button variant="teal" size="md" icon={Sparkles} className="w-full">
                Plan Trip to {destination.name}
              </Button>
            </Link>
          </Card>
        </div>
      </div>

      {attractions && attractions.length > 0 && (
        <Card className="p-6 space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[#DED3C2] dark:border-[#3A362F] pb-4">
            <div>
              <h2 className="font-headline text-xl font-semibold text-[#24231F] dark:text-[#F3EEE3] flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                <span>Things To Do in {destination.name}</span>
              </h2>
              <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">Attractions and experiences resolved around this destination.</p>
            </div>
            <Link
              to={`/explore/attractions?destination=${encodeURIComponent(destination.slug || destination.name)}`}
              className="text-xs font-semibold text-[#B85C3B] dark:text-[#E8A87C] hover:underline"
            >
              View All Places ({attractions.length}+)
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {attractions.map((attraction, idx) => (
              <StaggerItem key={attraction._id} index={idx} className="h-full">
                <AttractionCard attraction={attraction} />
              </StaggerItem>
            ))}
          </div>
        </Card>
      )}

      <ImageLightboxModal
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        images={galleryImages}
        currentIndex={lightboxIndex}
        onNavigate={setLightboxIndex}
      />

      <Modal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        title="Sign in Required"
        maxWidth="max-w-sm"
      >
        <div className="text-center space-y-4 py-2">
          <h4 className="font-headline font-semibold text-base text-[#24231F] dark:text-[#F3EEE3]">
            Save to your Wishlist
          </h4>
          <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
            Sign in to bookmark destinations to your personal India travel wishlist.
          </p>
          <div className="pt-2 flex flex-col gap-2">
            <Link to="/login">
              <Button variant="primary" size="md" className="w-full">Log In</Button>
            </Link>
            <Link to="/register">
              <Button variant="outline" size="md" className="w-full">Create Account</Button>
            </Link>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default DestinationDetails;
