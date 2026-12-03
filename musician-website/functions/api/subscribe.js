
/* ==================================
   ETHAN ARAGON - NEWSLETTER SIGNUP
   CLOUDFLARE D1 + BREVO
   ================================== */

export async function onRequestPost(context) {

    const database = context.env.DB;
    const brevoKey = context.env.BREVO_API_KEY;

    // Check required services
    if (!database || !brevoKey) {
        return Response.json(
            { error: "Newsletter service is unavailable." },
            { status: 500 }
        );
    }

    try {

        // Read the email from the existing signup form
        const formData = await context.request.formData();
        const submittedEmail = formData.get("email");

        if (typeof submittedEmail !== "string") {
            return Response.json(
                { error: "Please enter an email address." },
                { status: 400 }
            );
        }

        const email = submittedEmail.trim().toLowerCase();

        // Validate the email address
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            email.length > 254 ||
            !emailPattern.test(email)
        ) {
            return Response.json(
                { error: "Please enter a valid email address." },
                { status: 400 }
            );
        }

        // Request double opt-in confirmation from Brevo
        const brevoResponse = await fetch(
            "https://api.brevo.com/v3/contacts/doubleOptinConfirmation",
            {
                method: "POST",
                headers: {
                    "api-key": brevoKey,
                    "Content-Type": "application/json",
                    "accept": "application/json"
                },

                body: JSON.stringify({
                    email: email,

                    // Ethan Aragon Updates mailing list
                    includeListIds: [3],

                    // Subscription confirmation template
                    templateId: 1,

                    // Where visitors go after confirming
                    redirectionUrl:
                        "https://ethan-aragon-website.pages.dev/"
                })
            }
        );

        // Stop if Brevo rejects the request
        if (!brevoResponse.ok) {

            const details = await brevoResponse.text();

            console.error(
                "Brevo error:",
                brevoResponse.status,
                details
            );

            return Response.json(
                {
                    error:
                        "Unable to send confirmation email right now."
                },
                { status: 502 }
            );
        }

        // Store the signup request in Cloudflare D1
        // New signups remain pending until confirmed
        await database.prepare(
            `INSERT OR IGNORE INTO subscribers (email, status)
             VALUES (?, 'pending')`
        )
        .bind(email)
        .run();

        // Tell the visitor to check their inbox
        return Response.json({
            success: true,
            message: "Check your inbox to confirm your subscription!"
        });

    } catch (error) {

        console.error("Newsletter signup error:", error);

        return Response.json(
            { error: "Unable to process your signup." },
            { status: 500 }
        );

    }

}
