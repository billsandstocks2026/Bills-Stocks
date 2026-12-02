import { createApp } from './app.js';
import { env } from './lib/env.js';
import { startScheduler } from './jobs/scheduler.js';
const app = createApp();
startScheduler();
app.listen(env.PORT, () => {
    console.log(`Bills & Stocks API server running on http://localhost:${env.PORT}`);
});
