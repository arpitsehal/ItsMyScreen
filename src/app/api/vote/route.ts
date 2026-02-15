import { db } from "@/lib/firebase";
import { doc, runTransaction, arrayUnion } from "firebase/firestore";
import { NextResponse } from "next/server";
import { headers } from "next/headers";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { pollId, optionId } = body;

        if (!pollId || optionId === undefined) {
            return NextResponse.json(
                { error: "Invalid data. Poll ID and Option ID required." },
                { status: 400 }
            );
        }

        // Get IP address
        const headersList = await headers();
        const forwardedFor = headersList.get("x-forwarded-for");
        const ip = forwardedFor ? forwardedFor.split(",")[0] : "unknown";

        const pollRef = doc(db, "polls", pollId);

        await runTransaction(db, async (transaction) => {
            const pollDoc = await transaction.get(pollRef);
            if (!pollDoc.exists()) {
                throw "Poll does not exist!";
            }

            const pollData = pollDoc.data();
            const ipAddresses = pollData.ipAddresses || [];

            // Check if IP already voted
            if (ipAddresses.includes(ip)) {
                throw "You have already voted on this poll.";
            }

            // Check if option exists
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const optionIndex = pollData.options.findIndex((opt: any) => opt.id === optionId);
            if (optionIndex === -1) {
                throw "Option not found.";
            }

            // Increment vote
            const newOptions = [...pollData.options];
            newOptions[optionIndex].votes += 1;

            transaction.update(pollRef, {
                options: newOptions,
                ipAddresses: arrayUnion(ip),
            });
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error submitting vote:", error);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const errorMessage = typeof error === 'string' ? error : (error as any).message || "Internal Server Error";

        // Return 403 for double voting, 404 for not found, 500 otherwise
        let status = 500;
        if (errorMessage.includes("already voted")) status = 403;
        if (errorMessage.includes("not exist")) status = 404;

        return NextResponse.json(
            { error: errorMessage },
            { status: status }
        );
    }
}
