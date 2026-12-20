// Sends X-Robots-Tag: noindex on Netlify hostnames only.
// therealpressure.com (and local dev) stay indexable. Deploy previews,
// branch deploys, and the *.netlify.app site URL are all covered because
// those hosts end in .netlify.app.
//
// Form POSTs are returned as Netlify sent them. Rebuilding that response
// copied content-encoding and content-length onto a body the runtime had
// already decoded, and the browser then failed the fetch. The quote page
// showed that as "We couldn't send your request."
export default async (request, context) => {
  const response = await context.next();
  if (request.method !== "GET" && request.method !== "HEAD") return response;

  const host = new URL(request.url).hostname.toLowerCase();
  if (!host.endsWith(".netlify.app")) return response;

  const headers = new Headers(response.headers);
  headers.delete("content-encoding");
  headers.delete("content-length");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
