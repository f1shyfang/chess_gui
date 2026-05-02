# Chess GUI Deployment Guide

## Production Deployment Options

### Option 1: Docker (Recommended)

#### Dockerfile for Backend

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY backend/package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy compiled backend
COPY backend/dist ./dist

# Copy chess engine binary
COPY chess_solver/build/chess_engine /usr/local/bin/chess_engine
RUN chmod +x /usr/local/bin/chess_engine

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/health || exit 1

# Start server
ENV ENGINE_PATH=/usr/local/bin/chess_engine
CMD ["node", "dist/server.js"]
```

#### Dockerfile for Frontend

```dockerfile
FROM node:18-alpine as builder

WORKDIR /app

COPY frontend/package*.json ./
RUN npm ci

COPY frontend ./
RUN npm run build

FROM nginx:alpine

COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
```

#### docker-compose.yml

```yaml
version: '3.8'

services:
  backend:
    build:
      context: .
      dockerfile: backend.Dockerfile
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - PORT=3001
      - ENGINE_PATH=/usr/local/bin/chess_engine
      - CHESS_COM_API_BASE=https://api.chess.com/pub
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 10s
      timeout: 3s
      retries: 3

  frontend:
    build:
      context: .
      dockerfile: frontend.Dockerfile
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_API_URL=http://localhost:3001/api
    restart: unless-stopped
    depends_on:
      - backend

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.prod.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - backend
      - frontend
    restart: unless-stopped
```

### Option 2: Heroku Deployment

#### Procfile
```
web: cd backend && npm start
```

#### buildpacks
```bash
heroku buildpacks:add heroku/nodejs
heroku buildpacks:add https://github.com/pkginfo/heroku-buildpack-gcc
```

#### Deploy
```bash
git push heroku main
```

### Option 3: AWS EC2

#### Setup Script

```bash
#!/bin/bash

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install build tools for native modules
sudo apt install -y build-essential python3

# Clone repository
cd /home/ubuntu
git clone <repo-url> chess-gui
cd chess-gui

# Build engine
cd chess_solver/build
cmake ..
make

# Install backend
cd ../../backend
npm ci
npm run build

# Install frontend
cd ../frontend
npm ci
npm run build

# Start with PM2
sudo npm install -g pm2
pm2 start dist/server.js --name "chess-backend"
pm2 save
```

### Nginx Configuration (nginx.conf)

```nginx
upstream backend {
    server localhost:3001;
}

upstream frontend {
    server localhost:3000;
}

server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API
    location /api/ {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health check
    location /health {
        proxy_pass http://backend;
    }
}
```

## Production Checklist

- [ ] Set `NODE_ENV=production` on backend
- [ ] Update `REACT_APP_API_URL` to production backend URL
- [ ] Configure CORS for production domain
- [ ] Set up SSL/TLS certificate
- [ ] Configure logging and monitoring
- [ ] Set up rate limiting on API
- [ ] Add authentication for Chess.com API if needed
- [ ] Set up database for caching (optional Redis)
- [ ] Configure backup strategy
- [ ] Set up CI/CD pipeline
- [ ] Load testing (10+ concurrent users)
- [ ] Monitor engine memory usage
- [ ] Set up error tracking (Sentry)
- [ ] Configure CDN for static assets

## Performance Optimization

### Backend
```typescript
// Add caching middleware
import cacheControl from 'express-cache-control';

app.use(cacheControl({
  maxAge: 3600 // 1 hour
}));

// Add compression
import compression from 'compression';
app.use(compression());

// Connection pooling for Chess.com API
const axiosInstance = axios.create({
  httpAgent: new http.Agent({ keepAlive: true }),
  httpsAgent: new https.Agent({ keepAlive: true }),
});
```

### Frontend
```typescript
// Lazy load components
const GameViewer = lazy(() => import('./components/GameViewer'));

// Virtualize long lists
import { FixedSizeList } from 'react-window';

// Service Worker for offline support
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}
```

## Monitoring

### Backend Monitoring
```bash
# PM2 monitoring
pm2 monit

# Error logging
npm install winston
```

### Frontend Monitoring
```bash
# Sentry integration
npm install @sentry/react
```

## Scaling

For high traffic (1000+ concurrent users):

1. **Horizontal Scaling**
   - Load balance multiple backend instances
   - Use shared session store (Redis)

2. **Caching Layer**
   - Redis for Chess.com API responses
   - Memcached for frequently analyzed positions

3. **Engine Optimization**
   - Run multiple engine instances
   - Load balance analysis requests

4. **Database**
   - PostgreSQL for game history
   - MongoDB for flexible game storage

## Security

- [ ] Rate limit API endpoints
- [ ] Validate all user input
- [ ] Sanitize FEN strings
- [ ] Use HTTPS only
- [ ] Add request logging
- [ ] Monitor for DDoS
- [ ] Regular security updates
- [ ] SQL injection prevention (if using DB)

## Troubleshooting

### High Memory Usage
- Limit engine search depth
- Implement memory pooling
- Monitor with `top` or `htop`

### Slow Analysis
- Check CPU usage
- Verify engine binary optimization flags
- Consider multi-threaded search

### API Timeouts
- Increase timeout limits
- Add request queuing
- Implement circuit breaker pattern
