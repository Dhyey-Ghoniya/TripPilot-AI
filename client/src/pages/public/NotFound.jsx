import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home, MapPinOff } from 'lucide-react';
import Button from '../../components/ui/Button';
import { Reveal } from '../../components/common/MotionPrimitives';

const NotFound = () => {
  return (
    <div className="relative overflow-hidden bg-[#F6F1E8] dark:bg-[#171613] min-h-[75vh] flex items-center justify-center px-4 py-16 text-center">
      <div className="pointer-events-none absolute inset-0 bg-editorial-grid opacity-60" aria-hidden="true" />
      <Reveal className="relative max-w-lg mx-auto space-y-6" y={16}>
        <div className="w-20 h-20 rounded-2xl bg-[#F6E7DD] dark:bg-[#B85C3B]/25 text-[#B85C3B] dark:text-[#E8A87C] flex items-center justify-center mx-auto shadow-soft">
          <MapPinOff className="w-9 h-9" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <span className="block font-display text-6xl font-semibold text-gradient-teal tracking-wider">404</span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
            Looks like you&apos;ve taken a wrong turn.
          </h1>
          <p className="text-[#6B6257] dark:text-[#C4BCAF] text-sm max-w-md mx-auto leading-relaxed">
            The destination you&apos;re looking for doesn&apos;t exist or may have moved to a new route.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link to="/">
            <Button variant="primary" size="md" icon={Home}>
              Back Home
            </Button>
          </Link>
          <Link to="/explore">
            <Button variant="outline" size="md" icon={Compass}>
              Explore Destinations
            </Button>
          </Link>
        </div>
      </Reveal>
    </div>
  );
};

export default NotFound;
