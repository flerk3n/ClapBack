/** Connects the app to the website when it runs inside the phone on the landing page. */
import { useEffect, useRef } from 'react';
import type { SiteEvent } from './site-bridge';

const embedded = typeof window !== 'undefined' && window.parent !== window;

/** Returns false when there is no website around the app to hear it. */
export function tellSite(event: SiteEvent): boolean {
  if (!embedded) return false;
  window.parent.postMessage({ source: 'clapback-app', ...event }, window.location.origin);
  return true;
}

export function useSiteRequests(onOpenBounty: (bountyId: string) => void) {
  const handler = useRef(onOpenBounty);
  useEffect(() => { handler.current = onOpenBounty; });
  useEffect(() => {
    if (!embedded) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.source !== 'clapback-site') return;
      if (event.data.type === 'open-bounty') handler.current(event.data.bountyId);
    };
    window.addEventListener('message', receive);
    tellSite({ type: 'ready' });
    return () => window.removeEventListener('message', receive);
  }, []);
}
