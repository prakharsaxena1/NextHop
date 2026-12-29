// Loads variables from .env into process.env for local development.
// On Vercel this file isn't used — env vars come from project settings.
import 'dotenv/config';

import app from './lib/app.js';

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
  console.log(
    'MONGODB_URI loaded:',
    process.env.MONGODB_URI ? 'yes' : 'NO — check your .env file'
  );
});
