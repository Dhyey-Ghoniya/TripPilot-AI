import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, ExternalLink, MapPin, Search } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import hotelService from '../../services/hotelService';
import { getProxiedImageUrl } from '../../utils/imageUrl';
import { Reveal, StaggerItem, TextReveal } from '../../components/common/MotionPrimitives';

const Hotels = () => {
  const [destination, setDestination] = useState('Goa');
  const [propertyType, setPropertyType] = useState('all');
  const [loading, setLoading] = useState(false);
  const [hotels, setHotels] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [affiliateDisclosure, setAffiliateDisclosure] = useState(false);

  const handleSearch = async () => {
    if (!destination.trim()) return;
    setLoading(true);
    setSearchError('');
    try {
      const response = await hotelService.searchHotels({
        destination: destination.trim(),
        accommodationType: propertyType === 'all' ? null : propertyType,
      });
      setHotels(response?.data?.results || []);
      setAffiliateDisclosure(Boolean(response?.data?.affiliateDisclosure));
    } catch (error) {
      console.error('Hotel directory search error:', error);
      setHotels([]);
      setAffiliateDisclosure(false);
      setSearchError(error.response?.data?.message || 'Could not load hotel listings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleSearch();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 pb-20 pt-8 lg:pt-12">
      <Reveal y={16}>
        <section className="relative overflow-hidden rounded-2xl bg-[#EFE8DA] dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] px-5 py-10 sm:px-10">
          <div className="pointer-events-none absolute inset-0 bg-editorial-grid opacity-60" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#B85C3B]/12 blur-3xl" aria-hidden="true" />

          <div className="relative mx-auto max-w-5xl space-y-4 text-center">
            <p className="section-kicker">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              India Stays &amp; Accommodation
            </p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3] sm:text-5xl">
              <TextReveal text="Find places to stay across India" highlightWord="India" highlightClass="text-gradient-teal" />
            </h1>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF] sm:text-base">
              Browse real Indian hotels, resorts, guest houses, and homestays from OpenStreetMap and Google Places, with matched photos and booking links.
            </p>

            <div className="mx-auto mt-6 grid max-w-4xl gap-4 rounded-xl border border-[#DED3C2] dark:border-[#3A362F] bg-white dark:bg-[#1F1D19] p-5 text-left shadow-soft sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-6">
              <Input
                label="Indian Destination"
                placeholder="e.g. Goa, Jaipur, Tirthan Valley, Udaipur"
                icon={MapPin}
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && handleSearch()}
              />
              <Select
                label="Property type"
                value={propertyType}
                onChange={(event) => setPropertyType(event.target.value)}
                options={[
                  { value: 'all', label: 'All stay types' },
                  { value: 'hotel', label: 'Hotels' },
                  { value: 'guest_house', label: 'Guest houses' },
                  { value: 'hostel', label: 'Hostels' },
                  { value: 'motel', label: 'Motels' },
                  { value: 'apartment', label: 'Apartments' },
                ]}
              />
              <Button variant="primary" size="md" icon={Search} isLoading={loading} onClick={handleSearch}>
                Find stays
              </Button>
            </div>
            <p className="text-xs text-[#8A8173] dark:text-[#9A9184]">
              OpenStreetMap is a community directory, not a live hotel availability feed.
            </p>
          </div>
        </section>
      </Reveal>

      <section className="space-y-5">
        <Reveal className="flex flex-col gap-1" y={10}>
          <h2 className="font-headline text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
            Places to stay in {destination || 'your destination'}
          </h2>
          <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
            Listings attributed to{' '}
            <a className="underline hover:text-[#B85C3B] dark:hover:text-[#E8A87C]" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              OpenStreetMap contributors
            </a>
            . Photos link to their verified source and license.
          </p>
          {affiliateDisclosure && (
            <p className="text-xs text-[#8A8173] dark:text-[#9A9184]">
              Some provider links may earn TripPilot a commission at no extra cost to you.
            </p>
          )}
        </Reveal>

        {loading ? (
          <div className="flex flex-col items-center gap-3 py-16 text-sm text-[#6B6257] dark:text-[#C4BCAF]">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#B85C3B] border-t-transparent" />
            Searching map listings and matching licensed photos...
          </div>
        ) : searchError ? (
          <Card className="p-10 text-center">
            <Building2 className="mx-auto h-10 w-10 text-[#9C4A2E]" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">Could not load stay listings</h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#6B6257] dark:text-[#C4BCAF]">{searchError}</p>
            <Button variant="outline" size="sm" onClick={handleSearch} className="mt-4">
              Try again
            </Button>
          </Card>
        ) : hotels.length === 0 ? (
          <Card className="p-10 text-center">
            <Building2 className="mx-auto h-10 w-10 text-[#8A8173]" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">No stays matched</h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#6B6257] dark:text-[#C4BCAF]">
              Try an Indian city or region name, or switch property type to All stay types.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {hotels.map((hotel, idx) => {
              const rawPhoto =
                (typeof hotel.photo === 'string' ? hotel.photo : hotel.photo?.url) ||
                hotel.coverImage ||
                (Array.isArray(hotel.images) ? hotel.images[0] : '') ||
                '';
              const photoSrc = getProxiedImageUrl(rawPhoto);
              const providers = hotel.bookingHandoff?.providers || hotel.bookingOptions || [];
              return (
              <StaggerItem key={hotel.hotelId || hotel.id || hotel._id || `${hotel.name}-${idx}`} index={idx} className="h-full">
                <Card hover padding="p-0" className="group flex flex-col overflow-hidden h-full">
                  <div className="h-48 w-full overflow-hidden bg-[#E8DDCC] dark:bg-[#2E2B25] relative">
                    {photoSrc ? (
                      <img
                        src={photoSrc}
                        alt={hotel.name}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#8A8173]">
                        <Building2 className="h-8 w-8" aria-hidden="true" />
                        <span className="text-xs font-medium">No verified property photo</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#B85C3B] dark:text-[#E8A87C]">
                            {hotel.accommodationType || hotel.category || 'Stay'}
                          </p>
                          <h3 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3] group-hover:text-[#B85C3B] dark:group-hover:text-[#E8A87C] transition-colors duration-200">
                            {hotel.name}
                          </h3>
                        </div>
                        <span className="shrink-0 rounded-md bg-[#EFE8DA] dark:bg-[#2E2B25] border border-[#DED3C2] dark:border-[#443F37] px-2 py-0.5 text-[11px] font-semibold text-[#6B6257] dark:text-[#C4BCAF]">
                          {hotel.rating ? `${hotel.rating} ★` : 'OSM Listing'}
                        </span>
                      </div>

                      <p className="flex items-center gap-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                        <span>{hotel.address || hotel.city || hotel.destination}</span>
                      </p>

                      {hotel.amenities?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {hotel.amenities.slice(0, 4).map((amenity) => (
                            <span
                              key={amenity}
                              className="rounded-md border border-[#DED3C2] dark:border-[#443F37] bg-[#F6F1E8] dark:bg-[#1F1D19] px-2 py-0.5 text-[11px] text-[#6B6257] dark:text-[#C4BCAF]"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 border-t border-[#DED3C2] dark:border-[#3A362F] pt-3">
                      <div className="flex items-center justify-between text-xs text-[#8A8173] dark:text-[#9A9184]">
                        <span>{hotel.pricePerNight ? `Est. ₹${hotel.pricePerNight.toLocaleString('en-IN')}/night` : 'Availability & price'}</span>
                        <span className="font-semibold text-[#24231F] dark:text-[#F3EEE3]">Check provider</span>
                      </div>

                      {hotel.photoAttribution && (
                        <p className="text-[11px] text-[#8A8173] dark:text-[#9A9184]">
                          Photo:{' '}
                          <a
                            href={hotel.photoAttribution.licenseUrl || hotel.photoAttribution.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="underline hover:text-[#B85C3B]"
                          >
                            {hotel.photoAttribution.credit || hotel.photoAttribution.license || 'Source'}
                          </a>
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {providers.slice(0, 2).map((provider) => (
                          <a
                            key={provider.provider}
                            href={provider.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DED3C2] dark:border-[#443F37] bg-white dark:bg-[#1F1D19] px-2.5 py-1.5 text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3] transition-colors duration-200 hover:border-[#B85C3B] hover:text-[#B85C3B] dark:hover:text-[#E8A87C]"
                          >
                            <span>{provider.provider}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ))}
                        <Link
                          to={`/plan-trip?destination=${encodeURIComponent(hotel.destination || destination)}`}
                          className="group/link ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#B85C3B] dark:text-[#E8A87C] hover:underline"
                        >
                          <span>Add to trip</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </Card>
              </StaggerItem>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default Hotels;
