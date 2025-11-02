# Deployment Guide & Infrastructure

## Overview
This guide provides comprehensive deployment instructions for the PropertyPro platform, covering development, staging, and production environments with a focus on cost efficiency, scalability, and operational excellence.

## Infrastructure Architecture

### 1. Development Environment

```yaml
# docker-compose.dev.yml
version: '3.8'

services:
  # Database
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: propertypro_dev
      POSTGRES_USER: dev_user
      POSTGRES_PASSWORD: dev_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_dev_data:/var/lib/postgresql/data
      - ./database/init:/docker-entrypoint-initdb.d
    
  # Redis for caching and sessions
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis_dev_data:/data
  
  # Backend API
  api:
    build:
      context: ./backend
      dockerfile: Dockerfile.dev
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=postgresql://dev_user:dev_password@postgres:5432/propertypro_dev
      - REDIS_URL=redis://redis:6379
      - ENVIRONMENT=development
      - DEBUG=true
    volumes:
      - ./backend:/app
      - /app/node_modules
    depends_on:
      - postgres
      - redis
    command: ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
  
  # Frontend (Next.js)
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:8000
      - NEXT_PUBLIC_WS_URL=ws://localhost:8000/ws
    volumes:
      - ./frontend:/app
      - /app/node_modules
      - /app/.next
    command: ["npm", "run", "dev"]

volumes:
  postgres_dev_data:
  redis_dev_data:
```

### 2. Production Infrastructure (AWS)

```yaml
# infrastructure/aws/main.tf
terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
  
  backend "s3" {
    bucket = "propertypro-terraform-state"
    key    = "production/terraform.tfstate"
    region = "us-east-1"
  }
}

provider "aws" {
  region = var.aws_region
  
  default_tags {
    tags = {
      Environment = var.environment
      Project     = "PropertyPro"
      ManagedBy   = "Terraform"
    }
  }
}

# VPC and Networking
module "vpc" {
  source = "terraform-aws-modules/vpc/aws"
  
  name = "propertypro-${var.environment}"
  cidr = "10.0.0.0/16"
  
  azs             = ["us-east-1a", "us-east-1b", "us-east-1c"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]
  
  enable_nat_gateway = true
  enable_vpn_gateway = true
  enable_dns_hostnames = true
  enable_dns_support = true
  
  tags = {
    Terraform = "true"
    Environment = var.environment
  }
}

# EKS Cluster
module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "~> 19.0"
  
  cluster_name    = "propertypro-${var.environment}"
  cluster_version = "1.28"
  
  vpc_id                         = module.vpc.vpc_id
  subnet_ids                     = module.vpc.private_subnets
  cluster_endpoint_public_access = true
  
  # EKS Managed Node Groups
  eks_managed_node_groups = {
    main = {
      name = "propertypro-main"
      
      instance_types = ["t3.medium"]
      
      min_size     = 2
      max_size     = 10
      desired_size = 3
      
      disk_size = 50
      disk_type = "gp3"
      
      labels = {
        Environment = var.environment
        NodeGroup   = "main"
      }
      
      taints = {}
    }
    
    # Dedicated node group for client agents (if needed)
    agents = {
      name = "propertypro-agents"
      
      instance_types = ["t3.small"]
      
      min_size     = 0
      max_size     = 5
      desired_size = 1
      
      labels = {
        Environment = var.environment
        NodeGroup   = "agents"
        Workload    = "client-agents"
      }
      
      taints = {
        dedicated = {
          key    = "client-agents"
          value  = "true"
          effect = "NO_SCHEDULE"
        }
      }
    }
  }
}

# RDS Database
resource "aws_db_subnet_group" "main" {
  name       = "propertypro-${var.environment}"
  subnet_ids = module.vpc.private_subnets
  
  tags = {
    Name = "PropertyPro DB subnet group"
  }
}

resource "aws_db_instance" "main" {
  identifier = "propertypro-${var.environment}"
  
  engine         = "postgres"
  engine_version = "15.3"
  instance_class = var.db_instance_class
  
  allocated_storage     = 100
  max_allocated_storage = 1000
  storage_type          = "gp3"
  storage_encrypted     = true
  
  db_name  = "propertypro"
  username = "propertypro"
  password = var.db_password
  
  vpc_security_group_ids = [aws_security_group.rds.id]
  db_subnet_group_name   = aws_db_subnet_group.main.name
  
  backup_retention_period = 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"
  
  deletion_protection = var.environment == "production"
  skip_final_snapshot = var.environment != "production"
  
  performance_insights_enabled = true
  monitoring_interval         = 60
  monitoring_role_arn        = aws_iam_role.rds_enhanced_monitoring.arn
  
  tags = {
    Name = "PropertyPro ${title(var.environment)} Database"
  }
}

# ElastiCache for Redis
resource "aws_elasticache_subnet_group" "main" {
  name       = "propertypro-${var.environment}"
  subnet_ids = module.vpc.private_subnets
}

resource "aws_elasticache_replication_group" "main" {
  replication_group_id       = "propertypro-${var.environment}"
  description                = "PropertyPro Redis cluster"
  
  node_type            = "cache.t3.micro"
  port                 = 6379
  parameter_group_name = "default.redis7"
  
  num_cache_clusters = 2
  
  subnet_group_name  = aws_elasticache_subnet_group.main.name
  security_group_ids = [aws_security_group.redis.id]
  
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  
  log_delivery_configuration {
    destination      = aws_cloudwatch_log_group.redis.name
    destination_type = "cloudwatch-logs"
    log_format      = "text"
    log_type        = "slow-log"
  }
}
```

