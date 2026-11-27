import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import shared from './shared-imports.json';
export default defineConfig({resolve:{alias:{'@portalverse/core':resolve(__dirname,'packages/core/src')}},
 server:{host:true,port:5180,proxy:{'/ws':{target:'ws://localhost:3010',ws:true},'/api':{target:'http://localhost:3010'}}},
 build:{target:'es2022',rollupOptions:{external:shared}}});
