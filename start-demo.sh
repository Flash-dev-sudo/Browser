#!/bin/bash

# AI Browser Demo Startup Script
# This script sets up and starts the complete AI Browser demo environment

echo "🤖 Starting AI Browser Demo Environment..."
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
print_status "Checking prerequisites..."

# Check Docker
if ! command -v docker &> /dev/null; then
    print_error "Docker is not installed. Please install Docker to continue."
    exit 1
fi

# Check Docker Compose
if ! command -v docker-compose &> /dev/null; then
    print_error "Docker Compose is not installed. Please install Docker Compose to continue."
    exit 1
fi

print_success "Prerequisites check passed"

# Environment setup
print_status "Setting up environment..."

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    print_warning "No .env file found. Creating default configuration..."
    cat > .env << EOL
# AI Browser Environment Configuration
OPENAI_API_KEY=your-api-key-here
DEBUG=true
LOG_LEVEL=INFO
ALLOWED_ORIGINS=*

# Demo Configuration
DEMO_MODE=true
EXTENSION_AUTO_RELOAD=true
EOL
    print_success "Created .env file. Please update OPENAI_API_KEY if you want AI features to work."
fi

# Create necessary directories
print_status "Creating necessary directories..."
mkdir -p ./backend/data
mkdir -p ./demo-server/public
mkdir -p ./extension/icons

# Generate simple icons if they don't exist
print_status "Checking extension icons..."
if [ ! -f ./extension/icons/icon16.png ]; then
    print_status "Creating placeholder icons..."
    # Create simple colored squares as placeholders
    convert -size 16x16 xc:#6366f1 ./extension/icons/icon16.png 2>/dev/null || {
        print_warning "ImageMagick not found. Skipping icon generation."
        echo "🤖" > ./extension/icons/icon.txt
    }
    convert -size 48x48 xc:#6366f1 ./extension/icons/icon48.png 2>/dev/null || true
    convert -size 128x128 xc:#6366f1 ./extension/icons/icon128.png 2>/dev/null || true
fi

# Build and start services
print_status "Building and starting services..."

# Stop any existing containers
docker-compose down --remove-orphans 2>/dev/null || true

# Build and start services
if docker-compose up -d --build; then
    print_success "Services started successfully"
else
    print_error "Failed to start services"
    exit 1
fi

# Wait for services to be healthy
print_status "Waiting for services to be ready..."

# Wait for backend
for i in {1..30}; do
    if curl -f http://localhost:8000/api/v1/health >/dev/null 2>&1; then
        print_success "Backend API is ready"
        break
    fi
    if [ $i -eq 30 ]; then
        print_error "Backend API failed to start"
        docker-compose logs ai-browser-backend
        exit 1
    fi
    sleep 2
done

# Wait for demo server
for i in {1..15}; do
    if curl -f http://localhost:3000/ >/dev/null 2>&1; then
        print_success "Demo server is ready"
        break
    fi
    if [ $i -eq 15 ]; then
        print_error "Demo server failed to start"
        docker-compose logs ai-browser-demo
        exit 1
    fi
    sleep 2
done

# Print status
echo
echo "========================================"
print_success "AI Browser Demo is now running!"
echo "========================================"
echo
echo "🌐 Demo Website:     http://localhost:3000"
echo "🔧 API Documentation: http://localhost:8000/docs"
echo "📊 API Health:       http://localhost:8000/api/v1/health"
echo
echo "📁 Extension files are served at: http://localhost:3000/extension/"
echo
print_status "Next steps:"
echo "1. Open the demo website: http://localhost:3000"
echo "2. Follow the installation guide to load the extension"
echo "3. Test the AI features directly from the demo page"
echo
print_warning "Note: AI features require a valid OpenAI API key in the .env file"
echo

# Show logs option
echo "Commands:"
echo "  View logs:     docker-compose logs -f"
echo "  Stop demo:     docker-compose down"
echo "  Restart:       docker-compose restart"
echo "  Rebuild:       docker-compose up -d --build"
echo

# Open browser automatically (optional)
if command -v xdg-open &> /dev/null; then
    read -p "Open demo in browser? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        xdg-open http://localhost:3000
    fi
elif command -v open &> /dev/null; then
    read -p "Open demo in browser? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        open http://localhost:3000
    fi
fi

print_success "AI Browser Demo startup complete!"

# Optional: tail logs
read -p "Show live logs? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Press Ctrl+C to stop viewing logs..."
    docker-compose logs -f
fi