### 3. Kubernetes Deployments

```yaml
# k8s/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: propertypro
  labels:
    name: propertypro
    environment: production

---
# k8s/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: propertypro-config
  namespace: propertypro
data:
  DATABASE_HOST: "propertypro-production.cluster-xyz.us-east-1.rds.amazonaws.com"
  REDIS_HOST: "propertypro-production.cache.amazonaws.com"
  ENVIRONMENT: "production"
  LOG_LEVEL: "info"

---
# k8s/secret.yaml
apiVersion: v1
kind: Secret
metadata:
  name: propertypro-secrets
  namespace: propertypro
type: Opaque
data:
  DATABASE_PASSWORD: <base64-encoded-password>
  OPENAI_API_KEY: <base64-encoded-key>
  SENDGRID_API_KEY: <base64-encoded-key>
  JWT_SECRET: <base64-encoded-secret>

---
# k8s/backend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: propertypro-backend
  namespace: propertypro
spec:
  replicas: 3
  selector:
    matchLabels:
      app: propertypro-backend
  template:
    metadata:
      labels:
        app: propertypro-backend
    spec:
      containers:
      - name: backend
        image: propertypro/backend:latest
        ports:
        - containerPort: 8000
        env:
        - name: DATABASE_URL
          value: "postgresql://propertypro:$(DATABASE_PASSWORD)@$(DATABASE_HOST):5432/propertypro"
        - name: DATABASE_PASSWORD
          valueFrom:
            secretKeyRef:
              name: propertypro-secrets
              key: DATABASE_PASSWORD
        - name: DATABASE_HOST
          valueFrom:
            configMapKeyRef:
              name: propertypro-config
              key: DATABASE_HOST
        - name: REDIS_URL
          value: "redis://$(REDIS_HOST):6379"
        - name: REDIS_HOST
          valueFrom:
            configMapKeyRef:
              name: propertypro-config
              key: REDIS_HOST
        - name: OPENAI_API_KEY
          valueFrom:
            secretKeyRef:
              name: propertypro-secrets
              key: OPENAI_API_KEY
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 8000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8000
          initialDelaySeconds: 5
          periodSeconds: 5

---
# k8s/backend-service.yaml
apiVersion: v1
kind: Service
metadata:
  name: propertypro-backend-service
  namespace: propertypro
spec:
  selector:
    app: propertypro-backend
  ports:
    - protocol: TCP
      port: 80
      targetPort: 8000
  type: ClusterIP

---
# k8s/frontend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: propertypro-frontend
  namespace: propertypro
spec:
  replicas: 2
  selector:
    matchLabels:
      app: propertypro-frontend
  template:
    metadata:
      labels:
        app: propertypro-frontend
    spec:
      containers:
      - name: frontend
        image: propertypro/frontend:latest
        ports:
        - containerPort: 3000
        env:
        - name: NEXT_PUBLIC_API_URL
          value: "https://api.propertypro.com"
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "200m"

---
# k8s/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: propertypro-ingress
  namespace: propertypro
  annotations:
    kubernetes.io/ingress.class: alb
    alb.ingress.kubernetes.io/scheme: internet-facing
    alb.ingress.kubernetes.io/target-type: ip
    alb.ingress.kubernetes.io/certificate-arn: arn:aws:acm:us-east-1:123456789:certificate/xyz
    alb.ingress.kubernetes.io/ssl-redirect: '443'
spec:
  rules:
  - host: app.propertypro.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: propertypro-frontend-service
            port:
              number: 80
  - host: api.propertypro.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: propertypro-backend-service
            port:
              number: 80
```

