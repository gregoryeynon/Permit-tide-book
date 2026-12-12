// Link previews (iMessage, WhatsApp, Facebook) use the absolute URLs baked into
// index.html. This rewrites https://permit-tide-book.netlify.app/ to whichever
// host served the page, so the logo preview keeps working after a rename or on
// a custom domain.
import type { Config, Context } from "@netlify/edge-functions";

const BAKED_IN = "https://permit-tide-book.netlify.app/";

export default async (req: Request, context: Context) => {
  const res = await context.next();
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;

  const origin = new URL(req.url).origin + "/";
  if (origin === BAKED_IN) return res;

  const html = (await res.text()).split(BAKED_IN).join(origin);
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(html, { status: res.status, headers });
};

export const config: Config = { path: ["/", "/index.html"] };
