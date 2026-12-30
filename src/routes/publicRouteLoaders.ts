// Shared with intent prefetching; each function retains its own lazy chunk.
export const loadVideoPage = () => import('../studio/site/watch/WatchPage');
export const loadChannelPage = () => import('../studio/site/channels/ChannelPage');
export const loadHomePage = () => import('../studio/site/home/HomePage');
export const loadPassPage = () => import('../studio/site/pass/PassSalePage');
export const loadSiteFrame = () => import('../studio/site/SiteFrame');

/**
 * The first page of a visit is asked for together with its frame. Left to the router, the frame
 * would have to arrive before its page is even requested, which a slow connection feels.
 */
export function loadFirstPage(pathname: string) {
  const page = pathname === '/' ? loadHomePage : /^\/video\/[^/]+\/?$/.test(pathname) ? loadVideoPage : /^\/channel\/[^/]+\/?$/.test(pathname) ? loadChannelPage : /^\/p\/[^/]+\/?$/.test(pathname) ? loadPassPage : null;
  if (page) void Promise.allSettled([loadSiteFrame(), page()]);
}