### 4. CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/deploy.yml
name: Deploy PropertyPro

on:
  push:
    branches: [main, staging]
  pull_request:
    branches: [main]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: test_password
          POSTGRES_DB: propertypro_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432
      
      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 6379:6379
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Set up Python
      uses: actions/setup-python@v4
      with:
        python-version: '3.11'
    
    - name: Install backend dependencies
      run: |
        cd backend
        pip install -r requirements.txt
        pip install pytest pytest-asyncio pytest-cov
    
    - name: Run backend tests
      env:
        DATABASE_URL: postgresql://postgres:test_password@localhost:5432/propertypro_test
        REDIS_URL: redis://localhost:6379
        ENVIRONMENT: testing
      run: |
        cd backend
        pytest --cov=. --cov-report=xml
    
    - name: Set up Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '18'
        cache: 'npm'
        cache-dependency-path: frontend/package-lock.json
    
    - name: Install frontend dependencies
      run: |
        cd frontend
        npm ci
    
    - name: Run frontend tests
      run: |
        cd frontend
        npm run test:ci
    
    - name: Build frontend
      run: |
        cd frontend
        npm run build
    
    - name: Upload coverage to Codecov
      uses: codecov/codecov-action@v3

  build-and-push:
    needs: test
    runs-on: ubuntu-latest
    if: github.event_name == 'push'
    
    permissions:
      contents: read
      packages: write
    
    strategy:
      matrix:
        component: [backend, frontend, agent]
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Log in to Container Registry
      uses: docker/login-action@v3
      with:
        registry: ${{ env.REGISTRY }}
        username: ${{ github.actor }}
        password: ${{ secrets.GITHUB_TOKEN }}
    
    - name: Extract metadata
      id: meta
      uses: docker/metadata-action@v5
      with:
        images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/${{ matrix.component }}
        tags: |
          type=ref,event=branch
          type=ref,event=pr
          type=sha
          type=raw,value=latest,enable={{is_default_branch}}
    
    - name: Build and push Docker image
      uses: docker/build-push-action@v5
      with:
        context: ./${{ matrix.component }}
        push: true
        tags: ${{ steps.meta.outputs.tags }}
        labels: ${{ steps.meta.outputs.labels }}

  deploy-staging:
    needs: build-and-push
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/staging'
    
    environment:
      name: staging
      url: https://staging.propertypro.com
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v4
      with:
        aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
        aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        aws-region: us-east-1
    
    - name: Update kubeconfig
      run: |
        aws eks update-kubeconfig --name propertypro-staging --region us-east-1
    
    - name: Deploy to staging
      run: |
        kubectl set image deployment/propertypro-backend backend=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/backend:${{ github.sha }} -n propertypro-staging
        kubectl set image deployment/propertypro-frontend frontend=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/frontend:${{ github.sha }} -n propertypro-staging
        kubectl rollout status deployment/propertypro-backend -n propertypro-staging
        kubectl rollout status deployment/propertypro-frontend -n propertypro-staging
    
    - name: Run smoke tests
      run: |
        ./scripts/smoke-tests.sh https://staging.propertypro.com

  deploy-production:
    needs: build-and-push
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    environment:
      name: production
      url: https://app.propertypro.com
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v4
      with:
        aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
        aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        aws-region: us-east-1
    
    - name: Update kubeconfig
      run: |
        aws eks update-kubeconfig --name propertypro-production --region us-east-1
    
    - name: Deploy to production (Blue-Green)
      run: |
        # Create new deployment with green suffix
        kubectl apply -f k8s/production/
        kubectl set image deployment/propertypro-backend-green backend=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/backend:${{ github.sha }} -n propertypro
        kubectl set image deployment/propertypro-frontend-green frontend=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/frontend:${{ github.sha }} -n propertypro
        
        # Wait for green deployment to be ready
        kubectl rollout status deployment/propertypro-backend-green -n propertypro
        kubectl rollout status deployment/propertypro-frontend-green -n propertypro
        
        # Run health checks on green deployment
        ./scripts/health-check.sh green
        
        # Switch traffic to green deployment
        kubectl patch service propertypro-backend-service -p '{"spec":{"selector":{"version":"green"}}}' -n propertypro
        kubectl patch service propertypro-frontend-service -p '{"spec":{"selector":{"version":"green"}}}' -n propertypro
        
        # Wait and verify
        sleep 30
        ./scripts/health-check.sh production
        
        # Clean up old blue deployment
        kubectl delete deployment propertypro-backend-blue propertypro-frontend-blue -n propertypro --ignore-not-found=true
        
        # Rename green to blue for next deployment
        kubectl patch deployment propertypro-backend-green -p '{"spec":{"selector":{"matchLabels":{"version":"blue"}},"template":{"metadata":{"labels":{"version":"blue"}}}}}' -n propertypro
        kubectl patch deployment propertypro-frontend-green -p '{"spec":{"selector":{"matchLabels":{"version":"blue"}},"template":{"metadata":{"labels":{"version":"blue"}}}}}' -n propertypro
