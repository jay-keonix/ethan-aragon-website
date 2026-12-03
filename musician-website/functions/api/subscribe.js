
/* ==================================
   ETHAN ARAGON - NEWSLETTER DATABASE
   ================================== */

export async function onRequestPost(context) {

    const database = context.env.DB;

    // Check that the database is connected
    if (!database) {
        return Response.json(
            { error: "Database connection unavailable." },
            { status: 500 }
        );
    }

    try {

        // Get the submitted email
        const formData = await context.request.formData();
        const submittedEmail = formData.get("email");

        if (typeof submittedEmail !== "string") {
            return Response.json(
                { error: "Please enter an email address." },
                { status: 400 }
            );
        }

        const email = submittedEmail.trim().toLowerCase();

        // Check if the email looks valid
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

        // Save the email in D1
        // Ignore addresses already subscribed
        await database.prepare(
            "INSERT OR IGNORE INTO subscribers (email) VALUES (?)"
        )
        .bind(email)
        .run();

        return Response.json({
            success: true,
            message: "Thanks for signing up!"
        });

    } catch (error) {

        console.error("Newsletter error:", error);

        return Response.json(
            { error: "Unable to subscribe right now." },
            { status: 500 }
        );

    }

}
