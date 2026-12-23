/** https://seridoviz.com/uygulama?urun=USDTRY opens that product when the app is installed; without the app the site sends the phone to its store. */
export function routeOf(path: string): string {
  if (!/^((https?:\/\/(www\.)?seridoviz\.com)?\/|seridoviz:\/{2,3})uygulama(?=[/?#]|$)/i.test(path)) return path;
  const code = /[?&]urun=([^&#]+)/.exec(path)?.[1];
  if (!code) return '/';
  try {
    return `/urun/${encodeURIComponent(decodeURIComponent(code.replace(/\+/g, ' ')))}`;
  } catch {
    return '/';
  }
}
