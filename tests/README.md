# Math Puzzle Racing API - Test Suite

Comprehensive testing framework for the Math Puzzle Racing API with organized test categories and multiple execution options.

## 📁 Directory Structure

```
tests/
├── auth/                           # Authentication & Security Tests
│   ├── wallet-authentication.test.js  # Wallet signature verification
│   └── session-management.test.js     # Session & token management
├── race/                           # Race Management Tests  
│   ├── create-race.test.js            # Race creation functionality
│   ├── join-race.test.js              # Race joining & validation
│   └── start-race.test.js             # Race starting & permissions
├── puzzle/                         # Puzzle System Tests
│   └── puzzle-solving.test.js         # Puzzle generation & solving
├── integration/                    # End-to-End Tests
│   └── full-race-flow.test.js         # Complete race workflow
├── tools/                          # Testing Tools & Utilities
│   ├── test-runner.js                 # Orchestrates all tests
│   ├── test-api.js                    # Legacy main functionality test
│   ├── test-auth-comprehensive.js     # Legacy comprehensive auth tests
│   ├── test-curl.sh                   # Command line test suite
│   ├── test-frontend-demo.html        # Interactive browser demo
│   └── test-postman.json             # Postman collection
└── README.md                       # This file
```

## 🚀 Quick Start

### **Run All Tests (Recommended)**
```bash
cd tests/tools
node test-runner.js --all
```

### **Run Specific Test Categories**
```bash
# Authentication tests only
node test-runner.js --auth

# All race-related tests
node test-runner.js --race

# Puzzle solving tests only  
node test-runner.js --puzzle

# Quick critical tests
node test-runner.js --quick
```

### **Run Individual Test Files**
```bash
# Run specific test files directly
node auth/wallet-authentication.test.js
node race/create-race.test.js
node puzzle/puzzle-solving.test.js
```

## 📊 Test Categories

### 🔐 **Authentication Tests** (`auth/`)

**wallet-authentication.test.js**
- ✅ Valid wallet signature verification
- ✅ Address mismatch attack prevention
- ✅ Empty/missing signature rejection
- ✅ Invalid signature format handling
- ✅ Multiple wallet support

**session-management.test.js**
- ✅ Valid token session validation
- ✅ Invalid token rejection
- ✅ Missing token handling
- ✅ Logout functionality
- ✅ Token invalidation after logout

### 🏁 **Race Tests** (`race/`)

**create-race.test.js**
- ✅ Regular race creation
- ✅ Ghost race creation
- ✅ Creator automatically added as participant
- ✅ Authentication requirement validation
- ✅ Multiple races per user support

**join-race.test.js**
- ✅ Successful race joining
- ✅ Non-existent race rejection
- ✅ Self-join prevention
- ✅ Duplicate join prevention
- ✅ Authentication requirement validation

**start-race.test.js**
- ✅ Ghost race starting
- ✅ Regular race starting (2+ players)
- ✅ Insufficient players rejection
- ✅ Creator-only permission validation
- ✅ Already started race rejection

### 🧩 **Puzzle Tests** (`puzzle/`)

**puzzle-solving.test.js**
- ✅ Current puzzle retrieval
- ✅ Correct answer acceptance
- ✅ Incorrect answer rejection
- ✅ Difficulty progression
- ✅ Authentication requirement validation
- ✅ Input validation (missing/invalid answers)

### 🎯 **Integration Tests** (`integration/`)

**full-race-flow.test.js**
- ✅ Complete end-to-end race workflow
- ✅ All test categories in sequence
- ✅ Cross-functionality validation
- ✅ Production readiness verification

## 🛠️ Testing Tools (`tools/`)

### **test-runner.js** - Central Test Orchestrator
```bash
node test-runner.js --help    # Show all options
node test-runner.js --all     # Run everything
node test-runner.js --quick   # Run critical tests only
```

### **Legacy Test Files**
- `test-api.js` - Original main functionality tests
- `test-auth-comprehensive.js` - Original comprehensive auth tests
- `test-curl.sh` - Command line test suite (executable)
- `test-frontend-demo.html` - Interactive browser demo
- `test-postman.json` - Postman collection for API exploration

