# Observability Demo Project

This project demonstrates open-source observability tools for a shipment tracking app, including:
- **Prometheus** (metrics collection & alerting)
- **Grafana** (dashboard visualization)
- **ELK Stack** (log aggregation)
- **Jaeger & Opentelemetry** (distributed tracing)

## Concepts
### Prometheus
Prometheus is a time-series database and monitoring system that collects metrics from applications via HTTP endpoints. It uses a pull-based model where Prometheus scrapes /metrics endpoints every few seconds to gather data. Metrics are stored in its built-in time-series database with efficient compression and retention policies. We can also add persisitent storage. Prometheus uses PromQL (Prometheus Query Language) for powerful metric queries and supports alerting rules to trigger notifications when thresholds are exceeded.

### Grafana
Grafana is a visualization layer that queries external data sources. Grafana stores only dashboard configurations, user preferences, and data source connections in its internal SQLite database (or PostgreSQL/MySQL in production). 
The actual metrics data comes from Prometheus, logs from Elasticsearch, and traces from Jaeger. Grafana acts as a unified dashboard that queries multiple data sources in real-time to display charts and graphs.

## ELK
ELK = Elasticsearch (database) + Logstash (data processor) + Kibana (UI)
Kibana Dev Tools → GET backend-logs-*/_search → {"query": {"match": {"shipmentId": "22"}}}

We send our logs to Logstash using Winston, which formats the data into structured log entries. Logstash then processes and forwards these logs to Elasticsearch, where they are indexed—though the exact fields used for indexing depend on the Logstash configuration (some are indexed by default, others can be specified in logstash.conf. By default, Elasticsearch indexes all fields in a document unless specified otherwise). Kibana reads from Elasticsearch and provides powerful search and visualization capabilities based on the indexed log data.

## Open Telemetry & jaeger
Open telemtry Wraps HTTP requests automatically. Traces database calls (if using supported DBs). Monitors function calls and execution time. Collects metrics without code changes
jaeger is used to Receives traces from OpenTelemetry .Stores them in its database. Indexes for fast searching. Manages trace retention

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

### **🌐 External Access (Host Ports)**
These are the ports you use from your browser/terminal:

- **Frontend:** [http://localhost:9301](http://localhost:9301)
- **Backend API:** [http://localhost:9302](http://localhost:9302)
- **Prometheus:** [http://localhost:9190](http://localhost:9190)
- **Grafana:** [http://localhost:9300](http://localhost:9300)
- **Kibana:** [http://localhost:9601](http://localhost:9601)
- **Jaeger:** [http://localhost:17686](http://localhost:17686)
- **Elasticsearch:** [http://localhost:9201](http://localhost:9201)
- **Elasticsearch Head:** [http://localhost:9100](http://localhost:9100)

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

## Additional configs
- Use docker , it is easy to setup and really helps you orchestrate all these tools, otherwise its kind of cumbersome to handle each one of them.
- Creating grafana view, for this you may need to ad the data sourc e as Prometheus (url http://prometheus:9090/ )in connections menu. Once that is done, you can import the grafana-shipment-dashboard.json. In case no data is show check the PromQl query and add query ther if empty.
- Viweing data on Kibana, you need to create a data view , and give a pattern for logs simialr to backend * , then you will see all logs from backend
- 

---
## Misc

### ** Port Mapping Explanation**

#### **Docker Port Mapping: `HOST_PORT:CONTAINER_PORT`**
```yaml
# Example from docker-compose.yml
ports:
  - "9302:3000"  # Host:Container
  # ↑           ↑
  # External    Internal
  # Port        Port
```

#### **What This Means:**
- **Host Port (9302):** What you use in browser/curl
- **Container Port (3000):** What the service uses internally
- **Mapping:** `localhost:9302` → `container:3000`

### **Internal Service Communication**

#### **Services Talk Using Container Names:**
```yaml
# Backend connects to Elasticsearch
ELASTICSEARCH_URL=http://elasticsearch:9200
# ↑                    ↑
# Container name       Container port
```

#### **Internal Network:**
- **Backend** → **Elasticsearch:** `elasticsearch:9200`
- **Backend** → **Logstash:** `logstash:5001`
- **Backend** → **Jaeger:** `jaeger:6832`
- **Kibana** → **Elasticsearch:** `elasticsearch:9200`

#### **Why This Works:**
- **Docker Compose** creates internal network
- **Container names** are DNS resolvable
- **Services** use container names, not localhost
- **Isolation** - services can't see host ports

## Coomon Issues while developing this project
### remove cache and rebuild docker containers
docker-compose down
docker system prune -f // reclaims space
docker volume prune -f //reclaims space
docker builder prune -f
docker-compose build --no-cache
docker-compose up -d

### 