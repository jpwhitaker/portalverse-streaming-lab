import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';
export default defineConfig({resolve:{alias:{'@portalverse/core':resolve(__dirname,'packages/core/src')}},test:{environment:'node',include:['tests/**/*.test.ts','packages/server/src/__tests__/*.test.ts']}});
