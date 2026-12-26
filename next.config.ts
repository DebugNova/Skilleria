import type { NextConfig } from 'next'
const config: NextConfig = {
  poweredByHeader:false, devIndicators:false,
  serverExternalPackages:['@electric-sql/pglite'],
  async headers(){
    return [{source:'/:path*',headers:[
      {key:'Referrer-Policy',value:'no-referrer'},
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Content-Security-Policy',value:"frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"},
      {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}
    ]}]
  }
}
export default config
