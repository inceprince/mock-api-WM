# Example API Responses

This document shows example responses from the Workshop Mantra Mock API to help frontend developers understand the data structure.

## GET /users

```json
[
  {
    "id": 1,
    "name": "Priya Sharma",
    "email": "priya.sharma@techcorp.com",
    "phone": "+91-9876543210",
    "role": "institution",
    "status": "active",
    "created_at": "2024-01-15T10:30:00Z"
  }
]
```

## GET /smeProfiles

```json
[
  {
    "id": 1,
    "userId": 3,
    "headline": "Senior Cloud Architect & DevOps Expert",
    "bio": "12+ years of experience in cloud computing and DevOps...",
    "experienceYears": 12,
    "linkedinUrl": "https://linkedin.com/in/anjalinair",
    "resumeUrl": "https://resumes.workshopmantra.com/anjali-nair.pdf",
    "verificationStatus": "verified",
    "rating": 4.8,
    "profileImage": "https://images.workshopmantra.com/sme/anjali-nair.jpg",
    "sampleVideoUrl": "https://videos.workshopmantra.com/sme/anjali-intro.mp4"
  }
]
```

## GET /topics

```json
[
  {
    "id": 1,
    "name": "React",
    "description": "Modern React development including hooks, context, and best practices"
  }
]
```

## GET /workshopRequests

```json
[
  {
    "id": 1,
    "requesterId": 1,
    "smeId": 1,
    "topicId": 2,
    "description": "Need DevOps workshop for our development team...",
    "audienceSize": 25,
    "location": "Bangalore, India",
    "preferredDate": "2024-03-15T09:00:00Z",
    "durationHours": 8,
    "budget": 50000,
    "status": "accepted"
  }
]
```

## GET /bookings

```json
[
  {
    "id": 1,
    "requestId": 1,
    "smeId": 1,
    "institutionId": 1,
    "bookingDate": "2024-03-15T09:00:00Z",
    "status": "confirmed"
  }
]
```

## GET /payments

```json
[
  {
    "id": 1,
    "bookingId": 1,
    "payerId": 1,
    "amount": 50000,
    "currency": "INR",
    "status": "paid",
    "transactionId": "TXN_1234567890"
  }
]
```

## GET /reviews

```json
[
  {
    "id": 1,
    "bookingId": 3,
    "reviewerId": 7,
    "rating": 5,
    "reviewText": "Excellent workshop! The instructor was very knowledgeable...",
    "createdAt": "2024-04-11T10:30:00Z"
  }
]
```

## GET /notifications

```json
[
  {
    "id": 1,
    "userId": 1,
    "title": "Booking Confirmed",
    "message": "Your DevOps workshop booking has been confirmed for March 15, 2024.",
    "isRead": false,
    "createdAt": "2024-03-01T10:00:00Z"
  }
]
```

## POST /workshopRequests - Request Body

```json
{
  "requesterId": 2,
  "smeId": 1,
  "topicId": 2,
  "description": "Need DevOps workshop for our team. Focus on CI/CD pipelines.",
  "audienceSize": 20,
  "location": "Online",
  "preferredDate": "2024-05-01T10:00:00Z",
  "durationHours": 6,
  "budget": 30000,
  "status": "pending"
}
```

## PATCH /workshopRequests/:id - Request Body

```json
{
  "status": "accepted"
}
```

## POST /reviews - Request Body

```json
{
  "bookingId": 1,
  "reviewerId": 1,
  "rating": 4,
  "reviewText": "Great workshop! Very informative and well-structured."
}
```

## Common Response Headers

```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
Access-Control-Allow-Headers: Origin, X-Requested-With, Content-Type, Accept, Authorization
X-Response-Time: 2024-03-15T10:30:00.000Z
```

## Error Responses

### 404 Not Found
```json
{
  "error": "Resource not found",
  "message": "Cannot GET /nonexistent"
}
```

### 400 Bad Request
```json
{
  "error": "Bad Request",
  "message": "Invalid request data"
}
```

## Query Parameters

### Filtering
```
GET /users?role=sme
GET /workshopRequests?status=pending
GET /bookings?status=confirmed
```

### Pagination
```
GET /users?page=1&limit=10
```

### Sorting
```
GET /users?_sort=created_at&_order=desc
GET /smeProfiles?_sort=rating&_order=desc
```

### Searching
```
GET /users?q=priya
GET /topics?q=react
```

## Relationships

You can use `_expand` to get related data:

```
GET /workshopRequests?_expand=user&_expand=smeProfile&_expand=topic
GET /bookings?_expand=request&_expand=smeProfile
```

This will include the full related objects in the response instead of just IDs.
