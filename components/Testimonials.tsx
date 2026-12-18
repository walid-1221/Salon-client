import React from "react";
import TestimonialsClient from "./TestimonialsClient";

type Review = {
  _id: string;
  name: string;
  country: string;
  text: string;
  rating: number;
};

const BACKEND_URL =
  process.env.BACKEND_URL || process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:8000";

export async function Testimonials() {
  let reviews: Review[] = [];

  try {
    const res = await fetch(`${BACKEND_URL}/reviews`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      reviews = (data.reviews || []).slice(0, 10);
    }
  } catch (error) {
    console.error("Failed to fetch reviews", error);
  }

  return (
    <section className="py-20 bg-[#0a0a0a] overflow-hidden">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="mb-12">
          <span className="text-sm font-semibold text-orange-500 uppercase tracking-widest">
            Testimonials
          </span>
          <h2 className="text-4xl md:text-5xl font-bold text-white mt-3">
            Hear From Our <span className="text-orange-500">Happy Clients</span>
          </h2>
        </div>

        <TestimonialsClient reviews={reviews} />
      </div>
    </section>
  );
}
