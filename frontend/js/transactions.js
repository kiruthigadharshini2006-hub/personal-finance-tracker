
const API_URL = "https://personal-finance-tracker-pwdz.onrender.com/api/transactions";
// GET ALL TRANSACTIONS
async function getTransactions() {
    const token = localStorage.getItem("token");

    const response = await fetch(API_URL, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch transactions");
    }

    return Array.isArray(data) ? data : (data.transactions || []);
}


// SAVE TRANSACTION
async function saveTransaction(transaction) {
    const token = localStorage.getItem("token");

    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(transaction)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to save transaction");
    }

    return data;
}


// DELETE TRANSACTION
async function deleteTransactionById(id) {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to delete transaction");
    }

    return data;
}


// UPDATE TRANSACTION
async function updateTransaction(id, transaction) {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(transaction)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to update transaction");
    }

    return data;
}
