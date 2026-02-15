import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { question, options } = body;

        if (!question || !options || options.length < 2) {
            return NextResponse.json(
                { error: "Invalid data. Question and at least 2 options required." },
                { status: 400 }
            );
        }

        // Initialize options with 0 votes and an ID
        const formattedOptions = options.map((opt: string, index: number) => ({
            id: index,
            text: opt,
            votes: 0,
        }));

        const docRef = await addDoc(collection(db, "polls"), {
            question,
            options: formattedOptions,
            createdAt: serverTimestamp(),
            ipAddresses: [], // For rate limiting
        });

        return NextResponse.json({ id: docRef.id }, { status: 201 });
    } catch (error) {
        console.error("Error creating poll:", error);
        return NextResponse.json(
            { error: "Internal Server Error" },
            { status: 500 }
        );
    }
}
