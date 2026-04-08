# Quick Start Guide

## 1. Setup (One-time)

Run the setup script:
```bash
setup.bat
```

Or manually install dependencies:
```bash
npm install
```

## 2. Start Server

### Development Mode (Recommended)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

## 3. Test API

Open your browser and visit:
- http://localhost:5000/users
- http://localhost:5000/smeProfiles
- http://localhost:5000/topics

## 4. Frontend Integration

In your React app, use:
```javascript
const API_BASE_URL = 'http://localhost:5000';
```

## 5. Example API Calls

### Get all SMEs
```bash
curl http://localhost:5000/smeProfiles
```

### Create workshop request
```bash
curl -X POST http://localhost:5000/workshopRequests \
  -H "Content-Type: application/json" \
  -d '{"requesterId": 1, "smeId": 1, "topicId": 1, "description": "Test workshop", "audienceSize": 10, "location": "Online", "preferredDate": "2024-05-01T10:00:00Z", "durationHours": 4, "budget": 20000, "status": "pending"}'
```

## Troubleshooting

- **Port 5000 in use**: Change port in package.json or use different port
- **CORS issues**: Already handled by middleware
- **Data not updating**: Restart server to reset to initial data

## Documentation

See `README.md` for full API documentation and `example-responses.md` for response formats.
