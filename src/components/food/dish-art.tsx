/**
 * Original illustrated dish artwork (SVG, no external assets). Each dish is a preset drawn from a
 * small set of archetypes. Admin-uploaded photos take precedence where provided (see DishImage).
 */
import type { ReactNode } from "react";

type Kind =
  | "curry"
  | "dosa"
  | "idli"
  | "vada"
  | "uttapam"
  | "tikka"
  | "bread"
  | "thali"
  | "biryani"
  | "rice"
  | "glass"
  | "tumbler"
  | "dessert"
  | "plate-bowl";

interface Spec {
  kind: Kind;
  base?: string; // main colour
  accent?: string; // pieces / toppings
  extra?: string;
  variant?: string;
}

const C = {
  steel: "#D9D3C6",
  steelDeep: "#B8B0A1",
  steelLight: "#EEE9DE",
  leaf: "#2F6B3E",
  leafDeep: "#1F4E2C",
  cream: "#FFF6E2",
  char: "#3A2A1E",
  chilli: "#C93425",
  turmeric: "#F2B632",
  coriander: "#3E8A3A",
};

export const DISH_PRESETS: Record<string, Spec> = {
  "butter-chicken": { kind: "curry", base: "#E0682F", accent: "#B4471F", extra: "butter" },
  "paneer-butter-masala": { kind: "curry", base: "#E87A36", accent: "#FFF1D6", extra: "butter" },
  "dal-makhani": { kind: "curry", base: "#5A2E1D", accent: "#3D1E12", extra: "cream" },
  "chicken-chettinad": { kind: "curry", base: "#7A3417", accent: "#9E4A22", extra: "curry-leaf" },
  "chicken-tikka": { kind: "tikka", base: "#D0502A", accent: "#9C3516" },
  "paneer-tikka": { kind: "tikka", base: "#F6E3BD", accent: "#C9692F" },
  "garlic-naan": { kind: "bread", variant: "naan", extra: "garlic" },
  "tandoori-roti": { kind: "bread", variant: "roti" },
  "chole-bhature": { kind: "plate-bowl", base: "#6B3A1E", accent: "#E9C27A", variant: "bhature" },
  "amritsari-kulcha": { kind: "plate-bowl", base: "#6B3A1E", accent: "#E2A951", variant: "kulcha" },
  "pav-bhaji": { kind: "plate-bowl", base: "#C8481F", accent: "#E8B36A", variant: "pav" },
  "masala-dosa": { kind: "dosa", base: "#E3A23F" },
  "mysore-masala-dosa": { kind: "dosa", base: "#D9862F", extra: "red" },
  "idli-sambar": { kind: "idli" },
  "podi-idli": { kind: "idli", variant: "podi" },
  "medu-vada": { kind: "vada" },
  uttapam: { kind: "uttapam" },
  "north-indian-thali": { kind: "thali", variant: "north" },
  "south-indian-meals": { kind: "thali", variant: "south" },
  "chicken-biryani": { kind: "biryani", accent: "#B5532A" },
  "hyderabadi-biryani": { kind: "biryani", accent: "#7B3A1E" },
  "paneer-biryani": { kind: "biryani", accent: "#F3E2BC" },
  "jeera-rice": { kind: "rice", base: "#FFF8E8", accent: "#6B4A2B" },
  "lemon-rice": { kind: "rice", base: "#F5CF4E", accent: "#C88A3A", extra: "curry-leaf" },
  "mango-lassi": { kind: "glass", base: "#F6A93B", extra: "mint" },
  "masala-chaas": { kind: "glass", base: "#F3EEDD", extra: "cumin" },
  "filter-coffee": { kind: "tumbler", base: "#C79A6B" },
  "gulab-jamun": { kind: "dessert", base: "#E9B34A", accent: "#5B2412", variant: "jamun" },
  rasmalai: { kind: "dessert", base: "#F6DC8A", accent: "#FFF4DA", variant: "rasmalai" },
  payasam: { kind: "dessert", base: "#F4E3BE", accent: "#E0C48D", variant: "payasam" },
};

export const ART_KEYS = Object.keys(DISH_PRESETS);

// Server (Node) and browser V8 can differ in the last bit of Math.cos/sin, which caused hydration
// mismatches in SVG attributes. Rounding the trig result makes both sides compute identical numbers.
const cos = (a: number) => Math.round(Math.cos(a) * 1e9) / 1e9;
const sin = (a: number) => Math.round(Math.sin(a) * 1e9) / 1e9;

