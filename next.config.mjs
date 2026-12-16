/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};
export default nextConfig;

// Lets `next dev` use Cloudflare bindings locally. Only loaded in development, and only on Node 22+
// (the helper needs newer Node APIs), so production builds work on Node 20 as well.
if (process.env.NODE_ENV === "development" && Number(process.versions.node.split(".")[0]) >= 22) {
  try {
    const { initOpenNextCloudflareForDev } = await import("@opennextjs/cloudflare");
    initOpenNextCloudflareForDev();
  } catch {
    /* optional */
  }
}