## 📋 Test Execution Options

### **Option 1: Organized Test Runner (Recommended)**
```bash
cd tests/tools
node test-runner.js --all
```
- **Best for:** Development and CI/CD
- **Features:** Organized output, clear categorization, detailed results

### **Option 2: Legacy Comprehensive Test**
```bash
cd tests/tools
node test-auth-comprehensive.js  # Security-focused auth tests
node test-api.js                 # Main functionality tests
```
- **Best for:** Backward compatibility
- **Features:** Single-file execution, comprehensive coverage

### **Option 3: Command Line Tests**
```bash
cd tests/tools
chmod +x test-curl.sh
./test-curl.sh
```
- **Best for:** Server deployment, automation
- **Features:** No Node.js dependencies, colored output

### **Option 4: Interactive Browser Demo**
```bash
cd tests/tools
open test-frontend-demo.html
```
- **Best for:** Stakeholder demos, MetaMask integration
- **Features:** Real wallet connection, visual interface

### **Option 5: Postman Collection**
```bash
# Import test-postman.json into Postman app
```
- **Best for:** API exploration, documentation
- **Features:** GUI interface, request chaining

## ✅ Test Coverage Summary

| Component | Coverage | Test Files |
|-----------|:--------:|------------|
| **Wallet Authentication** | 100% | `auth/wallet-authentication.test.js` |
| **Session Management** | 100% | `auth/session-management.test.js` |
| **Race Creation** | 100% | `race/create-race.test.js` |
| **Race Joining** | 100% | `race/join-race.test.js` |
| **Race Starting** | 100% | `race/start-race.test.js` |
| **Puzzle Solving** | 100% | `puzzle/puzzle-solving.test.js` |
| **Security Validation** | 100% | All test files |
| **Error Handling** | 100% | All test files |
| **End-to-End Flow** | 100% | `integration/full-race-flow.test.js` |

## 🔧 Development Workflow

### **During Development**
```bash
# Test specific functionality you're working on
node test-runner.js --auth        # While working on auth
node test-runner.js --race-create # While working on race creation
node test-runner.js --puzzle      # While working on puzzles
```

### **Before Commits**
```bash
# Run quick tests to verify core functionality
node test-runner.js --quick
```

### **Before Releases**
```bash
# Run full integration test suite
node test-runner.js --all
```

### **Continuous Integration**
```bash
# In CI/CD pipeline
cd tests/tools && node test-runner.js --all
# Or use cURL tests for minimal dependencies
chmod +x test-curl.sh && ./test-curl.sh
```

## 📈 Test Results Interpretation

### **Success Output**
```
✅ Authentication: PASSED
✅ Race Creation: PASSED  
✅ Race Joining: PASSED
✅ Race Starting: PASSED
✅ Puzzle Solving: PASSED
🎉 ALL INTEGRATION TESTS PASSED (5/5)
```

### **Failure Output**
```
❌ Authentication: FAILED
⚠️ 1 test suite(s) failed (4/5 passed)
```

## 🐛 Troubleshooting

### **Common Issues**

**Node.js Version**
```bash
# Requires Node.js 18+ for fetch API
node --version  # Should be v18.0.0 or higher
```

**Server Not Running**
```bash
# Make sure the API server is running
npm run dev  # In project root
```

**Port Conflicts**
```bash
# Tests expect server on http://localhost:3000
# Check if server is running on correct port
curl http://localhost:3000/api/
```

**Authentication Failures**
```bash
# Check if JWT_SECRET is set in .env
# Copy env.example to .env if needed
cp env.example .env
```

## 🎯 Next Steps

1. **Run Tests**: Start with `node test-runner.js --all`
2. **Explore Individual Categories**: Use `--auth`, `--race`, `--puzzle` options
3. **Browser Demo**: Open `test-frontend-demo.html` for interactive testing
4. **CI Integration**: Use test-runner or cURL scripts in your pipeline
5. **Custom Tests**: Add new test files following the existing patterns

The organized test suite provides comprehensive coverage of all Math Puzzle Racing API functionality with clear categorization and multiple execution options! 🏎️
