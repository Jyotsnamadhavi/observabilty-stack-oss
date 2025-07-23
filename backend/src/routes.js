const express = require('express');
const promClient = require('prom-client');
const shipmentService = require('./service');

const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// API endpoint: Track shipment by ID
router.get('/track/:shipmentId', (req, res) => {
  const { shipmentId } = req.params;
  
  try {
    // Validate shipment ID
    if (!shipmentId || isNaN(shipmentId)) {
      return res.status(400).json({ error: 'Invalid shipment ID', message: 'Shipment ID must be a number' });
    }
    
    const result = shipmentService.trackShipment(shipmentId);
    res.json(result);
  } catch (error) {
    console.error('Error tracking shipment:', error);
    res.status(500).json({ error: 'Tracking failed', message: error.message });
  }
});

// Prometheus metrics endpoint
router.get('/metrics', async (req, res) => {
  res.set('Content-Type', promClient.register.contentType);
  res.end(await promClient.register.metrics());
});

module.exports = router; 