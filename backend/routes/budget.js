
const express = require("express");
const pool = require("../db");
const requireAuth = require("../middleware/auth");

const router = express.Router();

// ---------- GET BUDGETS ----------
router.get("/", requireAuth, async function (req, res) {
    try {
        const month = req.query.month;

        if (!month || !/^\d{4}-\d{2}$/.test(month)) {
            return res.status(400).json({
                message: "A valid month (YYYY-MM) is required."
            });
        }

        const result = await pool.query(
            `SELECT * FROM budgets
             WHERE user_id = $1
             AND month = $2
             ORDER BY budget_type, category`,
            [req.user.id, `${month}-01`]
        );

        res.json({
            message: "Budgets fetched successfully!",
            budgets: result.rows
        });

    } catch (error) {
        console.error("FETCH BUDGET ERROR:", error);

        res.status(500).json({
            message: "Server error while fetching budgets."
        });
    }
});

// ---------- ADD OR UPDATE BUDGET ----------
router.post("/", requireAuth, async function (req, res) {
    try {
        const { budget_type, category, amount, month } = req.body;

        if (!["monthly", "category"].includes(budget_type)) {
            return res.status(400).json({
                message: "Budget type must be monthly or category."
            });
        }

        if (
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                message: "Enter a valid positive budget amount."
            });
        }

        if (!month || !/^\d{4}-\d{2}$/.test(month)) {
            return res.status(400).json({
                message: "A valid month (YYYY-MM) is required."
            });
        }

        if (budget_type === "category" && !category) {
            return res.status(400).json({
                message: "Category is required."
            });
        }

        const budgetCategory =
            budget_type === "monthly" ? null : category;

        const budgetMonth = `${month}-01`;

        // Check whether this budget already exists
        const existing = await pool.query(
            `SELECT id FROM budgets
             WHERE user_id = $1
             AND budget_type = $2
             AND category IS NOT DISTINCT FROM $3
             AND month = $4`,
            [
                req.user.id,
                budget_type,
                budgetCategory,
                budgetMonth
            ]
        );

        let result;

        if (existing.rows.length > 0) {

            // Update existing budget
            result = await pool.query(
                `UPDATE budgets
                 SET amount = $1
                 WHERE id = $2 AND user_id = $3
                 RETURNING *`,
                [
                    Number(amount),
                    existing.rows[0].id,
                    req.user.id
                ]
            );

        } else {

            // Insert new budget
            result = await pool.query(
                `INSERT INTO budgets
                 (user_id, budget_type, category, amount, month)
                 VALUES ($1, $2, $3, $4, $5)
                 RETURNING *`,
                [
                    req.user.id,
                    budget_type,
                    budgetCategory,
                    Number(amount),
                    budgetMonth
                ]
            );
        }

        res.status(existing.rows.length > 0 ? 200 : 201).json({
            message: "Budget saved successfully!",
            budget: result.rows[0]
        });

    } catch (error) {
        console.error("SAVE BUDGET ERROR:", error);

        res.status(500).json({
            message: "Server error while saving budget."
        });
    }
});

// ---------- DELETE BUDGET ----------
router.delete("/:id", requireAuth, async function (req, res) {
    try {
        const result = await pool.query(
            `DELETE FROM budgets
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Budget not found."
            });
        }

        res.json({
            message: "Budget deleted successfully!",
            budget: result.rows[0]
        });

    } catch (error) {
        console.error("DELETE BUDGET ERROR:", error);

        res.status(500).json({
            message: "Server error while deleting budget."
        });
    }
});

module.exports = router;