// Deterministic pseudo-random numbers so server and client render identical SVG.
function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function Plate({ r = 92, children }: { r?: number; children?: ReactNode }) {
  return (
    <g>
      <circle cx="100" cy="104" r={r} fill="#000" opacity="0.12" />
      <circle cx="100" cy="100" r={r} fill={C.steel} />
      <circle cx="100" cy="100" r={r - 10} fill={C.steelLight} />
      <circle cx="100" cy="100" r={r - 10} fill="none" stroke={C.steelDeep} strokeWidth="1.5" />
      {children}
    </g>
  );
}

function Leaf({ children }: { children?: ReactNode }) {
  return (
    <g>
      <path d="M14 112 C 30 40, 150 18, 190 70 C 176 150, 60 190, 14 112 Z" fill={C.leaf} />
      <path d="M22 110 C 70 80, 130 62, 184 72" stroke={C.leafDeep} strokeWidth="2.5" fill="none" />
      {[0.2, 0.4, 0.6, 0.8].map((t) => (
        <path key={t} d={`M${22 + t * 160} ${110 - t * 40} l ${10 - t * 6} ${30 - t * 10}`} stroke={C.leafDeep} strokeWidth="1.5" opacity="0.6" />
      ))}
      {children}
    </g>
  );
}

function Katori({ cx, cy, r, fill, children }: { cx: number; cy: number; r: number; fill: string; children?: ReactNode }) {
  return (
    <g>
      <circle cx={cx} cy={cy + 2} r={r + 2} fill="#000" opacity="0.15" />
      <circle cx={cx} cy={cy} r={r + 2} fill={C.steelDeep} />
      <circle cx={cx} cy={cy} r={r} fill={fill} />
      {children}
    </g>
  );
}

function Specks({ seed, n, cx, cy, spread, color, size = 1.6 }: { seed: string; n: number; cx: number; cy: number; spread: number; color: string; size?: number }) {
  const rand = rng(seed);
  return (
    <g fill={color}>
      {Array.from({ length: n }, (_, i) => {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * spread;
        return <circle key={i} cx={cx + cos(a) * d} cy={cy + sin(a) * d} r={size * (0.6 + rand() * 0.8)} />;
      })}
    </g>
  );
}

function Grains({ seed, n, cx, cy, spread, color }: { seed: string; n: number; cx: number; cy: number; spread: number; color: string }) {
  const rand = rng(seed);
  return (
    <g stroke={color} strokeWidth="2.2" strokeLinecap="round">
      {Array.from({ length: n }, (_, i) => {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * spread;
        const x = cx + cos(a) * d;
        const y = cy + sin(a) * d;
        const t = rand() * Math.PI;
        return <line key={i} x1={x} y1={y} x2={x + cos(t) * 5} y2={y + sin(t) * 5} />;
      })}
    </g>
  );
}

function CurryLeaves({ seed, cx, cy, spread, n = 4 }: { seed: string; cx: number; cy: number; spread: number; n?: number }) {
  const rand = rng(seed);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const x = cx + (rand() - 0.5) * spread * 2;
        const y = cy + (rand() - 0.5) * spread * 2;
        const rot = rand() * 360;
        return <ellipse key={i} cx={x} cy={y} rx="6" ry="2.6" fill={C.coriander} transform={`rotate(${rot} ${x} ${y})`} />;
      })}
    </g>
  );
}

function Curry({ s, seed }: { s: Spec; seed: string }) {
  const rand = rng(seed);
  return (
    <Plate>
      <Katori cx={100} cy={100} r={62} fill={s.base!}>
        {Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * Math.PI * 2 + rand();
          const d = 18 + rand() * 22;
          return (
            <ellipse
              key={i}
              cx={100 + cos(a) * d}
              cy={100 + sin(a) * d}
              rx={9 + rand() * 4}
              ry={7 + rand() * 3}
              fill={s.accent}
              opacity="0.92"
            />
          );
        })}
        <path d="M70 92 C 85 78, 112 112, 132 94" stroke="#FFF4DE" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.85" />
        {s.extra === "butter" && <rect x="92" y="84" width="18" height="14" rx="3" fill="#FFE27A" transform="rotate(-12 101 91)" />}
        {s.extra === "cream" && <path d="M76 108 C 92 96, 104 120, 124 104" stroke="#FFF4DE" strokeWidth="4" fill="none" strokeLinecap="round" />}
        {s.extra === "curry-leaf" ? <CurryLeaves seed={seed + "l"} cx={100} cy={100} spread={30} n={5} /> : <Specks seed={seed + "c"} n={14} cx={100} cy={100} spread={44} color={C.coriander} size={1.8} />}
      </Katori>
    </Plate>
  );
}

