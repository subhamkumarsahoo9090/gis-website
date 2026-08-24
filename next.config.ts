// import type { NextConfig } from "next";

// const nextConfig: NextConfig = {
//   reactStrictMode: false, // Disable strict mode to prevent double rendering
//   webpack: (config) => {
//     config.externals = [...(config.externals || []), { canvas: "canvas" }];
//     return config;
//   },
// };

// export default nextConfig;
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,

  // ✅ Explicitly disable Turbopack conflict
  turbopack: {},

  webpack: (config) => {
    config.externals = [...(config.externals || []), { canvas: "canvas" }];
    return config;
  },
};

export default nextConfig;
