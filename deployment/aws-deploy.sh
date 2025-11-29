#!/bin/bash

# AWS EC2 deployment script for Deepfake Detection API

echo "🚀 Starting AWS EC2 deployment..."

# Configuration
APP_NAME="deepfake-detector"
DOCKER_IMAGE="deepfake-detector:latest"
CONTAINER_NAME="deepfake-api"
PORT=8000

# Build Docker image
echo "📦 Building Docker image..."
docker build -t $DOCKER_IMAGE -f deployment/Dockerfile .

# Stop and remove existing container
echo "🛑 Stopping existing container..."
docker stop $CONTAINER_NAME 2>/dev/null || true
docker rm $CONTAINER_NAME 2>/dev/null || true

# Run new container
echo "🏃 Starting new container..."
docker run -d \
  --name $CONTAINER_NAME \
  -p $PORT:8000 \
  --restart unless-stopped \
  -v $(pwd)/models:/app/models \
  $DOCKER_IMAGE

# Check if container is running
if docker ps | grep -q $CONTAINER_NAME; then
    echo "✅ Container is running successfully!"
    echo "🌐 API available at: http://localhost:$PORT"
    echo "🏥 Health check: http://localhost:$PORT/health"
else
    echo "❌ Container failed to start!"
    docker logs $CONTAINER_NAME
    exit 1
fi

# Optional: Set up nginx reverse proxy
echo "🔧 Setting up nginx reverse proxy..."
sudo tee /etc/nginx/sites-available/$APP_NAME > /dev/null <<EOF
server {
    listen 80;
    server_name your-domain.com;  # Replace with your domain
    
    location / {
        proxy_pass http://localhost:$PORT;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

# Enable site and restart nginx
sudo ln -sf /etc/nginx/sites-available/$APP_NAME /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

echo "🎉 Deployment completed successfully!"
echo "📋 Next steps:"
echo "   1. Upload your trained model to ./models/ directory"
echo "   2. Update API_BASE_URL in frontend and extension"
echo "   3. Configure your domain in nginx config"
echo "   4. Set up SSL certificate with Let's Encrypt"