const esbuild = require('esbuild');
const path = require('path');

esbuild.buildSync({
  entryPoints: ['src/lib/standalone-bundle.ts'],
  bundle: true,
  outfile: 'public/assets/supabase.bundle.js',
  minify: true,
  format: 'iife',
  globalName: 'SupabaseBundle',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

console.log('BUNDLE GENERATED: public/assets/supabase.bundle.js');
