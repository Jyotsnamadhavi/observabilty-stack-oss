# Observability Demo Project

This project demonstrates open-source observability tools for a shipment tracking app, including:
- **Prometheus** (metrics collection & alerting)
- **Grafana** (dashboard visualization)
- **ELK Stack** (log aggregation)
- **Jaeger** (distributed tracing)

## Concepts
### Prometheus
Prometheus is a time-series database and monitoring system that collects metrics from applications via HTTP endpoints. It uses a pull-based model where Prometheus scrapes /metrics endpoints every few seconds to gather data. Metrics are stored in its built-in time-series database with efficient compression and retention policies. We can also add persisitent storage. Prometheus uses PromQL (Prometheus Query Language) for powerful metric queries and supports alerting rules to trigger notifications when thresholds are exceeded.

### Grafana
Grafana is a visualization layer that queries external data sources. Grafana stores only dashboard configurations, user preferences, and data source connections in its internal SQLite database (or PostgreSQL/MySQL in production). 
The actual metrics data comes from Prometheus, logs from Elasticsearch, and traces from Jaeger. Grafana acts as a unified dashboard that queries multiple data sources in real-time to display charts and graphs.

##Logstash

## Other tools
Tools like New Relic, Datadog, and Splunk provide similar features, but they are paid services with high costs. Open-source solutions (OSS) give us more control as we scale, keep data on our servers, enable custom dashboards, and aren't limited by vendor-specific features.
---
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Backend       │    │   Prometheus    │    │   Grafana       │
│   (Node.js)     │───▶│   (Metrics)     │───▶│   (Metrics      │
│                 │    │                 │    │    Dashboard)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │
         │ (logs)
         ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Logstash      │───▶│  Elasticsearch  │───▶│   Kibana        │
│   (Log Proc)    │    │   (Log Store)   │    │   (Log Search)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │
         │ (traces)
         ▼
┌─────────────────┐
│   Jaeger        │
│   (Tracing)     │
└─────────────────┘

## Folder Structure
```
observability/
  frontend/   # React app (UI for shipment status)
  backend/    # Node.js Express API (metrics, logs, tracing)
  docker-compose.yml
  prometheus.yml
  alert.rules.yml
  logstash.conf
  grafana-shipment-dashboard.json
  README.md
```



## Quick Start: One Command (Recommended)

1. **Start Docker Desktop** (make sure Docker is running)
2. **From the `observability/` folder, run:**
   ```bash
   docker-compose up --build
   ```
   This will build and start all services: backend, frontend, Prometheus, Grafana, Elasticsearch, Logstash, Kibana, and Jaeger.

---

## Access the Services
- **Frontend (React app):** [http://localhost:3001](http://localhost:3001)
- **Backend API:** [http://localhost:3000/track/1](http://localhost:3000/track/1)
- **Prometheus:** [http://localhost:9090](http://localhost:9090)
- **Grafana:** [http://localhost:3002](http://localhost:3002)
- **Kibana:** [http://localhost:5601](http://localhost:5601)
- **Jaeger:** [http://localhost:16686](http://localhost:16686)

---

## How It Works
- **Frontend** lets you enter a shipment ID and see its status (calls backend API)
- **Backend** exposes `/track/:shipmentId` and `/metrics` (Prometheus), logs to stdout (Logstash), and is instrumented for tracing (Jaeger)
- **Prometheus** scrapes backend metrics and triggers alerts (see `alert.rules.yml`)
- **Grafana** visualizes metrics (import `grafana-shipment-dashboard.json`)
- **Logstash/Elasticsearch/Kibana** aggregate and visualize logs
- **Jaeger** shows distributed traces

---

## Customizing & Exploring
- **Prometheus Alerts:** Edit `alert.rules.yml` for custom alerting
- **Grafana Dashboards:** Import or edit `grafana-shipment-dashboard.json` in Grafana
- **Logstash Pipeline:** Edit `logstash.conf` to change log ingestion
- **Tracing:** View traces in Jaeger UI

---

## Stopping Everything
Press `Ctrl+C` in the terminal, or run:
```bash
docker-compose down
```

---

## Troubleshooting
- Make sure Docker Desktop is running
- If ports are in use, stop other services or change ports in `docker-compose.yml`
- For logs, use `docker-compose logs <service>`

---

## Next Steps
- Try breaking the backend to trigger alerts
- Add more endpoints or metrics
- Explore logs in Kibana and traces in Jaeger

---

