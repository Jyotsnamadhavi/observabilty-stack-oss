// --- Express server for shipment tracking ---
const express = require('express');
const promClient = require('prom-client');
const winston = require('winston');
const cors = require('cors');
// --- OpenTelemetry tracing setup (Jaeger exporter) ---
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { JaegerExporter } = require('@opentelemetry/exporter-jaeger');
const sdk = new NodeSDK({
  traceExporter: new JaegerExporter({
    host: 'jaeger', // Jaeger container hostname in Docker
    port: 6832,
  }),
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();

const app = express();
app.use(cors()); // Enable CORS for all routes
app.use(express.json());

// --- Winston logger setup ---
const logger = winston.createLogger({
  transports: [new winston.transports.Console()],
  format: winston.format.json(),
});

// --- Prometheus metrics setup ---
const collectDefaultMetrics = promClient.collectDefaultMetrics;
collectDefaultMetrics();
const httpRequestCounter = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status'],
});
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
});

// --- Dummy shipment data ---
const shipments = {};
let idCounter = 1;

// --- Middleware to record metrics ---
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer({ method: req.method, route: req.path });
  res.on('finish', () => {
    httpRequestCounter.inc({ method: req.method, route: req.path, status: res.statusCode });
    end({ status: res.statusCode });
  });
  next();
});

// --- API endpoint: Track shipment by ID ---
app.get('/track/:shipmentId', (req, res) => {
  const { shipmentId } = req.params;
  // Return a fake status for demo
  const status = ['in transit', 'delivered', 'pending'][shipmentId % 3];
  logger.info({ event: 'track', shipmentId, status });
  res.json({ shipmentId, status });
});

// --- Prometheus metrics endpoint ---
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', promClient.register.contentType);
  res.end(await promClient.register.metrics());
});

const PORT = 3000;
app.listen(PORT, () => {
  logger.info(`Backend listening on port ${PORT}`);
}); 