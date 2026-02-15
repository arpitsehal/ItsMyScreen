"use client";

import { useEffect, useState, use } from "react";
import { db } from "@/lib/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { Loader2, Share2, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Option {
    id: number;
    text: string;
    votes: number;
}

interface Poll {
    question: string;
    options: Option[];
}

export default function PollPage({ params }: { params: Promise<{ id: string }> }) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id } = use(params);
    const [poll, setPoll] = useState<Poll | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [voting, setVoting] = useState(false);
    const [votedOptionId, setVotedOptionId] = useState<number | null>(null);
    const [hasVoted, setHasVoted] = useState(false);

    useEffect(() => {
        // Check local storage for previous vote
        const storedVote = localStorage.getItem(`voted_poll_${id}`);
        if (storedVote) {
            setHasVoted(true);
            setVotedOptionId(Number(storedVote));
        }

        if (!id) return;

        const unsubscribe = onSnapshot(doc(db, "polls", id), (doc) => {
            setLoading(false);
            if (doc.exists()) {
                setPoll(doc.data() as Poll);
            } else {
                setError("Poll not found");
            }
        }, (err) => {
            console.error(err);
            setError("Failed to load poll");
            setLoading(false);
        });

        return () => unsubscribe();
    }, [id]);

    const handleVote = async (optionId: number) => {
        if (hasVoted) return;

        setVoting(true);
        try {
            const res = await fetch("/api/vote", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ pollId: id, optionId }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to submit vote");
            }

            // Success
            setHasVoted(true);
            setVotedOptionId(optionId);
            localStorage.setItem(`voted_poll_${id}`, optionId.toString());

        } catch (err) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setError((err as any).message);
        } finally {
            setVoting(false);
        }
    };

    const handleShare = () => {
        navigator.clipboard.writeText(window.location.href);
        alert("Link copied to clipboard!");
    };

    const totalVotes = poll?.options.reduce((acc, curr) => acc + curr.votes, 0) || 0;

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
                <div className="text-center text-red-500 bg-white p-8 rounded-xl shadow">
                    <AlertCircle className="w-12 h-12 mx-auto mb-4" />
                    <h1 className="text-xl font-bold">Error</h1>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    if (!poll) return null; // Should be handled by error state

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="p-6 bg-indigo-600 text-white relative">
                    <h1 className="text-2xl font-bold pr-8">{poll.question}</h1>
                    <button
                        onClick={handleShare}
                        className="absolute top-4 right-4 p-2 bg-indigo-500 rounded-full hover:bg-indigo-400 transition-colors"
                        title="Share Poll"
                    >
                        <Share2 className="w-5 h-5" />
                    </button>
                    <div className="mt-2 text-indigo-200 text-sm">{totalVotes} votes</div>
                </div>

                <div className="p-6 space-y-4">
                    {poll.options.map((option) => {
                        const percentage = totalVotes === 0 ? 0 : Math.round((option.votes / totalVotes) * 100);
                        const isWinner = totalVotes > 0 && option.votes === Math.max(...poll.options.map(o => o.votes));

                        return (
                            <div key={option.id} className="relative">
                                {/* Progress Bar Background */}
                                <div className="absolute inset-0 bg-gray-100 rounded-lg overflow-hidden h-full">
                                    <div
                                        className={cn(
                                            "h-full transition-all duration-500 ease-out",
                                            hasVoted
                                                ? (isWinner ? "bg-indigo-100" : "bg-gray-200")
                                                : "bg-transparent"
                                        )}
                                        style={{ width: hasVoted ? `${percentage}%` : '0%' }}
                                    />
                                </div>

                                {/* Content */}
                                <button
                                    onClick={() => handleVote(option.id)}
                                    disabled={hasVoted || voting}
                                    className={cn(
                                        "relative w-full text-left p-4 rounded-lg border-2 transition-all flex justify-between items-center z-10",
                                        hasVoted
                                            ? "cursor-default border-transparent"
                                            : "border-gray-200 hover:border-indigo-500 hover:bg-indigo-50 active:scale-[0.99]",
                                        votedOptionId === option.id && "border-indigo-500 ring-1 ring-indigo-500 bg-indigo-50/50"
                                    )}
                                >
                                    <span className={cn("font-medium text-gray-900", hasVoted && votedOptionId === option.id && "text-indigo-700")}>
                                        {option.text}
                                    </span>

                                    {hasVoted && (
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-bold text-gray-700">{percentage}%</span>
                                            {votedOptionId === option.id && <CheckCircle className="w-5 h-5 text-indigo-600" />}
                                        </div>
                                    )}
                                </button>
                            </div>
                        );
                    })}
                </div>

                {hasVoted && (
                    <div className="px-6 pb-6 text-center">
                        <p className="text-sm text-gray-500">
                            Vote submitted! Values function in real-time.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
