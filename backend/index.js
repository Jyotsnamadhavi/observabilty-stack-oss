// --- Express server for shipment tracking ---
const express = require('express');
const promClient = require('prom-client');
const winston = require('winston');
const cors = require('cors');
const http = require('http');
// --- OpenTelemetry tracing setup (Jaeger exporter) ---
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { JaegerExporter } = require('@opentelemetry/exporter-jaeger');
const { Resource } = require('@opentelemetry/resources');

const sdk = new NodeSDK({
  resource: new Resource({
    'service.name': 'backend',
    'service.version': '1.0.0',
    'deployment.environment': 'development',
  }),
  traceExporter: new JaegerExporter({
    host: 'jaeger', // Jaeger container hostname in Docker
    port: 6832,
  }),
  instrumentations: [
    getNodeAutoInstrumentations({
      // Reduce noise from automatic instrumentation
      '@opentelemetry/instrumentation-http': {
        ignoreIncomingPaths: ['/metrics', '/health'],
        ignoreOutgoingUrls: ['http://localhost:9201/health'],
      },
      '@opentelemetry/instrumentation-express': {
        ignoreLayers: ['/metrics', '/health'],
      },
    }),
  ],
});
sdk.start();

const app = express();
app.use(cors()); // Enable CORS for all routes
app.use(express.json());

// --- Custom HTTP transport for Logstash ---
class HTTPTransport extends winston.Transport {
  constructor(options) {
    super(options);
    this.host = options.host || 'logstash';
    this.port = options.port || 5001;
  }

  log(info, callback) {
    const logData = JSON.stringify(info) + '\n';
    
    const options = {
      hostname: this.host,
      port: this.port,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(logData)
      }
    };

    const req = http.request(options, (res) => {
      // Log sent successfully
    });

    req.on('error', (err) => {
      console.error('HTTP transport error:', err.message);
    });

    req.write(logData);
    req.end();
    
    callback();
  }
}

// --- Winston logger setup with ELK integration ---
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    // Console transport (for development)
    new winston.transports.Console({
      format: winston.format.simple()
    }),
    // Custom HTTP transport to Logstash (for ELK stack)
    new HTTPTransport({
      host: 'logstash',
      port: 5001
    })
  ]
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

// --- Prometheus metrics middleware ---
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer({ method: req.method, route: req.path });
  res.on('finish', () => {
    httpRequestCounter.inc({ method: req.method, route: req.path, status: res.statusCode });
    end({ status: res.statusCode });
  });
  next();
});

// --- OpenTelemetry HTTP middleware (Production-ready) ---
app.use((req, res, next) => {
  const { trace } = require('@opentelemetry/api');
  const tracer = trace.getTracer('backend');
  
  // Auto-create span for all HTTP requests
  const span = tracer.startSpan(`${req.method} ${req.route?.path || req.path}`);
  
  // Standard HTTP attributes
  span.setAttribute('http.method', req.method);
  span.setAttribute('http.url', req.url);
  span.setAttribute('http.route', req.route?.path || req.path);
  span.setAttribute('http.target', req.originalUrl);
  span.setAttribute('http.host', req.get('host') || 'localhost:9302');
  span.setAttribute('http.user_agent', req.get('user-agent') || 'unknown');
  
  // Track response
  res.on('finish', () => {
    span.setAttribute('http.status_code', res.statusCode);
    span.setAttribute('http.response_size', res.get('content-length') || 0);
    span.end();
  });
  
  next();
});

// --- API endpoint: Track shipment by ID (Clean, no manual tracing) ---
app.get('/track/:shipmentId', (req, res) => {
  const { shipmentId } = req.params;
  
  // Simple business logic - no manual tracing needed
  const status = ['in transit', 'delivered', 'pending'][shipmentId % 3];
  
  logger.info({ event: 'track', shipmentId, status });
  res.json({ shipmentId, status });
});

// --- Prometheus metrics endpoint ---
// This endpoint exposes all collected metrics in Prometheus format. Prometheus scrapes this endpoint every 5 seconds to collect metrics. Prometheus comes with a built-in time-series database that stores data, metrics in. We can also add persisitent storage.
app.get('/metrics', async (req, res) => {
  // Set the response header to tell Prometheus this is metrics data
  // promClient.register.contentType returns: 'text/plain; version=0.0.4; charset=utf-8'
  // This is the official Prometheus exposition format
  res.set('Content-Type', promClient.register.contentType);
  
  // Collect ALL metrics from the prom-client registry and send them
  // This includes:
  // - http_requests_total (our custom counter)
  // - http_request_duration_seconds (our custom histogram) 
  // - Default Node.js metrics (CPU, memory, etc.)
  // The response will be in Prometheus text format like: Can be seen in the browser http://localhost:9302/metrics
  // # HELP http_requests_total Total HTTP requests
  // # TYPE http_requests_total counter
  // http_requests_total{method="GET",route="/track/123",status="200"} 5
  res.end(await promClient.register.metrics());
});

const PORT = 3000;
app.listen(PORT, () => {
  logger.info(`Backend listening on port ${PORT}`);
}); 

