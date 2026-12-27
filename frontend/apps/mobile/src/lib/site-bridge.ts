/** Native builds are never embedded in the website, so these do nothing. See site-bridge.web.ts. */
export type SiteEvent =
  | { type: 'ready' }
  | { type: 'card'; bountyId: string | null }
  | { type: 'review'; token: string };

export function tellSite(_event: SiteEvent): boolean {
  return false;
}

export function useSiteRequests(_onOpenBounty: (bountyId: string) => void) {}
