
/* ==================================
   ETHAN ARAGON - NEWSLETTER FORM
   ================================== */

document.addEventListener("DOMContentLoaded", function () {

    const form = document.querySelector(".mailing-form");
    const status = document.getElementById("mailing-status");

    if (!form || !status) return;

    const button = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", async function (event) {

        // Prevent the webpage from refreshing
        event.preventDefault();

        button.disabled = true;
        status.textContent = "SUBSCRIBING...";

        try {

            // Send the email to Cloudflare
            const response = await fetch("/api/subscribe", {
                method: "POST",
                body: new FormData(form)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to subscribe."
                );
            }

            // Confirm successful signup
            status.textContent = data.message;

            // Clear the email field
            form.reset();

        } catch (error) {

            status.textContent =
                error.message || "Something went wrong.";

        } finally {

            button.disabled = false;

        }

    });

});
