import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/clerk-react';
import { Buffer } from 'buffer';
import './index.css';
import App from './App';
import { AuthQueryProvider, AuthCacheBoundary } from './contexts/AuthQueryContext';
import { AuthProvider } from './contexts/AuthContext';
import { ChannelSelectionProvider } from './contexts/ChannelSelectionContext';
import { startBrowserPerformance } from './performance/browserPerformance';
import { PerformanceRouteObserver } from './performance/PerformanceRouteObserver';
import { captureAttributionOnArrival } from './utils/attribution';
import { clerkWords } from './studio/copy/clerk';
import { loadFirstPage } from './routes/publicRouteLoaders';

const PUBLISHABLE_KEY = process.env.REACT_APP_CLERK_PUBLISHABLE_KEY;
if (!PUBLISHABLE_KEY) throw new Error('Missing Clerk Publishable Key');
window.Buffer = window.Buffer || Buffer;

// Record where this visit came from before the router can rewrite the URL.
captureAttributionOnArrival();

loadFirstPage(window.location.pathname);

// Public content renders while Clerk initializes. Private routes guard their own pending identity.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthQueryProvider>
      <BrowserRouter>
        <PerformanceRouteObserver />
        <ClerkProvider publishableKey={PUBLISHABLE_KEY} localization={clerkWords}>
          <AuthProvider>
            <AuthCacheBoundary>
              <ChannelSelectionProvider><App /></ChannelSelectionProvider>
            </AuthCacheBoundary>
          </AuthProvider>
        </ClerkProvider>
      </BrowserRouter>
    </AuthQueryProvider>
  </React.StrictMode>
);
startBrowserPerformance();