function Dosa({ s, seed }: { s: Spec; seed: string }) {
  return (
    <Leaf>
      <g transform="rotate(-18 100 100)">
        <path d="M18 104 C 40 82, 150 78, 182 92 L 182 112 C 150 126, 40 124, 18 104 Z" fill={s.base} />
        <path d="M18 104 C 60 98, 140 96, 182 102" stroke="#B9741F" strokeWidth="2" fill="none" opacity="0.6" />
        <Specks seed={seed} n={26} cx={100} cy={102} spread={60} color="#B9741F" size={1.4} />
        {s.extra === "red" && <path d="M30 104 C 70 100, 140 100, 176 102" stroke={C.chilli} strokeWidth="5" opacity="0.7" fill="none" />}
      </g>
      <Katori cx={150} cy={150} r={20} fill="#F6F1E1">
        <Specks seed={seed + "m"} n={6} cx={150} cy={150} spread={12} color="#2B2B2B" size={1.2} />
      </Katori>
      <Katori cx={56} cy={56} r={20} fill="#D8772D">
        <circle cx="50" cy="52" r="4" fill="#F2B632" />
        <rect x="58" y="56" width="8" height="3" rx="1.5" fill={C.coriander} />
      </Katori>
    </Leaf>
  );
}

function Idli({ s, seed }: { s: Spec; seed: string }) {
  const podi = s.variant === "podi";
  const spots = podi
    ? [[70, 80], [96, 70], [122, 82], [66, 108], [92, 100], [118, 108], [80, 130], [106, 128], [132, 120]]
    : [[76, 82], [118, 80], [96, 118]];
  const r = podi ? 14 : 24;
  return (
    <Plate>
      {spots.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y + 2} r={r} fill="#000" opacity="0.1" />
          <circle cx={x} cy={y} r={r} fill="#FBF6EA" />
          <circle cx={x - r * 0.25} cy={y - r * 0.25} r={r * 0.55} fill="#fff" opacity="0.7" />
          {podi && <Specks seed={seed + i} n={7} cx={x} cy={y} spread={r} color="#B04A1E" size={1.5} />}
        </g>
      ))}
      {!podi && (
        <Katori cx={146} cy={140} r={22} fill="#D8772D">
          <circle cx="140" cy="136" r="4" fill={C.turmeric} />
        </Katori>
      )}
      {podi && <CurryLeaves seed={seed} cx={100} cy={100} spread={40} n={5} />}
    </Plate>
  );
}

function Vada({ seed }: { seed: string }) {
  return (
    <Plate>
      {[[74, 88], [124, 96]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={30} fill="#B9701F" />
          <circle cx={x} cy={y} r={30} fill="none" stroke="#8C4F14" strokeWidth="3" />
          <circle cx={x} cy={y} r={9} fill={C.steelLight} />
          <Specks seed={seed + i} n={14} cx={x} cy={y} spread={26} color="#7A3F0E" size={1.3} />
        </g>
      ))}
      <Katori cx={92} cy={148} r={18} fill="#F6F1E1" />
    </Plate>
  );
}

function Uttapam({ seed }: { seed: string }) {
  return (
    <Plate>
      <circle cx="100" cy="100" r="66" fill="#E2A64A" />
      <circle cx="100" cy="100" r="66" fill="none" stroke="#B9741F" strokeWidth="3" />
      <Specks seed={seed + "o"} n={18} cx={100} cy={100} spread={52} color="#B44C8C" size={3} />
      <Specks seed={seed + "t"} n={14} cx={100} cy={100} spread={52} color={C.chilli} size={3.2} />
      <Specks seed={seed + "c"} n={20} cx={100} cy={100} spread={54} color={C.coriander} size={1.8} />
    </Plate>
  );
}

