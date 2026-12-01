// import type { MetadataRoute } from "next";
// import { getSiteUrl } from "../lib/site-url";

// export default function robots(): MetadataRoute.Robots {
//   const base = getSiteUrl();
//   return {
//     rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }],
//     sitemap: `${base}/sitemap.xml`,
//     host: base,
//   };
// }

import type { MetadataRoute } from "next";
import { getSiteUrl } from "../lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl().replace(/\/+$/, "");
  const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";

  if (!allowIndexing) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}