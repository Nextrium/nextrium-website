import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Shared workspace packages ship TypeScript source; Next compiles them with the app.
  transpilePackages: ['@nextrium/supabase', '@nextrium/email', '@nextrium/contributions-core', '@nextrium/applications-core', '@nextrium/utils', '@nextrium/brand', '@nextrium/agents-engine'],
}

export default nextConfig
