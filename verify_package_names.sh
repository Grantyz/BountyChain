#!/bin/bash

echo "🔍 Verifying Package Name Standardization"
echo "=========================================="

# Check if we're in the right directory
if [ ! -f "contracts/bounty-chain/Cargo.toml" ]; then
    echo "❌ Error: contracts/bounty-chain/Cargo.toml not found. Please run from BountyChain root directory."
    exit 1
fi

echo "📦 Checking package names in Cargo.toml files..."

# Check contracts/bounty-chain/Cargo.toml
echo "🔍 Checking contracts/bounty-chain/Cargo.toml..."
if grep -q 'name = "bounty_chain"' contracts/bounty-chain/Cargo.toml; then
    echo "✅ contracts/bounty-chain/Cargo.toml: name = 'bounty_chain'"
else
    echo "❌ contracts/bounty-chain/Cargo.toml: Incorrect package name"
    grep 'name = ' contracts/bounty-chain/Cargo.toml
    exit 1
fi

echo ""
echo "🧪 Testing build with standardized naming..."

# Test package build
echo "🔨 Building bounty_chain package..."
cd contracts/bounty-chain
if cargo check; then
    echo "✅ bounty_chain package check successful"
else
    echo "❌ bounty_chain package check failed"
    exit 1
fi

# Test WASM build
echo "🔨 Building WASM target..."
if cargo build --release --target wasm32-unknown-unknown; then
    echo "✅ WASM build successful"
else
    echo "❌ WASM build failed"
    exit 1
fi

cd ../..

echo ""
echo "📋 Standardization Summary:"
echo "   ✅ Package name standardized to 'bounty_chain'"
echo "   ✅ Contract builds successfully"
echo "   ✅ WASM target builds successfully"

echo ""
echo "🎉 Package name standardization complete!"

# Show final package name
echo ""
echo "📊 Final Package Name:"
echo "   contracts/bounty-chain/Cargo.toml: $(grep 'name = ' contracts/bounty-chain/Cargo.toml | cut -d'"' -f2)"
