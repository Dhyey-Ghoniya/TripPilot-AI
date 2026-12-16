import React, { useEffect, useState } from 'react';
import { getProxiedImageUrl } from '../../utils/imageUrl';

const DestinationPhoto = ({ destination, src }) => {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = getProxiedImageUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (failed || !resolvedSrc) {
    return <div className="flex h-full w-full items-center justify-center bg-[#e3dac8] text-xs text-stone-600">Photo unavailable</div>;
  }

  return (
    <img
      src={resolvedSrc}
      alt={`${destination} travel destination`}
      className="h-full w-full object-cover"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
};

export default DestinationPhoto;
