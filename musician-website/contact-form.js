
/* ==================================
   ETHAN ARAGON - CONTACT FORM
   ================================== */

document.addEventListener("DOMContentLoaded", function () {

    const form = document.querySelector(".contact-form");
    const status = document.getElementById("contact-status");

    if (!form || !status) return;

    const button = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", async function (event) {

        // Prevent the page from refreshing
        event.preventDefault();

        button.disabled = true;
        status.textContent = "SENDING MESSAGE...";

        try {

            // Send the contact form to Cloudflare
            const response = await fetch("/api/contact", {
                method: "POST",
                body: new FormData(form)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to send message."
                );
            }

            // Show success message and reset the form
            status.textContent = data.message;
            form.reset();

        } catch (error) {

            // Display an error if something goes wrong
            status.textContent =
                error.message || "Something went wrong.";

        } finally {

            button.disabled = false;

            // Reset Cloudflare Turnstile
            if (window.turnstile) {
                window.turnstile.reset();
            }

        }

    });

});
