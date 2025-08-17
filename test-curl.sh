#!/bin/bash

# Math Puzzle Racing API - cURL Test Suite
# This script tests all API endpoints using cURL commands

set -e  # Exit on any error

API_BASE="http://localhost:3000/api"
WALLET_ADDRESS="0x14791697260e4c9a71f18484c9f997b308e59325"
SIGNATURE="0x5f6daf2560ba47a8865e8572346d06036e743bd630e862c2303ab70ccbdc6e532de00b53df5eeb0bd9be15c92b6d621f5a89579d299a2b2eef1a2d3af625c1c81b"
NONCE="test-nonce-$(date +%s)"

echo "🧪 Math Puzzle Racing API - cURL Test Suite"
echo "============================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_test() {
    echo -e "${BLUE}📋 Test $1: $2${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ️  $1${NC}"
}

# Test 1: API Info
print_test "1" "API Information"
curl -s -X GET "$API_BASE/" | jq '.' || print_error "Failed to get API info"
echo ""

# Test 2: Health Check
print_test "2" "Health Check"
curl -s -X GET "$API_BASE/health" | jq '.' || print_error "Health check failed"
echo ""

# Test 3: Authentication
print_test "3" "Wallet Authentication"
AUTH_RESPONSE=$(curl -s -X POST "$API_BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d "{
    \"address\": \"$WALLET_ADDRESS\",
    \"signature\": \"$SIGNATURE\",
    \"nonce\": \"$NONCE\"
  }")

echo "$AUTH_RESPONSE" | jq '.'

# Extract token from response
TOKEN=$(echo "$AUTH_RESPONSE" | jq -r '.token // empty')
if [ -n "$TOKEN" ] && [ "$TOKEN" != "null" ]; then
    print_success "Authentication successful"
    echo "Token: ${TOKEN:0:20}..."
else
    print_error "Authentication failed"
    exit 1
fi
echo ""

# Test 4: Session Check
print_test "4" "Session Validation"
curl -s -X GET "$API_BASE/auth/session" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# Test 5: Create Race
print_test "5" "Create Race"
RACE_RESPONSE=$(curl -s -X POST "$API_BASE/race/createRace" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"isGhostRace": false}')

echo "$RACE_RESPONSE" | jq '.'

# Extract race ID
RACE_ID=$(echo "$RACE_RESPONSE" | jq -r '.race.id // empty')
if [ -n "$RACE_ID" ] && [ "$RACE_ID" != "null" ]; then
    print_success "Race created successfully"
    echo "Race ID: $RACE_ID"
else
    print_error "Race creation failed"
    exit 1
fi
echo ""

# Test 6: Get Race State
print_test "6" "Race State"
curl -s -X GET "$API_BASE/raceState/raceState/$RACE_ID" | jq '.'
echo ""

# Test 7: Try to Start Race (should fail - need 2 players)
print_test "7" "Start Race (Expected to fail)"
START_RESPONSE=$(curl -s -X POST "$API_BASE/race/startRace" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"raceId\": \"$RACE_ID\"}")

echo "$START_RESPONSE" | jq '.'
if echo "$START_RESPONSE" | jq -e '.success == false' > /dev/null; then
    print_info "Expected failure - need 2 participants for regular race"
else
    print_error "Unexpected response"
fi
echo ""

# Test 8: Create Ghost Race
print_test "8" "Create Ghost Race"
GHOST_RESPONSE=$(curl -s -X POST "$API_BASE/race/createRace" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"isGhostRace": true}')

echo "$GHOST_RESPONSE" | jq '.'

GHOST_RACE_ID=$(echo "$GHOST_RESPONSE" | jq -r '.race.id // empty')
if [ -n "$GHOST_RACE_ID" ] && [ "$GHOST_RACE_ID" != "null" ]; then
    print_success "Ghost race created successfully"
    echo "Ghost Race ID: $GHOST_RACE_ID"
else
    print_error "Ghost race creation failed"
    exit 1
fi
echo ""

# Test 9: Start Ghost Race
print_test "9" "Start Ghost Race"
GHOST_START_RESPONSE=$(curl -s -X POST "$API_BASE/race/startRace" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"raceId\": \"$GHOST_RACE_ID\"}")

echo "$GHOST_START_RESPONSE" | jq '.'

# Extract puzzle info
PUZZLE_QUESTION=$(echo "$GHOST_START_RESPONSE" | jq -r '.puzzle.question // empty')
if [ -n "$PUZZLE_QUESTION" ] && [ "$PUZZLE_QUESTION" != "null" ]; then
    print_success "Ghost race started with puzzle: $PUZZLE_QUESTION"
else
    print_error "Failed to start ghost race"
    exit 1
fi
echo ""

# Test 10: Get Current Puzzle
print_test "10" "Get Current Puzzle"
curl -s -X GET "$API_BASE/puzzle/puzzle/$GHOST_RACE_ID" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# Test 11: Solve Puzzle (calculate answer automatically)
print_test "11" "Solve Puzzle"
# Simple calculation for the puzzle
if [[ "$PUZZLE_QUESTION" == *"+"* ]]; then
    IFS='+' read -ra NUMS <<< "$PUZZLE_QUESTION"
    ANSWER=$(($(echo ${NUMS[0]} | xargs) + $(echo ${NUMS[1]} | xargs)))
elif [[ "$PUZZLE_QUESTION" == *"-"* ]]; then
    IFS='-' read -ra NUMS <<< "$PUZZLE_QUESTION"
    ANSWER=$(($(echo ${NUMS[0]} | xargs) - $(echo ${NUMS[1]} | xargs)))
elif [[ "$PUZZLE_QUESTION" == *"×"* ]]; then
    IFS='×' read -ra NUMS <<< "$PUZZLE_QUESTION"
    ANSWER=$(($(echo ${NUMS[0]} | xargs) * $(echo ${NUMS[1]} | xargs)))
else
    ANSWER=42  # Default fallback
fi

print_info "Calculated answer: $ANSWER"

SOLVE_RESPONSE=$(curl -s -X POST "$API_BASE/puzzle/solvePuzzle" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"raceId\": \"$GHOST_RACE_ID\", \"answer\": $ANSWER}")

echo "$SOLVE_RESPONSE" | jq '.'
echo ""

# Test 12: Get Updated Race State
print_test "12" "Updated Race State"
curl -s -X GET "$API_BASE/raceState/raceState/$GHOST_RACE_ID" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# Test 13: Get Leaderboard
print_test "13" "Leaderboard"
curl -s -X GET "$API_BASE/raceState/leaderboard/$RACE_ID" | jq '.'
echo ""

# Test 14: Get Race Stats
print_test "14" "Race Statistics"
curl -s -X GET "$API_BASE/raceState/raceStats/$GHOST_RACE_ID" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# Test 15: Invalid Authentication
print_test "15" "Invalid Authentication"
curl -s -X POST "$API_BASE/race/createRace" \
  -H "Authorization: Bearer invalid-token" \
  -H "Content-Type: application/json" \
  -d '{"isGhostRace": false}' | jq '.'
echo ""

# Test 16: Logout
print_test "16" "Logout"
curl -s -X POST "$API_BASE/auth/logout" \
  -H "Content-Type: application/json" \
  -d "{\"address\": \"$WALLET_ADDRESS\"}" | jq '.'
echo ""

print_success "All cURL tests completed!"
echo ""
echo "💡 Notes:"
echo "- This test uses a pre-calculated signature for demonstration"
echo "- In production, signatures should be generated fresh by the wallet"
echo "- Race IDs and tokens are dynamically extracted and used"
echo "- Some tests are expected to fail (like starting a race without enough players)"
