// --- Express server for shipment tracking ---
const express = require('express');
const cors = require('cors');
const promClient = require('prom-client');

// Import modules
require('./tracing'); // Initialize OpenTelemetry
const logger = require('./logger');
const { prometheusMiddleware, tracingMiddleware } = require('./middleware');
const routes = require('./routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(prometheusMiddleware);
app.use(tracingMiddleware);

// Collect default Prometheus metrics
promClient.collectDefaultMetrics();

// Routes
app.use('/', routes);

// Start server
const PORT = 3000;
app.listen(PORT, () => {
  logger.info(`Backend listening on port ${PORT}`);
}); 

