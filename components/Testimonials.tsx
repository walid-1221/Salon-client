// Testimonials Component (Server Component)
// Fetches customer reviews from the backend API and passes them to the client-side marquee slider.

import React from "react";
import TestimonialsClient from "./TestimonialsClient";

// Type definition for a single review document returned from the API
type Review = {
  _id: string;
  name: string;
  country: string;
  text: string;
  rating: number;
};

// Backend API base URL from environment variables with a local fallback
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:3000/api";

// Async Server Component to fetch and display testimonials section
export async function Testimonials() {
  // Holds the list of fetched reviews
  let reviews: Review[] = [];

  try {
    // Fetch reviews from the backend without caching to always show fresh data
    const res = await fetch(`${BACKEND_URL}/reviews`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      // Limit to a maximum of 10 reviews for the marquee display
      reviews = (data.reviews || []).slice(0, 10);
    }
  } catch (error) {
    // Log any network or parsing error without crashing the page
    console.error("Failed to fetch reviews", error);
  }

  return (
    // Testimonials section wrapper with dark background
    <section className="py-20 bg-[#0a0a0a] overflow-hidden">
      <div className="container mx-auto px-4 max-w-7xl">
        
        {/* Section Heading */}
        <div className="mb-12">
          <span className="text-sm font-semibold text-orange-500 uppercase tracking-widest">
            Testimonials
          </span>
          <h2 className="text-4xl md:text-5xl font-bold text-white mt-3">
            Hear From Our <span className="text-orange-500">Happy Clients</span>
          </h2>
        </div>

        {/* Client Component rendering the scrolling review cards */}
        <TestimonialsClient reviews={reviews} />
      </div>
    </section>
  );
}