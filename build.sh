#!/bin/bash
# Moonside Build Script
# Builds all components of the Moonside Messenger

set -e

echo "============================================"
echo "  🌙 Moonside Messenger - Build Script"
echo "============================================"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

function build_server() {
    echo -e "${YELLOW}Building Server...${NC}"
    cd server
    
    if [ ! -d "node_modules" ]; then
        echo "Installing server dependencies..."
        npm install
    fi
    
    echo "Server build complete!"
    cd ..
    echo -e "${GREEN}✓ Server ready${NC}"
    echo ""
}

function build_desktop() {
    echo -e "${YELLOW}Building Desktop App...${NC}"
    cd desktop
    
    if [ ! -d "node_modules" ]; then
        echo "Installing desktop dependencies..."
        npm install
    fi
    
    echo "Building Electron app for Windows..."
    npm run build
    
    cd ..
    echo -e "${GREEN}✓ Desktop app built: desktop/dist/${NC}"
    echo ""
}

function build_mobile() {
    echo -e "${YELLOW}Building Mobile APK...${NC}"
    cd mobile
    
    if [ ! -d "node_modules" ]; then
        echo "Installing mobile dependencies..."
        npm install
    fi
    
    echo "Building Android APK..."
    cd android
    ./gradlew assembleRelease
    
    cd ../..
    echo -e "${GREEN}✓ APK built: mobile/android/app/build/outputs/apk/release/${NC}"
    echo ""
}

function main() {
    echo "Select what to build:"
    echo "1) Server only"
    echo "2) Desktop only"
    echo "3) Mobile APK only"
    echo "4) All components"
    echo ""
    read -p "Enter choice (1-4): " choice
    
    case $choice in
        1)
            build_server
            ;;
        2)
            build_desktop
            ;;
        3)
            build_mobile
            ;;
        4)
            build_server
            build_desktop
            build_mobile
            echo -e "${GREEN}============================================${NC}"
            echo -e "${GREEN}  ✓ All components built successfully!${NC}"
            echo -e "${GREEN}============================================${NC}"
            ;;
        *)
            echo -e "${RED}Invalid choice${NC}"
            exit 1
            ;;
    esac
}

main
