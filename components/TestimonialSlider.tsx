'use client';

// TestimonialSlider Component
// A horizontally scrollable slider displaying customer reviews alongside an overall rating card.

import React, { useRef } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// Props: accepts an array of review objects
export default function TestimonialSlider({ reviews }: { reviews: any[] }) {
  // Reference to the scrollable container DOM element
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scrolls the review container left or right by 350px smoothly
  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { current } = scrollRef;
      current.scrollBy({ left: direction === 'left' ? -350 : 350, behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Navigation Buttons: Left and Right scroll controls */}
      <div className="flex gap-3 justify-end mb-6">
        <button onClick={() => scroll('left')} className="w-12 h-12 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50">
          <ChevronLeft size={24} />
        </button>
        <button onClick={() => scroll('right')} className="w-12 h-12 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50">
          <ChevronRight size={24} />
        </button>
      </div>

      {/* Scrollable Container holding the rating summary and individual review cards */}
      <div ref={scrollRef} className="flex gap-6 overflow-x-auto pb-6" style={{ scrollbarWidth: 'none' }}>
        
        {/* বাম দিকের রেটিং বক্স (Overall Rating Summary Card) */}
        <div className="min-w-[320px] bg-[#1a1a1a] rounded-xl p-8 flex flex-col items-center justify-center text-center flex-shrink-0">
          <h3 className="text-white text-xl font-bold mb-6">Stylish Haircuts to <br /> Premium Services</h3>
          <div className="text-white text-6xl font-black mb-6">4.9 <span className="text-gray-500 text-4xl">/ 5.0</span></div>
          {/* 5-star static rating display */}
          <div className="flex gap-1 text-orange-500 mb-4">
            {[...Array(5)].map((_, i) => (
               <svg key={i} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
            ))}
          </div>
          <p className="text-gray-400 text-sm font-medium">400+ Reviews</p>
        </div>

        {/* রিয়েল রিভিউগুলো (Conditional rendering: Empty state vs Review cards) */}
        {reviews.length === 0 ? (
          // Fallback message when no reviews are available
          <p className="text-gray-500 py-10">No reviews yet. Be the first to write one!</p>
        ) : (
          // Map through reviews array to render each review card
          reviews.map((review, index) => (
            <div key={index} className="min-w-[320px] bg-white border border-gray-100 rounded-xl p-8 flex flex-col flex-shrink-0 shadow-sm">
              
              {/* Quote Icon */}
              <div className="mb-4 text-orange-500">
                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="currentColor"><path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z"/></svg>
              </div>
              
              {/* Review Text */}
              <p className="text-gray-600 leading-relaxed flex-grow mb-6">{review.text}</p>
              
              {/* Dynamic Star Rating based on review.rating count */}
              <div className="flex gap-1 text-orange-500 mb-6">
                {[...Array(review.rating)].map((_, i) => (
                  <svg key={i} xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                ))}
              </div>
              
              {/* Reviewer Information (Avatar initial, Name, Country) */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-bold text-xl uppercase">
                  {review.name.charAt(0)} {/* নামের প্রথম অক্ষর */}
                </div>
                <div>
                  <h4 className="font-bold text-gray-800">{review.name}</h4>
                  <p className="text-sm text-gray-500">{review.country}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}