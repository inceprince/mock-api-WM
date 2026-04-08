# Workshop Mantra Mock API

Modular mock API server for the Workshop Mantra platform with separate files for each feature.

## File Structure

- **`users.json`** - User accounts (individuals, institutions, SMEs, admins)
- **`sme.json`** - SME profiles and topic associations
- **`marketplace.json`** - Workshop requests and topics
- **`bookings.json`** - Workshop bookings
- **`payments.json`** - Payment transactions
- **`reviews.json`** - Workshop reviews
- **`notifications.json`** - User notifications

## API Endpoints

### Users
- `GET /users` - Get all users
- `GET /users/:id` - Get specific user
- `POST /users` - Create user
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user

### SME Profiles
- `GET /smeProfiles` - Get all SME profiles
- `GET /smeProfiles/:id` - Get specific SME profile
- `POST /smeProfiles` - Create SME profile
- `PUT /smeProfiles/:id` - Update SME profile
- `DELETE /smeProfiles/:id` - Delete SME profile

### SME Topics
- `GET /smeTopics` - Get SME-topic associations
- `POST /smeTopics` - Create SME-topic association
- `DELETE /smeTopics/:id` - Delete SME-topic association

### Marketplace
- `GET /workshopRequests` - Get all workshop requests
- `GET /workshopRequests/:id` - Get specific workshop request
- `POST /workshopRequests` - Create workshop request
- `PUT /workshopRequests/:id` - Update workshop request
- `DELETE /workshopRequests/:id` - Delete workshop request

### Topics
- `GET /topics` - Get all topics
- `GET /topics/:id` - Get specific topic
- `POST /topics` - Create topic
- `PUT /topics/:id` - Update topic
- `DELETE /topics/:id` - Delete topic

### Bookings
- `GET /bookings` - Get all bookings
- `GET /bookings/:id` - Get specific booking
- `POST /bookings` - Create booking
- `PUT /bookings/:id` - Update booking
- `DELETE /bookings/:id` - Delete booking

### Payments
- `GET /payments` - Get all payments
- `GET /payments/:id` - Get specific payment
- `POST /payments` - Create payment
- `PUT /payments/:id` - Update payment

### Reviews
- `GET /reviews` - Get all reviews
- `GET /reviews/:id` - Get specific review
- `POST /reviews` - Create review
- `PUT /reviews/:id` - Update review
- `DELETE /reviews/:id` - Delete review

### Notifications
- `GET /notifications` - Get all notifications
- `GET /notifications/:id` - Get specific notification
- `POST /notifications` - Create notification
- `PUT /notifications/:id` - Update notification
- `DELETE /notifications/:id` - Delete notification

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start the mock API server:
```bash
npm run dev
```

3. Access the API at `http://localhost:5000`

## Data Standards

All data follows Indian standards:
- **Currency**: INR (₹)
- **Phone**: +91 format
- **Locations**: Indian cities and states
- **Names**: Indian names and institutions
- **Pricing**: Realistic Indian market rates

## Sample Data

The mock API includes realistic sample data for:
- 12 users (SMEs, institutions, individuals, admin)
- 5 SME profiles with ratings and expertise
- 10 technical topics
- 6 workshop requests (3 accepted, 2 pending, 1 rejected)
- 5 bookings with various statuses
- 5 payment transactions
- 3 workshop reviews
- 6 user notifications
