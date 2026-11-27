import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';
export default defineConfig({resolve:{alias:{'@portalverse/core':resolve(__dirname,'sdk')}},test:{include:['src/**/*.test.ts']}});
