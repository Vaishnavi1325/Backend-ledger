const mongoose = require("mongoose");

let cached = global.__mongooseConnection;
if (!cached) {
    cached = global.__mongooseConnection = { conn: null, promise: null };
}

/**
 * Connects to MongoDB with connection caching for serverless environments (e.g., Vercel).
 */
async function connectDB() {
    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn;
    }

    const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/bank_ledger";
    if (!cached.promise) {
        cached.promise = mongoose.connect(mongoUri).then((m) => {
            console.log("Server connected to DB successfully");
            return m;
        });
    }

    try {
        cached.conn = await cached.promise;
        return cached.conn;
    } catch (error) {
        cached.promise = null;
        console.error("Database connection error:", error.message);
        if (!process.env.VERCEL) {
            process.exit(1);
        }
        throw error;
    }
}

module.exports = connectDB;