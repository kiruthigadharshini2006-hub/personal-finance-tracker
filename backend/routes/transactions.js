const express = require("express");
const pool = require("../db");
const requireAuth = require("../middleware/auth");

const router = express.Router();

// ---------- ADD TRANSACTION ----------
router.post("/", requireAuth, async function (req, res) {
    try {
        const { amount, type, category, description, date } = req.body;

        // Validate required fields
        if (!amount || !type || !category || !date) {
            return res.status(400).json({
                message: "Amount, type, category and date are required."
            });
        }

        // Validate amount
        if (
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                message: "Amount must be a valid positive number."
            });
        }

        // Validate transaction type
        if (!["income", "expense"].includes(type.toLowerCase())) {
            return res.status(400).json({
                message: "Type must be income or expense."
            });
        }

        // Insert transaction
        const result = await pool.query(
            `INSERT INTO transactions
            (user_id, type, amount, category, description, date)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                req.user.id,
                type.toUpperCase(),
                Number(amount),
                category,
                description || null,
                date
            ]
        );

        res.status(201).json({
            message: "Transaction added successfully!",
            transaction: result.rows[0]
        });

    } catch (error) {
        console.error("TRANSACTION ERROR:", error);

        res.status(500).json({
            message: "Server error while adding transaction.",
            error: error.message,
            code: error.code
        });
    }
});
// ---------- GET ALL TRANSACTIONS ----------
router.get("/", requireAuth, async function (req, res) {
    try {
        const result = await pool.query(
            `SELECT * FROM transactions
             WHERE user_id = $1
             ORDER BY date DESC`,
            [req.user.id]
        );

        res.json({
            message: "Transactions fetched successfully!",
            transactions: result.rows
        });

    } catch (error) {
        console.error("FETCH TRANSACTION ERROR:", error);

        res.status(500).json({
            message: "Server error while fetching transactions."
        });
    }
});
// ---------- DELETE TRANSACTION ----------
router.delete("/:id", requireAuth, async function (req, res) {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM transactions
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Transaction not found."
            });
        }

        res.json({
            message: "Transaction deleted successfully!",
            transaction: result.rows[0]
        });

    } catch (error) {
        console.error("DELETE TRANSACTION ERROR:", error);

        res.status(500).json({
            message: "Server error while deleting transaction."
        });
    }
});
// ---------- UPDATE TRANSACTION ----------
router.put("/:id", requireAuth, async function (req, res) {
    try {
        const { id } = req.params;
        const { amount, type, category, description, date } = req.body;

        if (!amount || !type || !category || !date) {
            return res.status(400).json({
                message: "Amount, type, category and date are required."
            });
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({
                message: "Amount must be a valid positive number."
            });
        }

        if (!["income", "expense"].includes(type.toLowerCase())) {
            return res.status(400).json({
                message: "Type must be income or expense."
            });
        }

        const result = await pool.query(
            `UPDATE transactions
             SET amount = $1,
                 type = $2,
                 category = $3,
                 description = $4,
                 date = $5
             WHERE id = $6 AND user_id = $7
             RETURNING *`,
            [
                Number(amount),
                type.toUpperCase(),
                category,
                description || null,
                date,
                id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Transaction not found."
            });
        }

        res.json({
            message: "Transaction updated successfully!",
            transaction: result.rows[0]
        });

    } catch (error) {
        console.error("UPDATE TRANSACTION ERROR:", error);

        res.status(500).json({
            message: "Server error while updating transaction."
        });
    }
});
// ---------- DASHBOARD SUMMARY ----------
router.get("/summary", requireAuth, async function (req, res) {
    try {
        const result = await pool.query(
            `SELECT
                COALESCE(SUM(CASE
                    WHEN type = 'INCOME' THEN amount
                    ELSE 0
                END), 0) AS total_income,

                COALESCE(SUM(CASE
                    WHEN type = 'EXPENSE' THEN amount
                    ELSE 0
                END), 0) AS total_expenses

             FROM transactions
             WHERE user_id = $1`,
            [req.user.id]
        );

        const totalIncome = Number(result.rows[0].total_income);
        const totalExpenses = Number(result.rows[0].total_expenses);

        res.json({
            totalIncome,
            totalExpenses,
            balance: totalIncome - totalExpenses
        });

    } catch (error) {
        console.error("SUMMARY ERROR:", error);

        res.status(500).json({
            message: "Server error while fetching summary."
        });
    }
});
// GET /dashboard - fetch dashboard summary and recent transactions
router.get("/dashboard", requireAuth, async function (req, res) {
    try {
        const result = await pool.query(
            `
            WITH summary AS (
                SELECT
                    COALESCE(
                        SUM(amount) FILTER (WHERE type = 'INCOME'), 0
                    ) AS total_income,
                    COALESCE(
                        SUM(amount) FILTER (WHERE type = 'EXPENSE'), 0
                    ) AS total_expenses,
                    COUNT(*) AS total_transactions
                FROM transactions
                WHERE user_id = $1
            ),
            recent AS (
                SELECT COALESCE(
                    json_agg(row_to_json(t)), '[]'::json
                ) AS transactions
                FROM (
                    SELECT id, type, amount, category, description, date
                    FROM transactions
                    WHERE user_id = $1
                    ORDER BY date DESC, id DESC
                    LIMIT 5
                ) t
            )
            SELECT
                summary.total_income,
                summary.total_expenses,
                summary.total_transactions,
                recent.transactions
            FROM summary
            CROSS JOIN recent
            `,
            [req.user.id]
        );

        const data = result.rows[0];

        const totalIncome = Number(data.total_income);
        const totalExpenses = Number(data.total_expenses);

        res.json({
            totalIncome,
            totalExpenses,
            balance: totalIncome - totalExpenses,
            transactionCount: Number(data.total_transactions),
            recentTransactions: data.transactions
        });

    } catch (error) {
        console.error("DASHBOARD ERROR:", error);
        res.status(500).json({
            message: "Unable to load dashboard."
        });
    }
});
module.exports = router;