function Tikka({ s, seed }: { s: Spec; seed: string }) {
  const rand = rng(seed);
  return (
    <Plate>
      <line x1="28" y1="140" x2="172" y2="60" stroke="#8A7B66" strokeWidth="4" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 46 + i * 27;
        const y = 130 - i * 15;
        return (
          <g key={i} transform={`rotate(${-28 + rand() * 10} ${x} ${y})`}>
            <rect x={x - 12} y={y - 11} width="24" height="22" rx="5" fill={s.base} />
            <rect x={x - 12} y={y - 11} width="24" height="22" rx="5" fill="none" stroke={s.accent} strokeWidth="2" />
            <circle cx={x - 4} cy={y - 3} r="3" fill={C.char} opacity="0.55" />
            <circle cx={x + 5} cy={y + 4} r="2.4" fill={C.char} opacity="0.45" />
          </g>
        );
      })}
      <circle cx="58" cy="62" r="16" fill="none" stroke="#C67AA8" strokeWidth="4" />
      <circle cx="74" cy="56" r="12" fill="none" stroke="#C67AA8" strokeWidth="4" />
      <path d="M140 140 a 18 18 0 0 1 30 0 z" fill="#F4D84B" />
    </Plate>
  );
}

function Bread({ s, seed }: { s: Spec; seed: string }) {
  if (s.variant === "roti") {
    return (
      <Plate>
        <circle cx="100" cy="100" r="62" fill="#D9A25A" />
        <Specks seed={seed} n={22} cx={100} cy={100} spread={56} color="#6E3D14" size={2.6} />
      </Plate>
    );
  }
  return (
    <Plate>
      <path d="M44 120 C 30 70, 110 30, 156 60 C 186 82, 150 150, 96 150 C 70 150, 50 140, 44 120 Z" fill="#E8B66A" />
      <Specks seed={seed} n={18} cx={100} cy={98} spread={44} color="#7A3F12" size={3} />
      <Specks seed={seed + "g"} n={22} cx={100} cy={98} spread={44} color="#FFF4DE" size={1.6} />
      <Specks seed={seed + "c"} n={16} cx={100} cy={98} spread={44} color={C.coriander} size={1.6} />
    </Plate>
  );
}

function Thali({ s, seed }: { s: Spec; seed: string }) {
  const north = s.variant !== "south";
  const katoris = north
    ? ["#5A2E1D", "#E87A36", "#7FA34A", "#F6F1E1", "#E9B34A"]
    : ["#D8772D", "#B8461E", "#7FA34A", "#F6F1E1", "#F4E3BE"];
  const pos = [[100, 40], [150, 62], [162, 116], [132, 160], [70, 162]];
  return (
    <g>
      {!north && <Leaf />}
      <Plate r={north ? 94 : 82}>
        {pos.map(([x, y], i) => (
          <Katori key={i} cx={x} cy={y} r={18} fill={katoris[i]}>
            {i === 4 && north && <circle cx={x} cy={y} r="7" fill="#5B2412" />}
          </Katori>
        ))}
        <ellipse cx="78" cy="98" rx="32" ry="26" fill="#FFF8E8" />
        <Grains seed={seed} n={40} cx={78} cy={98} spread={24} color="#EADFC4" />
        {north && <circle cx="56" cy="128" r="22" fill="#D9A25A" />}
        {north && <Specks seed={seed + "r"} n={8} cx={56} cy={128} spread={18} color="#6E3D14" size={2} />}
        {!north && <circle cx="58" cy="126" r="20" fill="#F4E1AE" opacity="0.95" />}
      </Plate>
    </g>
  );
}

function Biryani({ s, seed }: { s: Spec; seed: string }) {
  const rand = rng(seed + "p");
  return (
    <g>
      <circle cx="100" cy="104" r="90" fill="#000" opacity="0.12" />
      <circle cx="100" cy="100" r="90" fill="#9C4A28" />
      <circle cx="100" cy="100" r="78" fill="#7C3A1F" />
      <circle cx="100" cy="100" r="72" fill="#FFF3DA" />
      <Grains seed={seed} n={140} cx={100} cy={100} spread={66} color="#F0DDB4" />
      <Grains seed={seed + "s"} n={40} cx={100} cy={100} spread={62} color="#F2A332" />
      {Array.from({ length: 5 }, (_, i) => {
        const a = rand() * Math.PI * 2;
        const d = 18 + rand() * 30;
        return <ellipse key={i} cx={100 + cos(a) * d} cy={100 + sin(a) * d} rx="11" ry="8" fill={s.accent} transform={`rotate(${rand() * 180} ${100 + cos(a) * d} ${100 + sin(a) * d})`} />;
      })}
      <Specks seed={seed + "o"} n={22} cx={100} cy={100} spread={60} color="#8A4A1C" size={2.4} />
      <CurryLeaves seed={seed + "m"} cx={100} cy={100} spread={40} n={6} />
    </g>
  );
}

