import {build,context} from 'esbuild';
const opts={entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2020',outfile:'dist/app.js',legalComments:'none',logLevel:'info'};
if(process.argv.includes('--watch')){(await context(opts)).watch();}else await build(opts);
