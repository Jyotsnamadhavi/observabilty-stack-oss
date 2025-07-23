const winston = require('winston');
const http = require('http');

// Custom HTTP transport for Logstash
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
      // Don't fail the application if Logstash is unavailable
    });

    req.write(logData);
    req.end();
    
    callback();
  }
}

// Winston logger setup with ELK integration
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

module.exports = logger; 