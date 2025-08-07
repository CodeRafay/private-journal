import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: true,
   env: {
       ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH,
       VIEWER_PASSWORD_HASH: process.env.VIEWER_PASSWORD_HASH,
     },
};

export default nextConfig;
