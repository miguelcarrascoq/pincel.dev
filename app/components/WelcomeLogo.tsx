"use client";

export default function WelcomeLogo() {
  return (
    <div
      className="flex min-h-screen w-full cursor-pointer items-center justify-center bg-[#1a1a1a]"
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.currentTarget.dispatchEvent(
          new CustomEvent("pincel-start", { bubbles: true })
        );
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.currentTarget.dispatchEvent(
            new CustomEvent("pincel-start", { bubbles: true })
          );
        }
      }}
      aria-label="Click to start drawing"
    >
      <div className="flex items-center gap-5">
        {/* Three brush strokes - horizontal bars with soft edges */}
        <svg
          width={80}
          height={52}
          viewBox="0 0 80 52"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0"
          aria-hidden
        >
          {/* Top - dark green */}
          <rect
            x={4}
            y={6}
            width={72}
            height={12}
            rx={6}
            fill="#2d6b2d"
          />
          {/* Middle - sky blue */}
          <rect
            x={6}
            y={20}
            width={68}
            height={12}
            rx={6}
            fill="#4fc3f7"
          />
          {/* Bottom - pink */}
          <rect
            x={2}
            y={34}
            width={76}
            height={12}
            rx={6}
            fill="#e91e8c"
          />
        </svg>
        {/* Text PINCEL.dev */}
        <span className="font-sans text-3xl font-medium tracking-tight text-[#b0b0b0]">
          PINCEL<span className="text-[#b0b0b0]">.dev</span>
        </span>
      </div>
    </div>
  );
}
