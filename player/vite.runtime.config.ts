import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({publicDir:false,build:{ target:'es2022',outDir:'public/runtime',emptyOutDir:true,
 rollupOptions:{input:Object.fromEntries(["three-webgpu", "three-tsl", "gltf-loader", "transform-controls", "room-kit", "falling", "room-layout"].map(name=>[name,resolve(__dirname,`runtime/${name}.ts`)])),preserveEntrySignatures:'strict',
 output:{format:'es',entryFileNames:'[name].js',chunkFileNames:'chunks/[name]-[hash].js'}}}});
