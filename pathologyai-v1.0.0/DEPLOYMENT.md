# PathologyAI Deployment Guide

## Overview

PathologyAI is a comprehensive digital pathology platform for hematological analysis featuring:
- Whole slide imaging support
- AI-powered analysis (VQA, OCR, visual reasoning)
- Human-in-the-Loop (HITL) oversight with RLHF capabilities
- Model fine-tuning and automation features
- Medical-grade professional UI

## Prerequisites

- Docker and Docker Compose installed
- OpenAI API key (for AI features)
- PostgreSQL database (included in docker-compose)
- Optional: Google Cloud Storage account (for slide image storage)

## Quick Start with Docker Compose

1. **Clone/Extract the project files**

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start the application**
   ```bash
   docker-compose up -d
   ```

4. **Access the application**
   - Open http://localhost:5000 in your browser

5. **Initialize the database**
   ```bash
   docker-compose exec app npm run db:push
   ```

## Manual Docker Build

1. **Build the image**
   ```bash
   docker build -t pathologyai:latest .
   ```

2. **Run with external database**
   ```bash
   docker run -d \
     --name pathologyai \
     -p 5000:5000 \
     -e DATABASE_URL="postgresql://user:password@host:5432/dbname" \
     -e SESSION_SECRET="your-secret" \
     -e OPENAI_API_KEY="your-key" \
     pathologyai:latest
   ```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| DATABASE_URL | Yes | PostgreSQL connection string |
| SESSION_SECRET | Yes | Secret for session encryption |
| OPENAI_API_KEY | Yes | OpenAI API key for AI features |
| OPENAI_BASE_URL | No | Custom OpenAI-compatible API endpoint |
| GCS_BUCKET_NAME | No | Google Cloud Storage bucket for slides |
| GCS_PROJECT_ID | No | Google Cloud project ID |
| NODE_ENV | No | Environment (production/development) |
| PORT | No | Application port (default: 5000) |

## Production Deployment

### Using Docker Swarm

```bash
docker stack deploy -c docker-compose.yml pathologyai
```

### Using Kubernetes

Convert docker-compose.yml to Kubernetes manifests:
```bash
kompose convert -f docker-compose.yml
kubectl apply -f .
```

### SSL/TLS Setup

For production, use a reverse proxy (nginx, Traefik) with SSL:

```nginx
server {
    listen 443 ssl;
    server_name your-domain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Database Migrations

Run migrations after deployment:
```bash
docker-compose exec app npm run db:push
```

## Health Checks

The application exposes a health endpoint:
```bash
curl http://localhost:5000/api/health
```

## Monitoring

- Application logs: `docker-compose logs -f app`
- Database logs: `docker-compose logs -f db`

## Backup

### Database Backup
```bash
docker-compose exec db pg_dump -U pathologyai pathologyai > backup.sql
```

### Database Restore
```bash
cat backup.sql | docker-compose exec -T db psql -U pathologyai pathologyai
```

## Troubleshooting

### Container won't start
- Check logs: `docker-compose logs app`
- Verify DATABASE_URL is correct
- Ensure database is healthy: `docker-compose ps`

### Database connection errors
- Wait for database to be ready (health check)
- Verify PostgreSQL credentials
- Check network connectivity

### AI features not working
- Verify OPENAI_API_KEY is set correctly
- Check API key has sufficient credits
- Review application logs for API errors

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    PathologyAI                          │
├─────────────────────────────────────────────────────────┤
│  Frontend (React + Vite)                                │
│  - Dashboard, Cases, Slides, Viewer                     │
│  - Chat, VQA, Automation, Analytics                     │
├─────────────────────────────────────────────────────────┤
│  Backend (Express + Node.js)                            │
│  - RESTful API                                          │
│  - Authentication (OIDC/Session)                        │
│  - AI Integration (OpenAI)                              │
├─────────────────────────────────────────────────────────┤
│  Database (PostgreSQL)                                  │
│  - Users, Cases, Slides, Analyses                       │
│  - Annotations, Chat, Models, Automation                │
│  - Human Feedback (HITL/RLHF)                          │
├─────────────────────────────────────────────────────────┤
│  Storage (Google Cloud Storage)                         │
│  - Slide Images (WSI)                                   │
│  - Annotations, Exports                                 │
└─────────────────────────────────────────────────────────┘
```

## Support

For issues and feature requests, please contact the development team.
