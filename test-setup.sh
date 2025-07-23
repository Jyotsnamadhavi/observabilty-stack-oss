#!/bin/bash

echo "🧪 Testing Observability Setup..."
echo "=================================="

# Test backend health
echo "1. Testing Backend Health..."
curl -s http://localhost:9302/health | jq . || echo "Backend not responding"

# Test shipment tracking
echo -e "\n2. Testing Shipment Tracking..."
curl -s http://localhost:9302/track/123 | jq . || echo "Shipment tracking failed"

# Test Prometheus metrics
echo -e "\n3. Testing Prometheus Metrics..."
curl -s http://localhost:9302/metrics | head -10 || echo "Metrics endpoint not responding"

# Test Prometheus scraping
echo -e "\n4. Testing Prometheus Scraping..."
curl -s http://localhost:9190/api/v1/targets | jq '.data.activeTargets[] | select(.labels.job=="backend")' || echo "Prometheus not scraping backend"

# Test Elasticsearch
echo -e "\n5. Testing Elasticsearch..."
curl -s http://localhost:9201/_cluster/health | jq . || echo "Elasticsearch not responding"

# Test Kibana
echo -e "\n6. Testing Kibana..."
curl -s -I http://localhost:9601 | head -1 || echo "Kibana not responding"

# Test Jaeger
echo -e "\n7. Testing Jaeger..."
curl -s -I http://localhost:17686 | head -1 || echo "Jaeger not responding"

# Test Grafana
echo -e "\n8. Testing Grafana..."
curl -s -I http://localhost:9300 | head -1 || echo "Grafana not responding"

echo -e "\n✅ Setup test completed!"
echo -e "\n📊 Access URLs:"
echo "Frontend: http://localhost:9301"
echo "Backend API: http://localhost:9302"
echo "Grafana: http://localhost:9300"
echo "Kibana: http://localhost:9601"
echo "Jaeger: http://localhost:17686"
echo "Prometheus: http://localhost:9190" 