
const API_URL = "http://localhost:5001/api/auth/login";

document.getElementById("loginForm").addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const message = document.getElementById("loginMessage");

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            message.innerText = data.message || "Invalid email or password.";
            message.style.color = "red";
            return;
        }

        // Save JWT token
        localStorage.setItem("token", data.token);

        // Save user details
        localStorage.setItem("userName", data.user.name);
        localStorage.setItem("userEmail", data.user.email);

        message.innerText = "Login successful!";
        message.style.color = "green";

        setTimeout(function() {
            window.location.href = "dashboard.html";
        }, 1000);

    } catch (error) {
        console.error("Login error:", error);
        message.innerText = "Unable to connect to server.";
        message.style.color = "red";
    }

});
