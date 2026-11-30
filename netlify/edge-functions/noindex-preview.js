// Sends X-Robots-Tag: noindex on Netlify hostnames only.
// therealpressure.com (and local dev) stay indexable. Deploy previews,
// branch deploys, and the *.netlify.app site URL are all covered because
// those hosts end in .netlify.app. robots.txt stays Allow: / so the
// production domain is not blocked when DNS moves.
export default async (request, context) => {
  const response = await context.next();
  const host = new URL(request.url).hostname.toLowerCase();
  if (!host.endsWith(".netlify.app")) return response;

  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
