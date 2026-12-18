"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";

import { toast } from "@/components/ui/toast";

const BACKEND_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:8000";

export default function ReviewPage() {
  const [formData, setFormData] = React.useState({
    name: "",
    country: "",
    text: "",
    rating: 5,
  });
  const [hoverRating, setHoverRating] = React.useState(0);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);

    try {
      const response = await fetch(`${BACKEND_URL}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        throw new Error((data as { error?: string }).error || "Could not submit your review.");
      }

      toast.add({
        type: "success",
        title: "Review submitted",
        description: "Thank you for helping us improve SalonBook.",
      });
      setFormData({ name: "", country: "", text: "", rating: 5 });
    } catch (error) {
      toast.add({
        type: "error",
        title: "Review failed",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-12 text-white md:py-16">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="mb-8 inline-flex items-center font-medium text-gray-400 transition-colors hover:text-orange-500"
        >
          <ArrowLeft size={18} className="mr-2" />
          Back to Home
        </Link>

        <header className="mb-10 text-center">
          <p className="mb-3 text-sm font-bold tracking-widest text-orange-500">
            TESTIMONIALS
          </p>
          <h1 className="mb-4 text-4xl font-bold md:text-5xl">
            Rate <span className="text-orange-500">Us</span>
          </h1>
          <p className="mx-auto max-w-lg leading-relaxed text-gray-400">
            We value your feedback. Tell us about your SalonBook experience.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-[#151515] p-6 shadow-2xl md:p-10"
        >
          <div className="mb-8 text-center">
            <label className="mb-4 block text-lg font-semibold text-white">
              How would you rate us?
            </label>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFormData((current) => ({ ...current, rating: star }))}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  aria-label={`${star} star${star === 1 ? "" : "s"}`}
                  className="transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star
                    size={40}
                    className={
                      star <= (hoverRating || formData.rating)
                        ? "fill-orange-500 text-orange-500"
                        : "fill-gray-700 text-gray-700"
                    }
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <label className="block text-sm font-medium text-gray-300">
              Your Name *
              <input
                type="text"
                required
                placeholder="e.g. John Doe"
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#0a0a0a] px-4 py-3 text-white outline-none transition placeholder:text-gray-600 focus:border-orange-500 focus:ring-2 focus:ring-orange-500"
                value={formData.name}
                onChange={(event) =>
                  setFormData((current) => ({ ...current, name: event.target.value }))
                }
              />
            </label>

            <label className="block text-sm font-medium text-gray-300">
              Country (Optional)
              <input
                type="text"
                placeholder="e.g. Bangladesh"
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#0a0a0a] px-4 py-3 text-white outline-none transition placeholder:text-gray-600 focus:border-orange-500 focus:ring-2 focus:ring-orange-500"
                value={formData.country}
                onChange={(event) =>
                  setFormData((current) => ({ ...current, country: event.target.value }))
                }
              />
            </label>
          </div>

          <label className="mt-6 block text-sm font-medium text-gray-300">
            Your Review *
            <textarea
              required
              rows={5}
              placeholder="Tell us what you loved about your experience..."
              className="mt-2 w-full resize-none rounded-lg border border-white/10 bg-[#0a0a0a] px-4 py-3 text-white outline-none transition placeholder:text-gray-600 focus:border-orange-500 focus:ring-2 focus:ring-orange-500"
              value={formData.text}
              onChange={(event) =>
                setFormData((current) => ({ ...current, text: event.target.value }))
              }
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 flex w-full items-center justify-center rounded-lg bg-orange-500 py-4 font-bold text-black transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      </div>
    </main>
  );
}
