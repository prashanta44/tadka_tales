/**
 * Mirchi: the Tadka Tales mascot. A small red chilli with a curly green stalk.
 * Moods change the face; motion is CSS-only and switches off for reduced-motion users.
 */
type Mood = "happy" | "wink" | "surprised" | "sleepy" | "cheer";

export function Mascot({
  mood = "happy",
  animation = "wiggle",
  className = "",
  title,
}: {
  mood?: Mood;
  animation?: "wiggle" | "bounce" | "none";
  className?: string;
  title?: string;
}) {
  const motion = animation === "wiggle" ? "animate-wiggle" : animation === "bounce" ? "animate-bob" : "";
  return (
    <svg
      viewBox="0 0 120 160"
      className={`${className} ${motion} origin-[60px_30px]`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {/* stalk */}
      <path d="M60 30 C 58 16, 70 8, 80 12 C 86 14, 84 22, 78 20" stroke="#2F6B3E" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M40 34 C 48 22, 72 22, 80 34 C 70 40, 50 40, 40 34 Z" fill="#3E8A3A" />
      {/* body */}
      <path
        d="M42 36 C 20 50, 22 96, 40 124 C 50 140, 60 152, 66 150 C 72 148, 70 132, 74 116 C 84 84, 96 52, 78 36 C 68 30, 52 30, 42 36 Z"
        fill="#C93425"
      />
      <path d="M48 44 C 38 60, 38 86, 46 104" stroke="#E8604F" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.8" />
      {/* arms */}
      {mood === "cheer" ? (
        <>
          <path d="M30 70 C 16 60, 14 48, 18 40" stroke="#211B17" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M88 66 C 102 56, 104 44, 100 36" stroke="#211B17" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M30 78 C 18 84, 14 94, 18 100" stroke="#211B17" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M86 72 C 98 66, 104 56, 102 48" stroke="#211B17" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}
      {/* face (eyes grouped so an interactive wrapper can make them follow the pointer) */}
      <g className="mascot-eyes">
      {mood === "sleepy" ? (
        <>
          <path d="M44 66 q 5 4 10 0" stroke="#211B17" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M64 64 q 5 4 10 0" stroke="#211B17" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      ) : mood === "wink" ? (
        <>
          <circle cx="50" cy="64" r="5" fill="#211B17" />
          <path d="M64 64 q 5 -4 10 0" stroke="#211B17" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="50" cy="64" r={mood === "surprised" ? 6 : 5} fill="#211B17" />
          <circle cx="69" cy="62" r={mood === "surprised" ? 6 : 5} fill="#211B17" />
          <circle cx="51.5" cy="62" r="1.6" fill="#fff" />
          <circle cx="70.5" cy="60" r="1.6" fill="#fff" />
        </>
      )}
      </g>
      <ellipse cx="42" cy="76" rx="5" ry="3" fill="#F2B632" opacity="0.7" />
      <ellipse cx="78" cy="73" rx="5" ry="3" fill="#F2B632" opacity="0.7" />
      {mood === "surprised" ? (
        <ellipse cx="60" cy="82" rx="5" ry="6" fill="#211B17" />
      ) : mood === "sleepy" ? (
        <path d="M54 82 q 6 3 12 0" stroke="#211B17" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M50 78 C 54 88, 68 88, 72 76" stroke="#211B17" strokeWidth="3.5" fill={mood === "cheer" ? "#7A1E12" : "none"} strokeLinecap="round" />
      )}
    </svg>
  );
}
