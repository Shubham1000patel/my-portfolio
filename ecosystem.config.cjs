/**
 * PM2 Ecosystem Configuration
 * 
 * PM2 is a process manager that keeps our app running as a background
 * daemon. It automatically restarts the app if it crashes.
 * 
 * Usage:
 *   pm2 start ecosystem.config.cjs   → Start the app
 *   pm2 stop webapp                  → Stop the app
 *   pm2 restart webapp               → Restart the app
 *   pm2 logs webapp --nostream       → View logs
 *   pm2 list                         → See all running apps
 */

module.exports = {
  apps: [
    {
      name: 'webapp',
      script: 'npx',
      // 
      // --d1=DB        : Bind the D1 database with binding name "DB"
      // --local        : Use local SQLite (no network, no Cloudflare account needed)
      // --ip 0.0.0.0   : Listen on all network interfaces (required for sandbox access)
      // --port 3000    : Use port 3000
      //
      args: 'wrangler pages dev dist --d1=shubham-portfolio-db --local --ip 0.0.0.0 --port 3000',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      watch: false,        // Don't use PM2's file watching (wrangler handles hot reload)
      instances: 1,        // Run single instance in development
      exec_mode: 'fork',   // Use fork mode (not cluster) for dev
      autorestart: true,   // Restart on crash
      max_restarts: 5,     // Max restart attempts before giving up
      min_uptime: '5s'     // Consider started if up for 5+ seconds
    }
  ]
}