function Rice({ s, seed }: { s: Spec; seed: string }) {
  return (
    <Plate>
      <ellipse cx="100" cy="100" rx="60" ry="54" fill={s.base} />
      <Grains seed={seed} n={110} cx={100} cy={100} spread={52} color={s.base === "#FFF8E8" ? "#EADFC4" : "#E2B33A"} />
      <Specks seed={seed + "a"} n={18} cx={100} cy={100} spread={48} color={s.accent!} size={s.extra ? 3.4 : 1.4} />
      {s.extra === "curry-leaf" ? <CurryLeaves seed={seed} cx={100} cy={96} spread={34} n={6} /> : <Specks seed={seed + "c"} n={10} cx={100} cy={100} spread={44} color={C.coriander} size={1.8} />}
    </Plate>
  );
}

function Glass({ s, seed }: { s: Spec; seed: string }) {
  return (
    <g>
      <ellipse cx="100" cy="182" rx="46" ry="8" fill="#000" opacity="0.14" />
      <path d="M58 30 L 142 30 L 132 178 L 68 178 Z" fill="#FFFFFF" opacity="0.55" stroke="#C9C2B4" strokeWidth="3" />
      <path d="M62 56 L 138 56 L 131 172 L 69 172 Z" fill={s.base} />
      <ellipse cx="100" cy="56" rx="38" ry="6" fill="#FFF6E2" opacity="0.75" />
      {s.extra === "mint" && (
        <g>
          <ellipse cx="94" cy="50" rx="10" ry="5" fill={C.coriander} transform="rotate(-25 94 50)" />
          <ellipse cx="108" cy="48" rx="9" ry="4.5" fill="#57A04B" transform="rotate(20 108 48)" />
        </g>
      )}
      {s.extra === "cumin" && <Specks seed={seed} n={12} cx={100} cy={58} spread={26} color="#6B4A2B" size={1.4} />}
      <path d="M76 70 L 72 160" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.4" />
    </g>
  );
}

function Tumbler() {
  return (
    <g>
      <ellipse cx="100" cy="182" rx="66" ry="10" fill="#000" opacity="0.14" />
      <path d="M36 150 C 36 176, 164 176, 164 150 L 160 136 L 40 136 Z" fill={C.steelDeep} />
      <ellipse cx="100" cy="136" rx="60" ry="10" fill={C.steel} />
      <path d="M66 50 L 134 50 L 126 156 C 120 166, 80 166, 74 156 Z" fill={C.steel} stroke={C.steelDeep} strokeWidth="3" />
      <ellipse cx="100" cy="50" rx="34" ry="7" fill="#E9D4B4" />
      <ellipse cx="100" cy="50" rx="24" ry="4" fill="#FFF6E8" />
      <path d="M82 64 L 80 146" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.5" />
      <path d="M90 34 C 84 24, 98 18, 92 8 M108 34 C 102 24, 116 18, 110 8" stroke="#C9C2B4" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Dessert({ s, seed }: { s: Spec; seed: string }) {
  return (
    <Plate r={80}>
      <Katori cx={100} cy={100} r={58} fill={s.base!}>
        {s.variant === "jamun" &&
          [[80, 88], [120, 92], [100, 122]].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="20" fill={s.accent} />
              <circle cx={x - 6} cy={y - 7} r="6" fill="#fff" opacity="0.25" />
            </g>
          ))}
        {s.variant === "rasmalai" && (
          <>
            {[[80, 92], [122, 104]].map(([x, y], i) => (
              <ellipse key={i} cx={x} cy={y} rx="24" ry="19" fill={s.accent} />
            ))}
            <Specks seed={seed} n={18} cx={100} cy={100} spread={44} color="#7DA34A" size={2} />
            <Specks seed={seed + "s"} n={8} cx={100} cy={100} spread={44} color="#D9622B" size={1.2} />
          </>
        )}
        {s.variant === "payasam" && (
          <>
            <Grains seed={seed} n={60} cx={100} cy={100} spread={48} color={s.accent!} />
            <Specks seed={seed + "k"} n={7} cx={100} cy={100} spread={40} color="#E8C27A" size={4} />
            <Specks seed={seed + "r"} n={6} cx={100} cy={100} spread={40} color="#6B2E3A" size={2.6} />
          </>
        )}
      </Katori>
    </Plate>
  );
}

