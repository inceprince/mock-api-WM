# Workshop Mantra Mock API Server

Mock API server for the Workshop Mantra platform using JSON Server. This provides realistic data and REST endpoints for frontend development before the real backend is ready.

## Installation

1. Install dependencies:
```bash
npm install
```

## Running the Server

### Development Mode
```bash
npm run dev
```
Server runs on: http://localhost:5000

### Production Mode
```bash
npm start
```
Server runs on: http://localhost:5000

## API Endpoints

### Users
- `GET /users` - Get all users
- `GET /users/:id` - Get user by ID
- `POST /users` - Create new user
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user

### SME Profiles
- `GET /smeProfiles` - Get all SME profiles
- `GET /smeProfiles/:id` - Get SME profile by ID
- `POST /smeProfiles` - Create SME profile
- `PUT /smeProfiles/:id` - Update SME profile

### Topics
- `GET /topics` - Get all topics
- `GET /topics/:id` - Get topic by ID
- `POST /topics` - Create topic
- `PUT /topics/:id` - Update topic

### SME Topics (Mapping)
- `GET /smeTopics` - Get all SME-topic mappings
- `GET /smeTopics/:id` - Get mapping by ID
- `POST /smeTopics` - Create SME-topic mapping
- `DELETE /smeTopics/:id` - Delete mapping

### Workshop Requests
- `GET /workshopRequests` - Get all workshop requests
- `GET /workshopRequests/:id` - Get request by ID
- `POST /workshopRequests` - Create workshop request
- `PATCH /workshopRequests/:id` - Update request status
- `DELETE /workshopRequests/:id` - Delete request

### Bookings
- `GET /bookings` - Get all bookings
- `GET /bookings/:id` - Get booking by ID
- `POST /bookings` - Create booking
- `PATCH /bookings/:id` - Update booking status
- `DELETE /bookings/:id` - Delete booking

### Payments
- `GET /payments` - Get all payments
- `GET /payments/:id` - Get payment by ID
- `POST /payments` - Create payment
- `PATCH /payments/:id` - Update payment status

### Reviews
- `GET /reviews` - Get all reviews
- `GET /reviews/:id` - Get review by ID
- `POST /reviews` - Create review
- `PUT /reviews/:id` - Update review
- `DELETE /reviews/:id` - Delete review

### Notifications
- `GET /notifications` - Get all notifications
- `GET /notifications/:id` - Get notification by ID
- `POST /notifications` - Create notification
- `PATCH /notifications/:id` - Mark notification as read
- `DELETE /notifications/:id` - Delete notification

## Example API Calls

### Get All Users
```bash
curl http://localhost:5000/users
```

### Get SME Profiles
```bash
curl http://localhost:5000/smeProfiles
```

### Create Workshop Request
```bash
curl -X POST http://localhost:5000/workshopRequests \
  -H "Content-Type: application/json" \
  -d '{
    "requesterId": 2,
    "smeId": 1,
    "topicId": 2,
    "description": "Need DevOps workshop for our team",
    "audienceSize": 20,
    "location": "Online",
    "preferredDate": "2024-05-01T10:00:00Z",
    "durationHours": 6,
    "budget": 30000,
    "status": "pending"
  }'
```

### Update Workshop Request Status
```bash
curl -X PATCH http://localhost:5000/workshopRequests/2 \
  -H "Content-Type: application/json" \
  -d '{
    "status": "accepted"
  }'
```

## Data Relationships

The mock database includes realistic relationships:

- Users have roles: individual, institution, sme, admin
- SME Profiles are linked to Users (userId)
- SME Topics map SMEs to their expertise areas
- Workshop Requests reference Users, SMEs, and Topics
- Bookings are created from accepted Workshop Requests
- Payments are linked to Bookings
- Reviews are created for completed Bookings
- Notifications are generated for various user actions

## Frontend Integration

Use this base URL in your frontend application:

```javascript
const API_BASE_URL = 'http://localhost:5000';
```

Example with Axios:
```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000',
});

// Get all SMEs
export const getSMEs = () => api.get('/smeProfiles');

// Get workshop requests
export const getWorkshopRequests = () => api.get('/workshopRequests');

// Create workshop request
export const createWorkshopRequest = (data) => api.post('/workshopRequests', data);
```

## Mock Data Overview

- **12 Users** with different roles (individual, institution, sme, admin)
- **5 SME Profiles** with detailed information and ratings
- **10 Topics** covering various technology areas
- **12 SME-Topic mappings** showing SME expertise
- **6 Workshop Requests** with different statuses
- **5 Bookings** showing the booking lifecycle
- **5 Payments** with various statuses
- **3 Reviews** for completed workshops
- **6 Notifications** for different user actions

## Switching to Production

When the real Spring Boot backend is ready, simply update the base URL in your frontend:

```javascript
// From:
const API_BASE_URL = 'http://localhost:5000';

// To:
const API_BASE_URL = 'https://api.workshopmantra.com';
```

No other frontend code changes required if using the same endpoint structure.

## Features

- ✅ Realistic mock data with proper relationships
- ✅ Full CRUD operations for all entities
- ✅ RESTful API endpoints
- ✅ Hot reload during development
- ✅ Easy to extend and modify
- ✅ Compatible with React, Vue, Angular, etc.
- ✅ Works with Axios, Fetch API, etc.

## Troubleshooting

### Port Already in Use
If port 5000 is already in use, you can change it:
```bash
json-server --watch db.json --port 3001
```

### CORS Issues
If you encounter CORS issues, the server allows cross-origin requests by default.

### Data Reset
Any changes made through the API will be reset when you restart the server. To persist changes, update the `db.json` file directly.
