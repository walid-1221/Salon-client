"use client";

// TestimonialsClient Component
// Renders a continuous scrolling marquee of customer reviews along with an overall rating summary card.

import React from "react";
import Marquee from "react-fast-marquee";

// Type definition for a single review object received from the backend API
type Review = {
  _id?: string;
  name?: string;
  country?: string;
  text?: string;
  rating?: number;
};

export default function TestimonialsClient({
  reviews,
}: {
  reviews: Review[];
}) {
  // Limit the displayed reviews to a maximum of 10 to keep the marquee balanced
  const displayReviews = reviews ? reviews.slice(0, 10) : [];

  // Fallback UI when there are no reviews available
  if (displayReviews.length === 0) {
    return (
      <p className="text-center text-gray-400 py-10">
        No reviews yet. Be the first to write one!
      </p>
    );
  }

  return (
    <section className="w-full overflow-hidden bg-[#0a0a0a] py-6 md:py-8">
      {/* Testimonials Marquee Container */}
      <div className="w-full overflow-hidden">
        <Marquee
          direction="left"
          gradient={true}
          gradientColor="#0a0a0a"
          gradientWidth={80}
          speed={35}
          pauseOnHover={true}
          className="py-3"
          style={{
            overflow: "hidden",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >

          {/* Static Rating Summary Box */}
          <div
            className="
              mx-3
              w-[280px] md:w-[300px]
              min-h-[230px]
              box-border
              bg-gradient-to-br from-[#1a1a1a] to-[#111111]
              border border-white/10
              rounded-[18px]
              p-5 md:p-6
              flex flex-col items-center justify-center
              text-center
              shrink-0
              shadow-xl
            "
          >
            {/* Rating Summary Heading */}
            <h3 className="text-white text-lg font-bold mb-4">
              Stylish Haircuts to
              <br />
              Premium Services
            </h3>

            {/* Overall Rating Score */}
            <div className="text-white text-5xl font-black mb-3">
              4.9
              <span className="text-gray-500 text-2xl">
                {' '} / 5.0
              </span>
            </div>

            {/* Static 5-star visual indicator */}
            <div className="flex gap-1 text-orange-500 mb-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <svg
                  key={star}
                  width="19"
                  height="19"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                </svg>
              ))}
            </div>

            {/* Total Review Count Label */}
            <p className="text-gray-400 text-sm">
              400+ Reviews
            </p>
          </div>

          {/* Dynamic Customer Review Cards */}
          {displayReviews.map((review, index) => (
            <div
              key={index}
              className="
                mx-3
                w-[320px] md:w-[420px]
                min-h-[230px]
                box-border
                bg-[#151515]
                border border-white/10
                rounded-[18px]
                p-5 md:p-7
                flex flex-col
                shrink-0
                shadow-xl
                hover:border-orange-500/50
                transition-all duration-300
                group
              "
            >

              {/* Decorative Quote Icon */}
              <div className="mb-3 text-orange-500 opacity-80 group-hover:opacity-100 transition-opacity">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                </svg>
              </div>

              {/* Review Text Content with HTML Entity Quotes */}
              <p className="
                text-gray-300
                leading-relaxed
                flex-grow
                mb-5
                text-sm md:text-[15px]
                line-clamp-4
              ">
                &ldquo;{review.text}&rdquo;
              </p>

              {/* Dynamic Star Rating based on numerical rating value */}
              <div className="flex items-center gap-1 text-orange-500 mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <svg
                    key={star}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill={
                      star <= Math.round(Number(review.rating) || 5)
                        ? 'currentColor'
                        : 'none'
                    }
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                  </svg>
                ))}

                {/* Numerical Rating Display */}
                <span className="text-white text-sm font-bold ml-2">
                  {Number(review.rating || 5).toFixed(1)}
                </span>
              </div>

              {/* Customer Information Footer */}
              <div className="
                flex items-center gap-3
                pt-4
                border-t border-white/10
              ">

                {/* Avatar displaying the first letter of the customer's name */}
                <div className="
                  w-10 h-10
                  rounded-full
                  bg-orange-500/20
                  text-orange-500
                  flex items-center justify-center
                  font-bold text-lg
                  uppercase
                  shrink-0
                ">
                  {review.name ? review.name.charAt(0) : 'U'}
                </div>

                {/* Customer Name and Country */}
                <div>
                  <h4 className="font-bold text-white text-sm">
                    {review.name || 'Anonymous'}
                  </h4>

                  <p className="text-xs text-gray-500">
                    {review.country || 'Unknown'}
                  </p>
                </div>

              </div>
            </div>
          ))}

        </Marquee>
      </div>
    </section>
  );
}