import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, ExternalLink, MapPin, Search } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import hotelService from '../../services/hotelService';
import { getProxiedImageUrl } from '../../utils/imageUrl';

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
      <section className="rounded-xl bg-[#F5F1EB] dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] px-5 py-10 sm:px-10">
        <div className="mx-auto max-w-5xl space-y-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#226867] dark:text-[#90D2D0]">
            India Stays &amp; Accommodation
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#0F1E2E] dark:text-[#F5F1EB] sm:text-5xl">
            Find places to stay across India
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#57534E] dark:text-[#C4C6CC] sm:text-base">
            Browse real Indian hotels, resorts, guest houses, and homestays from OpenStreetMap and Google Places, with matched photos and booking links.
          </p>

          <div className="mx-auto mt-6 grid max-w-4xl gap-4 rounded-xl border border-[#DFD9D0] dark:border-[#2C3A50] bg-white dark:bg-[#0B111A] p-5 text-left shadow-soft sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-6">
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
          <p className="text-xs text-[#78716C] dark:text-[#8E9196]">
            OpenStreetMap is a community directory, not a live hotel availability feed.
          </p>
        </div>
      </section>

      <section className="space-y-5">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
            Places to stay in {destination || 'your destination'}
          </h2>
          <p className="mt-1 text-xs text-[#57534E] dark:text-[#C4C6CC]">
            Listings attributed to{' '}
            <a className="underline hover:text-[#226867]" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              OpenStreetMap contributors
            </a>
            . Photos link to their verified source and license.
          </p>
          {affiliateDisclosure && (
            <p className="mt-1 text-xs text-[#78716C]">
              Some provider links may earn TripPilot a commission at no extra cost to you.
            </p>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col items-center gap-3 py-16 text-sm text-[#57534E] dark:text-[#C4C6CC]">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#226867] border-t-transparent" />
            Searching map listings and matching licensed photos...
          </div>
        ) : searchError ? (
          <Card className="p-10 text-center">
            <Building2 className="mx-auto h-10 w-10 text-[#B95E1E]" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">Could not load stay listings</h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#57534E] dark:text-[#C4C6CC]">{searchError}</p>
            <Button variant="outline" size="sm" onClick={handleSearch} className="mt-4">
              Try again
            </Button>
          </Card>
        ) : hotels.length === 0 ? (
          <Card className="p-10 text-center">
            <Building2 className="mx-auto h-10 w-10 text-[#78716C]" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">No stays matched</h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#57534E] dark:text-[#C4C6CC]">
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
              <Card key={hotel.hotelId || hotel.id || hotel._id || `${hotel.name}-${idx}`} hover padding="p-0" className="flex flex-col overflow-hidden">
                <div className="h-48 w-full overflow-hidden bg-[#EFEAE2] dark:bg-[#1B2638] relative">
                  {photoSrc ? (
                    <img
                      src={photoSrc}
                      alt={hotel.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#78716C]">
                      <Building2 className="h-8 w-8" aria-hidden="true" />
                      <span className="text-xs font-medium">No verified property photo</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#226867] dark:text-[#90D2D0]">
                          {hotel.accommodationType || hotel.category || 'Stay'}
                        </p>
                        <h3 className="font-headline text-base font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
                          {hotel.name}
                        </h3>
                      </div>
                      <span className="shrink-0 rounded-md bg-[#F5F1EB] dark:bg-[#1B2638] border border-[#DFD9D0] dark:border-[#2C3A50] px-2 py-0.5 text-[11px] font-semibold text-[#57534E] dark:text-[#C4C6CC]">
                        {hotel.rating ? `${hotel.rating} ★` : 'OSM Listing'}
                      </span>
                    </div>

                    <p className="flex items-center gap-1 text-xs text-[#57534E] dark:text-[#C4C6CC]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#226867]" aria-hidden="true" />
                      <span>{hotel.address || hotel.city || hotel.destination}</span>
                    </p>

                    {hotel.amenities?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {hotel.amenities.slice(0, 4).map((amenity) => (
                          <span
                            key={amenity}
                            className="rounded-md border border-[#DFD9D0] dark:border-[#2C3A50] bg-[#FAF8F5] dark:bg-[#0B111A] px-2 py-0.5 text-[11px] text-[#57534E] dark:text-[#C4C6CC]"
                          >
                            {amenity}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-[#DFD9D0] dark:border-[#2C3A50] pt-3">
                    <div className="flex items-center justify-between text-xs text-[#78716C]">
                      <span>{hotel.pricePerNight ? `Est. ₹${hotel.pricePerNight.toLocaleString('en-IN')}/night` : 'Availability & price'}</span>
                      <span className="font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">Check provider</span>
                    </div>

                    {hotel.photoAttribution && (
                      <p className="text-[11px] text-[#78716C]">
                        Photo:{' '}
                        <a
                          href={hotel.photoAttribution.licenseUrl || hotel.photoAttribution.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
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
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DFD9D0] dark:border-[#2C3A50] bg-white dark:bg-[#0B111A] px-2.5 py-1.5 text-xs font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] hover:border-[#226867]"
                        >
                          <span>{provider.provider}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ))}
                      <Link
                        to={`/plan-trip?destination=${encodeURIComponent(hotel.destination || destination)}`}
                        className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#226867] dark:text-[#90D2D0] hover:underline"
                      >
                        <span>Add to trip</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default Hotels;
