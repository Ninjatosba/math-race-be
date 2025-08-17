# Math Puzzle Racing Backend

A Node.js/Express backend API for a crypto wallet authenticated puzzle racing game. Players sign in using their MetaMask wallet, create or join races, solve math puzzles to accelerate their cars, and compete to reach the finish line first.

## Features

### ✅ Authentication & Authorization
- **Wallet-based Authentication**: Players sign a nonce with their MetaMask wallet
- **Signature Verification**: Backend verifies the signature using ethers.js
- **Session Management**: JWT tokens for authenticated requests
- **Secure Sessions**: In-memory session storage with token validation

### ✅ Race Management  
- **Create Races**: Start new puzzle racing competitions
- **Join Races**: Multiple players can join existing races
- **Ghost Racing**: Solo racing against previous completion times
- **Race States**: Waiting, Started, Finished with full state tracking

### ✅ Puzzle System
- **Dynamic Generation**: Math puzzles (addition, subtraction, multiplication)
- **Difficulty Scaling**: Puzzles get harder as you solve more
- **Time Limits**: Each puzzle has a time constraint
- **Speed Calculation**: Solving puzzles increases car speed

### ✅ Race Mechanics
- **Position Tracking**: Real-time car positions based on speed and time
- **Deterministic Results**: Race outcomes based purely on puzzle performance
- **Progress Monitoring**: Track participant progress throughout race
- **Leaderboards**: Real-time standings and final results

## API Endpoints

### Authentication
```bash
# Login with wallet signature
POST /api/auth/login
{
  "address": "0x...",
  "signature": "0x...",
  "nonce": "random_string_123"
}

# Check session
GET /api/auth/session
Authorization: Bearer <token>

# Logout
POST /api/auth/logout
{
  "address": "0x..."
}
```

### Racing
```bash
# Create new race
POST /api/race/createRace
Authorization: Bearer <token>
{
  "isGhostRace": false
}

# Join existing race
POST /api/race/joinRace
Authorization: Bearer <token>
{
  "raceId": "uuid-here"
}

# Start race (creator only)
POST /api/race/startRace
Authorization: Bearer <token>
{
  "raceId": "uuid-here"
}
```

### Puzzles
```bash
# Get current puzzle
GET /api/puzzle/puzzle/:raceId
Authorization: Bearer <token>

# Submit solution
POST /api/puzzle/solvePuzzle
Authorization: Bearer <token>
{
  "raceId": "uuid-here",
  "answer": 42
}
```

### Race State
```bash
# Get race state (public info)
GET /api/raceState/raceState/:raceId

# Get leaderboard (public)
GET /api/raceState/leaderboard/:raceId

# Get detailed stats (participants only)
GET /api/raceState/raceStats/:raceId
Authorization: Bearer <token>
```

## Setup & Installation

1. **Clone and install dependencies**:
```bash
git clone <repository>
cd math-puzzle-be
npm install
```

2. **Environment setup**:
```bash
cp env.example .env
# Edit .env with your configuration
```

3. **Required Environment Variables**:
```bash
# Application
NODE_ENV=development
PORT=3000
LOG_LEVEL=info

# JWT Secret (use a secure random string)
JWT_SECRET="your-super-secure-jwt-secret-key-change-this-in-production"

# CORS
CORS_ORIGIN=http://localhost:3000
```

4. **Development**:
```bash
npm run dev
```

5. **Production**:
```bash
npm run build
npm start
```

## Game Flow

### 1. Authentication
```javascript
// Frontend generates nonce
const nonce = Math.random().toString(36);

// User signs with MetaMask
const signature = await ethereum.request({
  method: 'personal_sign',
  params: [nonce, userAddress]
});

// Send to backend
const response = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ address: userAddress, signature, nonce })
});
```

### 2. Race Creation & Joining
```javascript
// Create race
const raceResponse = await fetch('/api/race/createRace', {
  method: 'POST',
  headers: { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json' 
  },
  body: JSON.stringify({ isGhostRace: false })
});

// Join race
const joinResponse = await fetch('/api/race/joinRace', {
  method: 'POST',
  headers: { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json' 
  },
  body: JSON.stringify({ raceId: 'race-uuid' })
});
```

### 3. Racing & Puzzles
```javascript
// Start race (creator only)
await fetch('/api/race/startRace', {
  method: 'POST',
  headers: { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json' 
  },
  body: JSON.stringify({ raceId: 'race-uuid' })
});

// Get current puzzle
const puzzleResponse = await fetch(`/api/puzzle/puzzle/${raceId}`, {
  headers: { 'Authorization': `Bearer ${token}` }
});

// Submit solution
const solutionResponse = await fetch('/api/puzzle/solvePuzzle', {
  method: 'POST',
  headers: { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json' 
  },
  body: JSON.stringify({ raceId, answer: 42 })
});
```

### 4. Race Monitoring
```javascript
// Get real-time race state
const stateResponse = await fetch(`/api/raceState/raceState/${raceId}`);
const { race, participants, progress } = await stateResponse.json();

// Monitor positions
participants.forEach(participant => {
  console.log(`${participant.address}: ${participant.position}/${race.raceLength}`);
});
```

## Architecture

### Services
- **AuthService**: Wallet signature verification and session management
- **RaceService**: Race creation, joining, starting, and state management  
- **PuzzleService**: Math puzzle generation and solution validation

### Security
- **Signature Verification**: Uses ethers.js to verify wallet signatures
- **JWT Tokens**: Secure session tokens with expiration
- **Input Validation**: Request body and parameter validation
- **Rate Limiting**: Built-in Express rate limiting (can be enhanced)

