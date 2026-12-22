import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Paketi sa native/Node zavisnostima se ne bundle-uju
  serverExternalPackages: ["bcrypt", "pdf-parse", "mammoth", "pg"],
};

export default nextConfig;
