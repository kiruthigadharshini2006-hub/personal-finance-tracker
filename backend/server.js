require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");

const authRoutes = require("./routes/auth");
const transactionRoutes = require("./routes/transactions");
const requireAuth = require("./middleware/auth");
const budgetRoutes = require("./routes/budget");

const app = express();
pool.query("SELECT NOW()")
    .then(result => console.log("Neon Connected:", result.rows[0]))
    .catch(err => console.error("Database Error:", err.message));

app.use(cors());
app.use(express.json());
// Temporary API performance monitoring
app.use((req, res, next) => {
    const start = process.hrtime.bigint();

    res.on("finish", () => {
        const duration = Number(
            process.hrtime.bigint() - start
        ) / 1e6;

        console.log(
            `${req.method} ${req.path} | Status: ${res.statusCode} | ${duration.toFixed(2)} ms`
        );
    });

    next();
});
// Auth routes: /api/auth/register and /api/auth/login
app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/budgets", budgetRoutes);

app.get("/", function (req, res) {
    res.json({ message: "Finance Tracker API is running" });
});

app.get("/api/health", async function (req, res) {
    try {
        const result = await pool.query("SELECT NOW()");
        res.json({ status: "ok", time: result.rows[0].now });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: "database error" });
    }
});

// Test route that needs login
app.get("/api/me", requireAuth, function (req, res) {
    res.json({ user: req.user });
});

const PORT = process.env.PORT || 5001;
app.get("/test-db", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT current_database(),
                   current_schema(),
                   COUNT(*) AS total_tables
            FROM information_schema.tables
            WHERE table_schema = 'public'
        `);

        res.json({
            message: "Database connected successfully!",
            database: result.rows[0]
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database connection failed"
        });
    }
});
app.listen(PORT, function (error) {
    if (error) {
        console.error("Could not start server:", error.message);
        return;
    }
    console.log("Server running on port " + PORT);
});