// Loaded first by server.js so Sentry can instrument Express and pg.
require('dotenv').config();
require('./config/sentry').initSentry();
