// export function getSiteUrl() {
//   const configured = process.env.NEXT_PUBLIC_SITE_URL || "https://incineratormetal.com";
//   return configured.replace(/\/$/, "");
// }

export function getSiteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.incineratormetal.com";
  return configured.replace(/\/+$/, "");
}
