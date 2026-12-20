
const passwordInput = document.getElementById("password");
const lengthInput = document.getElementById("length");
const lengthValue = document.getElementById("lengthValue");
const message = document.getElementById("message");

function showMessage(text, success = true) {
    message.textContent = text;
    message.className = success ? "message success" : "message error";
}

lengthInput.addEventListener("input", () => {
    lengthValue.textContent = lengthInput.value;
});

// Show / hide password
document.getElementById("togglePassword").addEventListener("click", function () {
    const hidden = passwordInput.type === "password";

    passwordInput.type = hidden ? "text" : "password";
    this.textContent = hidden ? "Hide" : "Show";
});

// Generate password
document.getElementById("generateBtn").addEventListener("click", async () => {
    try {
        const response = await fetch("/generate", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                length: Number(lengthInput.value),
                uppercase: document.getElementById("uppercase").checked,
                lowercase: document.getElementById("lowercase").checked,
                numbers: document.getElementById("numbers").checked,
                symbols: document.getElementById("symbols").checked
            })
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.error, false);
            return;
        }

        passwordInput.value = data.password;
        showMessage("Strong password generated. You can now save it.");

    } catch (error) {
        showMessage("Could not generate password.", false);
    }
});

// Save password
document.getElementById("passwordForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const website = document.getElementById("website").value.trim();
    const username = document.getElementById("username").value.trim();
    const password = passwordInput.value;

    try {
        const response = await fetch("/save", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({website, username, password})
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.error, false);
            return;
        }

        showMessage(data.message);

        document.getElementById("passwordForm").reset();
        passwordInput.type = "password";
        document.getElementById("togglePassword").textContent = "Show";
        lengthValue.textContent = lengthInput.value;

        loadPasswords();

    } catch (error) {
        showMessage("Unable to save password.", false);
    }
});

// Load saved accounts
async function loadPasswords() {
    try {
        const response = await fetch("/passwords");
        const accounts = await response.json();

        const list = document.getElementById("passwordList");
        document.getElementById("count").textContent =
            `${accounts.length} Accounts`;

        list.innerHTML = "";

        if (accounts.length === 0) {
            list.innerHTML = '<p class="empty">No saved accounts yet. Add your first account!</p>';
            return;
        }

        accounts.forEach(account => {
            const item = document.createElement("div");
            item.className = "account";

            const details = document.createElement("div");
            details.className = "account-details";

            const title = document.createElement("h3");
            title.textContent = account.website;

            const username = document.createElement("p");
            username.textContent = account.username;

            const masked = document.createElement("p");
            masked.textContent = "••••••••••••";
            masked.className = "masked";

            details.append(title, username, masked);

            const actions = document.createElement("div");
            actions.className = "actions";

            const reveal = document.createElement("button");
            reveal.textContent = "Show";
            reveal.className = "small-btn";

            const copy = document.createElement("button");
            copy.textContent = "Copy";
            copy.className = "small-btn";

            const remove = document.createElement("button");
            remove.textContent = "Delete";
            remove.className = "small-btn delete-btn";

            let currentPassword = "";

            async function getPassword() {
                const result = await fetch(`/reveal/${account.id}`);
                const data = await result.json();

                if (!result.ok) {
                    throw new Error(data.error || "Could not retrieve password.");
                }

                return data.password;
            }

            reveal.addEventListener("click", async () => {
                try {
                    currentPassword = await getPassword();
                    const showing = reveal.textContent === "Hide";

                    masked.textContent = showing
                        ? "••••••••••••"
                        : currentPassword;

                    reveal.textContent = showing ? "Show" : "Hide";
                } catch (error) {
                    showMessage(error.message, false);
                }
            });

            copy.addEventListener("click", async () => {
                try {
                    currentPassword = await getPassword();
                    await navigator.clipboard.writeText(currentPassword);
                    showMessage("Password copied!");
                } catch (error) {
                    showMessage("Could not copy password. Check browser permissions.", false);
                }
            });

            remove.addEventListener("click", async () => {
                if (!confirm(`Delete the saved password for ${account.website}?`)) {
                    return;
                }

                const result = await fetch(`/delete/${account.id}`, {
                    method: "DELETE"
                });

                if (result.ok) {
                    showMessage("Account deleted successfully.");
                    loadPasswords();
                }
            });

            actions.append(reveal, copy, remove);
            item.append(details, actions);
            list.appendChild(item);
        });

    } catch (error) {
        showMessage("Unable to load saved accounts.", false);
    }
}

// Load existing accounts when page opens
loadPasswords();
