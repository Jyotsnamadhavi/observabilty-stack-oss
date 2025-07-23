const { trace, SpanStatusCode } = require('@opentelemetry/api');
const promClient = require('prom-client');

// Prometheus metrics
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

// Prometheus metrics middleware
const prometheusMiddleware = (req, res, next) => {
  const end = httpRequestDuration.startTimer({ method: req.method, route: req.path });
  res.on('finish', () => {
    httpRequestCounter.inc({ method: req.method, route: req.path, status: res.statusCode });
    end({ status: res.statusCode });
  });
  next();
};

// OpenTelemetry HTTP middleware
const tracingMiddleware = (req, res, next) => {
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
    
    // Set span status based on HTTP status code
    if (res.statusCode >= 400) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: `HTTP ${res.statusCode}` });
    } else {
      span.setStatus({ code: SpanStatusCode.OK });
    }
    
    span.end();
  });
  
  // Error handling
  res.on('error', (error) => {
    span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
    span.recordException(error);
    span.end();
  });
  
  next();
};

module.exports = {
  prometheusMiddleware,
  tracingMiddleware,
  httpRequestCounter,
  httpRequestDuration
}; 