```

### 5. Monitoring & Observability

```yaml
# k8s/monitoring/prometheus.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: prometheus-config
  namespace: propertypro
data:
  prometheus.yml: |
    global:
      scrape_interval: 15s
      evaluation_interval: 15s
    
    rule_files:
      - "/etc/prometheus/rules/*.yml"
    
    scrape_configs:
      - job_name: 'kubernetes-pods'
        kubernetes_sd_configs:
          - role: pod
        relabel_configs:
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
            action: keep
            regex: true
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_path]
            action: replace
            target_label: __metrics_path__
            regex: (.+)
      
      - job_name: 'propertypro-backend'
        static_configs:
          - targets: ['propertypro-backend-service:80']
        metrics_path: /metrics
        scrape_interval: 10s
      
      - job_name: 'node-exporter'
        kubernetes_sd_configs:
          - role: endpoints
        relabel_configs:
          - source_labels: [__meta_kubernetes_endpoints_name]
            action: keep
            regex: node-exporter

---
# k8s/monitoring/grafana-dashboard.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: propertypro-dashboard
  namespace: propertypro
data:
  dashboard.json: |
    {
      "dashboard": {
        "title": "PropertyPro Platform Metrics",
        "panels": [
          {
            "title": "Request Rate",
            "type": "graph",
            "targets": [
              {
                "expr": "rate(http_requests_total[5m])",
                "legendFormat": "{{method}} {{endpoint}}"
              }
            ]
          },
          {
            "title": "Response Time",
            "type": "graph", 
            "targets": [
              {
                "expr": "histogram_quantile(0.95, http_request_duration_seconds_bucket)",
                "legendFormat": "95th percentile"
              }
            ]
          },
          {
            "title": "Active Client Agents",
            "type": "stat",
            "targets": [
              {
                "expr": "sum(active_client_agents)",
                "legendFormat": "Active Agents"
              }
            ]
          },
          {
            "title": "Procurement Success Rate",
            "type": "stat",
            "targets": [
              {
                "expr": "rate(procurement_requests_total{status=\"successful\"}[5m]) / rate(procurement_requests_total[5m]) * 100",
                "legendFormat": "Success Rate %"
              }
            ]
          }
        ]
      }
    }
```

### 6. Cost Optimization Scripts

```bash
#!/bin/bash
# scripts/cost-optimization.sh