### Storage
- **In-Memory**: Current implementation uses in-memory storage for sessions and races
- **Scalable**: Easily extensible to use Redis or database for persistent storage

## Development Notes

### Race Mechanics
- **Base Speed**: 1 unit per second
- **Race Length**: 100 units  
- **Speed Boosts**: Solving puzzles increases speed based on difficulty and solve time
- **Time Limits**: Each puzzle has a time constraint (20-30 seconds)
- **Race Timeout**: Maximum 5 minutes per race

### Puzzle System
- **Easy**: Numbers 1-50, 30 second limit
- **Medium**: Numbers 10-200, 25 second limit  
- **Hard**: Numbers 50-500, 20 second limit
- **Operations**: Addition, subtraction, multiplication
- **Progression**: Difficulty increases every 2 solved puzzles

### Ghost Racing
- **Solo Play**: Players can race alone against ghost times
- **Time Recording**: Completion times stored for future ghost races
- **Asynchronous**: Players don't need to be online simultaneously

## Testing

We provide multiple ways to test the Math Puzzle Racing API:

### 🧪 1. Automated Test Suite (Node.js)

Run the comprehensive test suite that includes wallet signature generation:

```bash
node test-api.js
```

This test demonstrates:
- Wallet signature generation and verification
- Complete race flow (create → start → solve puzzles)
- Ghost racing mode
- Real-time race state monitoring
- All API endpoints with proper authentication

### 🌐 2. Frontend Demo (Browser)

Open the interactive HTML demo in your browser:

```bash
# Serve the demo file (or just open it directly)
open test-frontend-demo.html
```

**Features:**
- **MetaMask Integration**: Connect your real wallet
- **Real-time UI**: Live race progress and puzzle solving
- **Complete Game Flow**: Create races, solve puzzles, track progress
- **Visual Feedback**: Progress bars, leaderboards, activity logs
- **Auto-refresh**: Real-time race state updates every 5 seconds

**Requirements:**
- MetaMask browser extension
- Some test ETH on any network (for signing, no actual transactions)

### 📡 3. Postman Collection

Import the Postman collection for structured API testing:

```bash
# Import test-postman.json into Postman
```

**Features:**
- **Environment Variables**: Automatic token and race ID management
- **Pre/Post Scripts**: Automatic data extraction between requests
- **Organized Tests**: Grouped by functionality (auth, races, puzzles)
- **Real Signatures**: Use with MetaMask-generated signatures

### 🔧 4. cURL Test Suite

Run the shell script for command-line testing:

```bash
# Make executable and run
chmod +x test-curl.sh
./test-curl.sh
```

**Features:**
- **Complete Automation**: Tests all endpoints automatically
- **Color Output**: Clear success/error indicators  
- **Dynamic Data**: Extracts and reuses tokens and race IDs
- **Error Handling**: Graceful failure handling with explanations

### 🚀 5. Quick Manual Tests

Test individual endpoints:

```bash
# API Documentation
curl http://localhost:3000/api/

# Health Check
curl http://localhost:3000/api/health

# Test Authentication (requires valid signature)
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "address": "0x...",
    "signature": "0x...",
    "nonce": "random_string"
  }'
```

### 🔐 Wallet Signature Generation

For testing with real wallet signatures, use this JavaScript snippet in browser console (with MetaMask):

```javascript
// Generate nonce
const nonce = Math.random().toString(36).substring(2, 15);

// Get connected account
const accounts = await ethereum.request({ method: 'eth_accounts' });
const address = accounts[0];

// Sign nonce
const signature = await ethereum.request({
  method: 'personal_sign',
  params: [nonce, address]
});

console.log({
  address,
  signature,
  nonce
});
```

### 📊 Test Results

The test suite validates:

✅ **Authentication Flow**
- Wallet signature verification
- JWT token generation and validation
- Session management

✅ **Race Management**
- Race creation (regular and ghost mode)
- Participant joining
- Race starting with proper validation

✅ **Puzzle System**
- Dynamic puzzle generation
- Solution validation
- Difficulty progression
- Speed boost calculations

✅ **Real-time Features**
- Race state monitoring
- Position tracking
- Progress updates
- Leaderboard generation

✅ **Error Handling**
- Invalid authentication
- Missing parameters
- Race state validation
- Proper HTTP status codes

### 🎯 Test Coverage

| Feature | Node.js Test | Frontend Demo | Postman | cURL Script |
|---------|:------------:|:-------------:|:-------:|:-----------:|
| Wallet Auth | ✅ | ✅ | ✅ | ✅ |
| Race Creation | ✅ | ✅ | ✅ | ✅ |
| Race Joining | ✅ | ✅ | ✅ | ❌ |
| Puzzle Solving | ✅ | ✅ | ✅ | ✅ |
| Real-time Updates | ✅ | ✅ | ❌ | ✅ |
| Ghost Racing | ✅ | ✅ | ✅ | ✅ |
| Error Cases | ✅ | ✅ | ✅ | ✅ |

Choose the testing method that best fits your needs:
- **Development**: Use Node.js test suite or cURL script
- **Frontend Integration**: Use the HTML demo  
- **API Exploration**: Use Postman collection
- **CI/CD**: Use cURL script in automated pipelines

## Future Enhancements

- [ ] Persistent database storage
- [ ] WebSocket support for real-time updates
- [ ] More puzzle types (division, algebra, etc.)
- [ ] Tournament brackets
- [ ] Player statistics and rankings
- [ ] Race replays
- [ ] Spectator mode
- [ ] Prize pools and rewards
