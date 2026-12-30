#!/bin/bash

# Security Fixes Verification Script
# This script checks that all security fixes are in place

echo "═══════════════════════════════════════════════════════════════"
echo "  Security Fixes Verification"
echo "═══════════════════════════════════════════════════════════════"
echo ""

PASS=0
FAIL=0

# Function to check if a string exists in a file
check_file_contains() {
    local file=$1
    local search=$2
    local description=$3
    
    if grep -q "$search" "$file" 2>/dev/null; then
        echo "✅ $description"
        ((PASS++))
    else
        echo "❌ $description"
        ((FAIL++))
    fi
}

# Function to check if a file exists
check_file_exists() {
    local file=$1
    local description=$2
    
    if [ -f "$file" ]; then
        echo "✅ $description"
        ((PASS++))
    else
        echo "❌ $description"
        ((FAIL++))
    fi
}

echo "Checking Mass Assignment Fixes..."
check_file_contains "src/controllers/enroll.ts" "boyName, guardianName, guardianContact" "Enroll controller whitelists fields"
check_file_contains "src/controllers/enroll.ts" 'status: "NEW"' "Enroll controller forces NEW status"
check_file_contains "src/controllers/volunteer.ts" "name, email, phone, areaOfInterest" "Volunteer controller whitelists fields"
check_file_contains "src/controllers/volunteer.ts" 'status: "NEW"' "Volunteer controller forces NEW status"
echo ""

echo "Checking Donation Fixes..."
check_file_contains "src/controllers/donations.ts" "frontendUrls" "Donation controller parses FRONTEND_URL"
check_file_contains "src/controllers/donations.ts" "/donate/success" "Donation callback points to /donate/success"
check_file_contains "src/controllers/donations.ts" "ongoing" "Donation handles pending/ongoing status"
check_file_contains "src/controllers/donations.ts" "channel:" "Donation stores safe metadata only"
echo ""

echo "Checking Analytics Fixes..."
check_file_contains "src/controllers/analytics.ts" 'sameSite: "none"' "Analytics uses sameSite: none"
check_file_contains "src/controllers/analytics.ts" "secure: true" "Analytics uses secure: true"
check_file_contains "src/controllers/analytics.ts" "toISOString.*split" "Analytics groups by day"
echo ""

echo "Checking CORS Fixes..."
check_file_contains "src/index.ts" "statusCode.*403" "CORS returns 403 for blocked origins"
echo ""

echo "Checking Upload Error Handling..."
check_file_contains "src/controllers/upload.ts" "status(400)" "Upload returns 400 on error"
echo ""

echo "Checking Settings Validation..."
check_file_contains "src/types/validation.ts" "regex.*a-zA-Z0-9_" "Settings keys validated"
echo ""

echo "Checking Seed Security..."
check_file_contains "src/prisma/seed.ts" "ADMIN_PASSWORD environment variable is required" "Seed requires ADMIN_PASSWORD"
check_file_contains "src/prisma/seed.ts" "length < 12" "Seed enforces 12 char minimum"
echo ""

echo "Checking Migrations..."
check_file_exists "prisma/migrations/0_init/migration.sql" "Baseline migration exists"
echo ""

echo "Checking Environment Documentation..."
check_file_exists "../frontend/.env.example" "Frontend .env.example exists"
if [ -f "../frontend/.env.example" ]; then
    check_file_contains "../frontend/.env.example" "INTERNAL_API_URL" ".env.example documents INTERNAL_API_URL"
fi
echo ""

echo "Checking Gitignore..."
check_file_contains "../.gitignore" "progress" "Progress file excluded from git"
echo ""

echo "═══════════════════════════════════════════════════════════════"
echo "  Results"
echo "═══════════════════════════════════════════════════════════════"
echo "✅ Passed: $PASS"
echo "❌ Failed: $FAIL"
echo ""

if [ $FAIL -eq 0 ]; then
    echo "🎉 All security fixes verified!"
    exit 0
else
    echo "⚠️  Some fixes may be missing. Review the failed checks above."
    exit 1
fi
