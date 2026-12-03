
/* ==================================
   ETHAN ARAGON - CONTACT API
   CLOUDFLARE D1 + BREVO
   ================================== */

export async function onRequestPost(context) {

    const { request, env } = context;

    // Check required services
    if (
        !env.DB ||
        !env.BREVO_API_KEY ||
        !env.CONTACT_FROM_EMAIL ||
        !env.CONTACT_TO_EMAIL ||
        !env.TURNSTILE_SECRET_KEY
    ) {
        return Response.json(
            { error: "Contact service is not configured." },
            { status: 500 }
        );
    }

    try {

        const form = await request.formData();

        const value = (key) =>
            typeof form.get(key) === "string"
                ? form.get(key).trim()
                : "";

        const name = value("name").replace(/[\r\n]/g, " ");
        const email = value("email").toLowerCase();
        const message = value("message");
        const token = value("cf-turnstile-response");

        // Basic bot protection
        if (value("website")) {
            return Response.json({
                success: true,
                message: "Message received."
            });
        }

        // Validate submitted fields
        const validEmail =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        if (
            name.length < 2 ||
            name.length > 120 ||
            !validEmail ||
            email.length > 254 ||
            message.length < 3 ||
            message.length > 5000
        ) {
            return Response.json(
                { error: "Please complete every field correctly." },
                { status: 400 }
            );
        }

        if (!token) {
            return Response.json(
                { error: "Please complete the security check." },
                { status: 400 }
            );
        }

        // Verify Cloudflare Turnstile
        const verification = await fetch(
            "https://challenges.cloudflare.com/turnstile/v0/siteverify",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    secret: env.TURNSTILE_SECRET_KEY,
                    response: token,
                    remoteip:
                        request.headers.get("CF-Connecting-IP") ||
                        undefined
                })
            }
        );

        if (!verification.ok) {
            throw new Error("Security service unavailable.");
        }

        const result = await verification.json();

        if (
            !result.success ||
            result.hostname !== new URL(request.url).hostname
        ) {
            return Response.json(
                { error: "Security verification failed. Please try again." },
                { status: 403 }
            );
        }

        // Save the message to D1
        const saved = await env.DB.prepare(
            `INSERT INTO contact_messages
             (name, email, message)
             VALUES (?, ?, ?)`
        )
        .bind(name, email, message)
        .run();

        const id = saved.meta.last_row_id;

        // Send an email notification through Brevo
        const emailResponse = await fetch(
            "https://api.brevo.com/v3/smtp/email",
            {
                method: "POST",
                headers: {
                    "api-key": env.BREVO_API_KEY,
                    "Content-Type": "application/json",
                    "accept": "application/json"
                },
                body: JSON.stringify({

                    sender: {
                        name: "Ethan Aragon Website",
                        email: env.CONTACT_FROM_EMAIL
                    },

                    to: [{
                        email: env.CONTACT_TO_EMAIL
                    }],

                    // Replies go to the visitor
                    replyTo: {
                        name: name,
                        email: email
                    },

                    subject:
                        "New message from Ethan Aragon website",

                    textContent:
                        `NEW WEBSITE MESSAGE\n\n` +
                        `Name: ${name}\n` +
                        `Email: ${email}\n\n` +
                        `Message:\n${message}\n\n` +
                        `Message ID: ${id}`
                })
            }
        );

        if (!emailResponse.ok) {

            console.error(
                "Contact email error:",
                emailResponse.status,
                await emailResponse.text()
            );

            await env.DB.prepare(
                `UPDATE contact_messages
                 SET email_status = 'failed'
                 WHERE id = ?`
            )
            .bind(id)
            .run();

            return Response.json(
                {
                    error:
                        "Your message was saved, but the email notification failed."
                },
                { status: 502 }
            );
        }

        await env.DB.prepare(
            `UPDATE contact_messages
             SET email_status = 'accepted'
             WHERE id = ?`
        )
        .bind(id)
        .run();

        return Response.json({
            success: true,
            message: "Message submitted! Thanks for reaching out."
        });

    } catch (error) {

        console.error("Contact form error:", error);

        return Response.json(
            { error: "Unable to send your message right now." },
            { status: 500 }
        );

    }
}