function PlateBowl({ s, seed }: { s: Spec; seed: string }) {
  return (
    <Plate>
      <Katori cx={68} cy={84} r={34} fill={s.base!}>
        <Specks seed={seed} n={18} cx={68} cy={84} spread={28} color={s.variant === "pav" ? "#E66A2C" : "#C9A66B"} size={3} />
        <Specks seed={seed + "o"} n={10} cx={68} cy={84} spread={28} color="#B44C8C" size={2} />
        {s.variant === "pav" && <rect x="60" y="74" width="16" height="12" rx="3" fill="#FFE27A" />}
      </Katori>
      {s.variant === "pav" &&
        [[122, 118], [146, 96]].map(([x, y], i) => (
          <g key={i}>
            <rect x={x - 22} y={y - 18} width="44" height="36" rx="12" fill={s.accent} />
            <rect x={x - 22} y={y - 18} width="44" height="36" rx="12" fill="none" stroke="#B9741F" strokeWidth="2" />
          </g>
        ))}
      {s.variant === "bhature" &&
        [[132, 76], [124, 132]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="30" fill={s.accent} />
            <path d={`M${x - 18} ${y - 8} C ${x - 4} ${y - 22}, ${x + 14} ${y - 14}, ${x + 18} ${y}`} stroke="#fff" strokeWidth="4" fill="none" opacity="0.5" strokeLinecap="round" />
          </g>
        ))}
      {s.variant === "kulcha" &&
        [[132, 80], [122, 134]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="30" fill={s.accent} />
            <Specks seed={seed + i} n={10} cx={x} cy={y} spread={24} color="#7A3F12" size={2.6} />
            <Specks seed={seed + "p" + i} n={5} cx={x} cy={y} spread={22} color="#C2304A" size={1.8} />
          </g>
        ))}
      <circle cx="58" cy="140" r="11" fill="none" stroke="#C67AA8" strokeWidth="3" />
      <path d="M78 150 l 18 -6" stroke="#4E9A3A" strokeWidth="4" strokeLinecap="round" />
    </Plate>
  );
}

function render(spec: Spec, seed: string) {
  switch (spec.kind) {
    case "curry":
      return <Curry s={spec} seed={seed} />;
    case "dosa":
      return <Dosa s={spec} seed={seed} />;
    case "idli":
      return <Idli s={spec} seed={seed} />;
    case "vada":
      return <Vada seed={seed} />;
    case "uttapam":
      return <Uttapam seed={seed} />;
    case "tikka":
      return <Tikka s={spec} seed={seed} />;
    case "bread":
      return <Bread s={spec} seed={seed} />;
    case "thali":
      return <Thali s={spec} seed={seed} />;
    case "biryani":
      return <Biryani s={spec} seed={seed} />;
    case "rice":
      return <Rice s={spec} seed={seed} />;
    case "glass":
      return <Glass s={spec} seed={seed} />;
    case "tumbler":
      return <Tumbler />;
    case "dessert":
      return <Dessert s={spec} seed={seed} />;
    case "plate-bowl":
      return <PlateBowl s={spec} seed={seed} />;
  }
}

export function DishArt({ art, className, title }: { art: string | null | undefined; className?: string; title?: string }) {
  const key = art && DISH_PRESETS[art] ? art : "north-indian-thali";
  return (
    <svg viewBox="0 0 200 200" data-dish-img="" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {render(DISH_PRESETS[key], key)}
    </svg>
  );
}

/** Whether a dish is served hot, so steam belongs on it (drinks and desserts get none). */
export function isHotDish(art: string | null | undefined) {
  const kind = art ? DISH_PRESETS[art]?.kind : undefined;
  return kind !== undefined && kind !== "glass" && kind !== "dessert";
}
