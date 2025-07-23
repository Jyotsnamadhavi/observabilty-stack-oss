import React, { useState } from 'react';

// Simple UI to track shipment status by ID
function App() {
  const [shipmentId, setShipmentId] = useState('');
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  // Call backend API to get shipment status
  const trackShipment = async () => {
    setError(null);
    setStatus(null);
    try {
      const res = await fetch(`http://localhost:9302/track/${shipmentId}`);
      if (!res.ok) throw new Error('Not found');
      const data = await res.json();
      setStatus(data.status);
    } catch (err) {
      setError('Shipment not found');
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Shipment Tracker</h1>
      <input
        type="text"
        placeholder="Enter shipment ID"
        value={shipmentId}
        onChange={e => setShipmentId(e.target.value)}
        style={{ width: '70%', marginRight: 8 }}
      />
      <button onClick={trackShipment}>Track</button>
      {status && <div style={{ marginTop: 16 }}>Status: <b>{status}</b></div>}
      {error && <div style={{ marginTop: 16, color: 'red' }}>{error}</div>}
      <hr style={{ margin: '2rem 0' }} />
      <h2>Grafana Dashboard</h2>
      <p>
        Once the stack is running, open <b>Grafana</b> at <code>http://localhost:9300</code>.<br />
        Add Prometheus as a data source (URL: <code>http://prometheus:9090</code> in Docker).<br />
        Import the provided dashboard JSON to visualize backend metrics.
      </p>
    </div>
  );
}

export default App; 