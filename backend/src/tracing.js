const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { JaegerExporter } = require('@opentelemetry/exporter-jaeger');
const { Resource } = require('@opentelemetry/resources');

// OpenTelemetry tracing setup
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

// Initialize tracing
sdk.start();

module.exports = sdk; 