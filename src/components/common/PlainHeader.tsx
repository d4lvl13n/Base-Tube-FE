import React from 'react';
import { Link } from 'react-router-dom';

/** The top of the few pages that have not moved to the design of the rest of Base.Tube: the way home. */
export default function PlainHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center border-b border-white/10 bg-black px-4">
      <Link to="/" aria-label="Base.Tube, go to the home page" className="flex items-center gap-2 rounded-md text-lg font-semibold text-white">
        <img src="/assets/basetubelogo.png" alt="" width={28} height={28} />
        Base.Tube
      </Link>
    </header>
  );
}
