//work of app.js-> create a server and config the server(middlewares used and api endpoints used)
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const authRouter = require('./routes/auth.route');
const accountRouter = require('./routes/account.route')
const transactionRoutes = require('./routes/transaction.route')
const adminRoutes = require('./routes/admin.route')
const cookieParser = require('cookie-parser');
const notFound = require('./middlewares/notFound')
const errorHandler = require('./middlewares/errorHandler')
const { generalLimiter } = require('./middlewares/rateLimiter')

const app = express();

// Trust Vercel / reverse proxy X-Forwarded-For headers for express-rate-limit
app.set('trust proxy', 1);

// Set HTTP security headers with Cross-Origin Resource Policy configured for dev frontend
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}))

// Apply general rate limiting across API routes
app.use('/api', generalLimiter)

// Allow the frontend to call this API from the browser.
// credentials:true lets the auth cookie travel with cross-origin requests.
const envOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const allowedOrigins = [
    ...envOrigins,
    "http://localhost:3000",
    "http://localhost:3001"
]

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps, curl, postman)
        const normalizedOrigin = origin ? origin.replace(/\/+$/, "") : origin;
        if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
            return callback(null, true)
        }
        return callback(new Error("Not allowed by CORS"))
    },
    credentials: true
}))

app.use(express.json())
app.use(cookieParser())

app.get('/', (req, res) => {
    res.status(200).json({ success: true, status: 'ok', message: 'LedgerBank API is running' })
})

app.get('/health', (req, res) => {
    res.status(200).json({ success: true, status: 'ok' })
})

app.use('/api/auth',authRouter)
app.use('/api/account',accountRouter)
app.use("/api/transactions", transactionRoutes)
app.use("/api/admin", adminRoutes)

// Handle unknown routes (must come after all routes)
app.use(notFound)

// Convert all errors into a consistent API response (must be registered last)
app.use(errorHandler)

module.exports=app;