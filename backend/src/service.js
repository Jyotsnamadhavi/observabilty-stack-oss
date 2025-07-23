const logger = require('./logger');
const { trace } = require('@opentelemetry/api');

// Shipment tracking service
class ShipmentService {
  constructor() {
    this.shipments = {};
    this.idCounter = 1;
  }

  trackShipment(shipmentId) {
    const tracer = trace.getTracer('shipment-service');
    const span = tracer.startSpan('track_shipment');
    
    try {
      // Business logic for tracking shipments
      const status = ['in transit', 'delivered', 'pending'][shipmentId % 3];
      
      // Add span attributes
      span.setAttribute('shipment.id', shipmentId);
      span.setAttribute('shipment.status', status);
      
      logger.info({ event: 'track', shipmentId, status });
      
      const result = {
        shipmentId,
        status
      };
      
      span.end();
      return result;
    } catch (error) {
      span.recordException(error);
      span.end();
      throw error;
    }
  }

  getShipmentStatus(shipmentId) {
    return this.trackShipment(shipmentId);
  }
}

module.exports = new ShipmentService(); 