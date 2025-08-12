# Cyber Sanctuary - Cybersecurity Tools Marketplace

A modern marketplace for cybersecurity tools and courses with a sleek cyberpunk aesthetic.

## Features

- Browse and purchase cybersecurity tools and courses
- Secure payment processing with Bitcoin
- Admin panel for payment verification and management
- User authentication and access control
- Real-time purchase counters for all products

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Shadcn UI
- **Backend**: Node.js, Express
- **Database**: MySQL
- **Authentication**: JWT with HTTP-only cookies

## Setup and Installation

### Prerequisites

- Node.js (v16+)
- MySQL (v8+)
- npm or yarn

### Database Setup

1. Create a MySQL database:

```sql
CREATE DATABASE cyber_sanctuary;
```

2. Import the schema from `server/config/schema.sql`:

```bash
mysql -u your_username -p cyber_sanctuary < server/config/schema.sql
```

Alternatively, you can run the SQL commands directly in your MySQL client of choice.

### Environment Variables

Create a `.env` file in the root directory with the following content:

```
# Database configuration
DB_HOST=localhost
DB_USER=your_username
DB_PASSWORD=your_password
DB_NAME=cyber_sanctuary

# Server configuration
PORT=5000
NODE_ENV=development

# JWT Secret for authentication
JWT_SECRET=your_super_secret_key_change_in_production
JWT_EXPIRES_IN=7d

# Upload directory
UPLOAD_DIR=server/uploads
```

### Installation

1. Install dependencies:

```bash
npm install
```

2. Start the development server:

```bash
# Start frontend + backend concurrently
npm run dev:full

# Or start separately
npm run dev        # Frontend only
npm run server     # Backend only
```

3. Build for production:

```bash
npm run build
```

## Admin Access

By default, a demo admin account is created with the following credentials:

- Email: admin@cybersanctuary.com
- Password: admin123

Navigate to `/admin` to access the admin panel.

## Project Structure

```
├── public/              # Static assets
├── server/              # Backend server code
│   ├── config/          # Configuration files
│   ├── controllers/     # API controllers
│   ├── middleware/      # Express middleware
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   └── uploads/         # Payment screenshots storage
└── src/                 # Frontend code
    ├── components/      # React components
    ├── hooks/           # Custom React hooks
    ├── lib/             # Utility functions
    ├── pages/           # Page components
    └── styles/          # Global styles
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Products

- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `GET /api/products/slug/:slug` - Get product by slug
- `POST /api/products` - Create a new product (admin only)
- `PUT /api/products/:id` - Update a product (admin only)
- `DELETE /api/products/:id` - Delete a product (admin only)

### Payments

- `POST /api/payments` - Submit a payment
- `GET /api/payments` - Get all payments (admin only)
- `GET /api/payments/pending` - Get pending payments (admin only)
- `PUT /api/payments/:id/status` - Approve/reject payment (admin only)

## Security Considerations

- All API requests to admin routes are protected by JWT authentication
- Passwords are hashed using bcrypt
- Session management through HTTP-only cookies
- File uploads are validated and restricted to images only

## License

MIT

## Recent Updates and Security Fixes

### Database Improvements

- **Schema Consistency**: Standardized user references to use `user_id` instead of `user_email` across database tables
- **Migration**: Added migration script to update the database schema (`node migrate-db.js`)

### Security Fixes

- **SQL Injection Protection**: Replaced dynamic SQL queries with parameterized statements
- **Input Validation**: Enhanced validation on all API endpoints
- **Sensitive Data**: Removed sensitive information from logs
- **Error Handling**: Improved error handling across controllers with standardized responses
- **Authentication**: Enhanced token generation and validation

### Code Quality Improvements

- **Standardized Logging**: Implemented structured logging with Winston
- **Consistent Response Format**: Standardized API response structures
- **Transaction Management**: Added proper transaction handling for critical operations

Run the following command to apply the database schema changes:

```bash
node migrate-db.js
```