# Scale down non-production environments during off-hours
scale_down_staging() {
    echo "Scaling down staging environment..."
    
    # Scale down deployments
    kubectl scale deployment propertypro-backend --replicas=1 -n propertypro-staging
    kubectl scale deployment propertypro-frontend --replicas=1 -n propertypro-staging
    
    # Scale down EKS node group
    aws eks update-nodegroup-config \
        --cluster-name propertypro-staging \
        --nodegroup-name propertypro-main \
        --scaling-config minSize=1,maxSize=3,desiredSize=1
    
    echo "Staging environment scaled down"
}

scale_up_staging() {
    echo "Scaling up staging environment..."
    
    # Scale up EKS node group first
    aws eks update-nodegroup-config \
        --cluster-name propertypro-staging \
        --nodegroup-name propertypro-main \
        --scaling-config minSize=2,maxSize=10,desiredSize=2
    
    # Wait for nodes to be ready
    sleep 120
    
    # Scale up deployments
    kubectl scale deployment propertypro-backend --replicas=2 -n propertypro-staging
    kubectl scale deployment propertypro-frontend --replicas=2 -n propertypro-staging
    
    echo "Staging environment scaled up"
}

# Check if it's business hours (9 AM - 6 PM EST, Monday-Friday)
current_hour=$(TZ=America/New_York date +%H)
current_day=$(date +%u)  # 1=Monday, 7=Sunday

if [ $current_day -ge 1 ] && [ $current_day -le 5 ] && [ $current_hour -ge 9 ] && [ $current_hour -lt 18 ]; then
    echo "Business hours detected"
    scale_up_staging
else
    echo "Off hours detected"
    scale_down_staging
fi
```

### 7. Backup & Recovery

```bash
#!/bin/bash
# scripts/backup.sh

# Database backup
backup_database() {
    local env=$1
    local timestamp=$(date +%Y%m%d_%H%M%S)
    local backup_file="propertypro_${env}_${timestamp}.sql"
    
    echo "Creating database backup: $backup_file"
    
    pg_dump $DATABASE_URL > /tmp/$backup_file
    
    # Upload to S3
    aws s3 cp /tmp/$backup_file s3://propertypro-backups/database/$env/$backup_file
    
    # Encrypt and store locally
    gpg --cipher-algo AES256 --compress-algo 1 --s2k-mode 3 \
        --s2k-digest-algo SHA512 --s2k-count 65536 --force-mdc \
        --encrypt --armor --recipient backups@propertypro.com \
        /tmp/$backup_file
    
    # Clean up
    rm /tmp/$backup_file
    
    echo "Database backup completed"
}

# Configuration backup
backup_configs() {
    local env=$1
    local timestamp=$(date +%Y%m%d_%H%M%S)
    
    echo "Backing up Kubernetes configurations..."
    
    # Export all configurations
    kubectl get all -o yaml -n propertypro > /tmp/k8s_backup_${env}_${timestamp}.yaml
    kubectl get configmaps,secrets -o yaml -n propertypro >> /tmp/k8s_backup_${env}_${timestamp}.yaml
    
    # Upload to S3
    aws s3 cp /tmp/k8s_backup_${env}_${timestamp}.yaml s3://propertypro-backups/configs/$env/
    
    # Clean up
    rm /tmp/k8s_backup_${env}_${timestamp}.yaml
    
    echo "Configuration backup completed"
}

# Perform backups
ENV=${1:-production}
backup_database $ENV
backup_configs $ENV

# Clean up old backups (keep 30 days)
aws s3 ls s3://propertypro-backups/database/$ENV/ | grep -v PRE | awk '{print $4}' | \
    while read file; do
        file_date=$(echo $file | grep -o '[0-9]\{8\}' | head -1)
        if [ $(($(date +%s) - $(date -d $file_date +%s))) -gt $((30 * 24 * 60 * 60)) ]; then
            echo "Deleting old backup: $file"
            aws s3 rm s3://propertypro-backups/database/$ENV/$file
        fi
    done
```

This deployment guide provides a complete infrastructure setup that can scale from development to enterprise production while maintaining cost efficiency and operational excellence.