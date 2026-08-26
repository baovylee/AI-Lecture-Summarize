import React, { useEffect, useCallback } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ImageOffIcon } from "./Icons";
import { API_ORIGIN } from "../api/lectureApi";

/**
 * Displays the lecture as a real slide deck rendered from the PDF pages:
 * one large slide at a time, prev/next controls, a page counter, and a
 * thumbnail filmstrip to jump to any page. Falls back to a friendly message
 * if the server couldn't render page images (e.g. Poppler isn't installed).
 */
export default function SlideViewer({ doc, slideIndex, onSlideIndexChange }) {
  const slideImages = doc?.slideImages || [];
  const hasSlides = slideImages.length > 0;

  const goPrev = useCallback(() => {
    onSlideIndexChange((i) => Math.max(0, i - 1));
  }, [onSlideIndexChange]);

  const goNext = useCallback(() => {
    onSlideIndexChange((i) => Math.min(slideImages.length - 1, i + 1));
  }, [onSlideIndexChange, slideImages.length]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goPrev, goNext]);

  if (!hasSlides) {
    return (
      <div className="slide-viewer">
        <div className="slide-stage">
          <div className="slide-empty">
            <ImageOffIcon />
            <p>
              {doc?.slideError ||
                "No slide images available for this document yet."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentSrc = `${API_ORIGIN}${doc.slideBaseUrl}${slideImages[slideIndex]}`;

  return (
    <div className="slide-viewer">
      <div className="slide-stage">
        <button className="slide-nav-btn prev" onClick={goPrev} disabled={slideIndex === 0}>
          <ChevronLeftIcon />
        </button>

        <img src={currentSrc} alt={`Slide ${slideIndex + 1}`} />

        <button
          className="slide-nav-btn next"
          onClick={goNext}
          disabled={slideIndex === slideImages.length - 1}
        >
          <ChevronRightIcon />
        </button>

        <div className="slide-counter">
          {slideIndex + 1} / {slideImages.length}
        </div>
      </div>

      <div className="slide-thumbs">
        {slideImages.map((filename, idx) => (
          <button
            key={filename}
            className={`slide-thumb${idx === slideIndex ? " active" : ""}`}
            onClick={() => onSlideIndexChange(idx)}
          >
            <img src={`${API_ORIGIN}${doc.slideBaseUrl}${filename}`} alt={`Page ${idx + 1} thumbnail`} />
          </button>
        ))}
      </div>
    </div>
  );
}
