import redirects from "./redirects.json";

async function notFound(url, assets, fallback = new Response("Not Found", { status: 404 })) {
  const lang = url.pathname.match(/^\/([a-z]{2})\//)?.[1];
  for (const page of lang ? [`/${lang}/404`, "/404"] : ["/404"]) {
    const response = await assets.fetch(new URL(page, url));
    if (response.ok) return new Response(response.body, { status: 404, headers: response.headers });
  }
  return fallback;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const key = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
    const target = redirects[key];
    if (target) {
      const location = new URL(target, url);
      location.search = url.search;
      return Response.redirect(location.toString(), 301);
    }
    const response = await env.ASSETS.fetch(request);
    if (response.status === 307 || response.status === 308) {
      return new Response(null, { status: 301, headers: { Location: response.headers.get("Location") } });
    }
    if (response.status !== 404) return response;
    return notFound(url, env.ASSETS, response);
  },
};
