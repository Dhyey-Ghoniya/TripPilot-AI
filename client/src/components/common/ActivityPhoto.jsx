import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import activityPhotoService from '../../services/activityPhotoService';
import { getProxiedImageUrl } from '../../utils/imageUrl';

const ActivityPhoto = ({ activity, destination, tripId = '', activityKey = '', className = '' }) => {
  const preResolvedUrl = activity?.imageUrl || '';
  const [photo, setPhoto] = useState(
    preResolvedUrl
      ? {
          url: preResolvedUrl,
          sourceUrl: activity.imageSourceUrl || '',
          title: activity.activity || activity.title || 'Location',
          attribution: activity.imageAttribution || '',
          licenseName: activity.imageLicenseName || '',
          licenseUrl: activity.imageLicenseUrl || '',
        }
      : null
  );

  const title = activity?.activity || activity?.title || 'Activity';
  const location = activity?.location || '';

  useEffect(() => {
    if (preResolvedUrl) {
      setPhoto({
        url: preResolvedUrl,
        sourceUrl: activity.imageSourceUrl || '',
        title,
        attribution: activity.imageAttribution || '',
        licenseName: activity.imageLicenseName || '',
        licenseUrl: activity.imageLicenseUrl || '',
      });
      return undefined;
    }

    let active = true;
    setPhoto(null);

    activityPhotoService.findPhoto({ activity: title, location, destination, tripId, activityKey })
      .then((result) => {
        if (active) setPhoto(result);
      })
      .catch(() => {
        if (active) setPhoto(null);
      });

    return () => {
      active = false;
    };
  }, [preResolvedUrl, title, location, destination, tripId, activityKey]);

  if (!photo?.url) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-lg bg-[#EDF0F3] text-[#9A9184] dark:bg-stone-800 dark:text-stone-500 ${className}`}
        aria-label="No verified photo available"
      >
        <ImageIcon className="h-5 w-5" aria-hidden="true" />
        <span className="mt-1 px-1 text-center text-[8px] leading-3">Photo unavailable</span>
      </div>
    );
  }

  return (
    <div className="shrink-0">
      <img
        src={getProxiedImageUrl(photo.url)}
        alt={`${title}${location ? ` in ${location}` : ''}`}
        className={className}
        loading="lazy"
        decoding="async"
      />
      {(photo.sourceUrl || photo.attribution) && (
        <p className="mt-1 max-w-36 truncate text-[9px] leading-3 text-stone-500 dark:text-stone-400">
          {photo.sourceUrl ? (
            <a href={photo.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-stone-400/50">
              {photo.attribution || 'Verified photo source'}
            </a>
          ) : (
            <span>{photo.attribution}</span>
          )}
        </p>
      )}
    </div>
  );
};

export default ActivityPhoto;
