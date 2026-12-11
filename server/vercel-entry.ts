import { createApp } from "./app";

// Vercel serverless entry: an Express app is a (req, res) handler.
const app = createApp({ enableOrderWatcher: false });
export default app;
