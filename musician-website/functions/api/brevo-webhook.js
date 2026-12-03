
/* =========================================
   ETHAN ARAGON - BREVO TO D1 SYNC
   ========================================= */

const LIST_ID = 3; // Ethan Aragon Updates

export async function onRequestPost(context) {

    const { request, env } = context;

    // Check that our Cloudflare secrets exist
    if (
        !env.DB ||
        !env.BREVO_API_KEY ||
        !env.BREVO_WEBHOOK_SECRET
    ) {
        return Response.json(
            { error: "Service not configured." },
            { status: 500 }
        );
    }

    // Verify the secret header sent by Brevo
    const receivedSecret = request.headers.get(
        "X-EA-Webhook-Secret"
    );

    if (
        !receivedSecret ||
        receivedSecret !== env.BREVO_WEBHOOK_SECRET
    ) {
        return Response.json(
            { error: "Unauthorized." },
            { status: 401 }
        );
    }

    try {

        // Read the event sent by Brevo
        const payload = await request.json();

        const event = payload.event;
        const email = typeof payload.email === "string"
            ? payload.email.trim().toLowerCase()
            : "";

        // Only process relevant subscription events
        const validEvents = [
            "list_addition",
            "unsubscribe",
            "unsubscribed",
            "contact_updated"
        ];

        if (
            !validEvents.includes(event) ||
            !email ||
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            return Response.json({ ignored: true });
        }

        // Ignore list additions outside Ethan's list
        if (event === "list_addition") {

            const addedLists = Array.isArray(payload.list_id)
                ? payload.list_id.map(Number)
                : [];

            if (!addedLists.includes(LIST_ID)) {
                return Response.json({ ignored: true });
            }
        }

        // Ask Brevo for the contact's CURRENT state.
        // This helps protect against old or repeated events.
        const brevoResponse = await fetch(
            "https://api.brevo.com/v3/contacts/" +
            encodeURIComponent(email),
            {
                headers: {
                    "api-key": env.BREVO_API_KEY,
                    "accept": "application/json"
                }
            }
        );

        if (!brevoResponse.ok) {

            console.error(
                "Unable to check Brevo contact:",
                brevoResponse.status
            );

            return Response.json(
                { error: "Brevo lookup failed." },
                { status: 502 }
            );
        }

        const contact = await brevoResponse.json();

        // Check whether the contact belongs to our list
        const listIds = Array.isArray(contact.listIds)
            ? contact.listIds.map(Number)
            : [];

        const unsubscribedLists =
            Array.isArray(contact.listUnsubscribed)
                ? contact.listUnsubscribed.map(Number)
                : [];

        const isOnOurList = listIds.includes(LIST_ID);

        const isBlocked =
            contact.emailBlacklisted === true ||
            unsubscribedLists.includes(LIST_ID);

        let newStatus = null;

        if (isBlocked) {

            newStatus = "unsubscribed";

        } else if (isOnOurList) {

            newStatus = "subscribed";

        } else if (
            event === "unsubscribe" ||
            event === "unsubscribed"
        ) {

            // Only use the unsubscribe event when it
            // specifically identifies Ethan's list
            const removedLists =
                Array.isArray(payload.list_id)
                    ? payload.list_id.map(Number)
                    : [];

            if (removedLists.includes(LIST_ID)) {
                newStatus = "unsubscribed";
            }
        }

        if (!newStatus) {
            return Response.json({ ignored: true });
        }

        // Update only subscribers already recorded in D1.
        // Do not create subscribers from webhook requests.
        const result = await env.DB.prepare(
            `UPDATE subscribers
             SET status = ?
             WHERE email = ?`
        )
        .bind(newStatus, email)
        .run();

        return Response.json({
            success: true,
            updated: result.meta.changes
        });

    } catch (error) {

        console.error("Brevo sync error:", error);

        return Response.json(
            { error: "Unable to sync contact." },
            { status: 500 }
        );

    }
}
