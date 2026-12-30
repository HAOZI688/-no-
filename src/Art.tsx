import type { Kind } from "./engine";
export function Mark() {
  return (
    <span className="brand">
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
        <path d="M2 16 22 3 37 10 17 23Z" fill="#f56a35" />
        <path d="M2 16v12l15 8V23Z" fill="#ba421e" />
        <path d="M17 23v13l10-6v-6l10-7v-7Z" fill="#24272c" />
        <path d="m8 13 14 7 4-3-14-7Z" fill="#fff8ed" />
      </svg>
      OfferLab
    </span>
  );
}
export function Flight() {
  return (
    <svg className="flight" aria-hidden viewBox="0 0 1080 255" fill="none">
      <defs>
        <pattern id="dots" patternUnits="userSpaceOnUse" width="5" height="5">
          <circle cx="2" cy="2" r=".7" fill="#714528" />
        </pattern>
      </defs>
      <g strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M-10 161C51 223 153 185 131 136C114 101 72 147 116 163C147 176 190 159 226 117M842 109C893 143 979 107 944 78C917 56 872 131 953 144C1007 152 1044 132 1085 90"
          stroke="#b3afa6"
          strokeWidth="1.4"
          strokeDasharray="4 6"
        />
        <g
          transform="translate(124 32) rotate(-12 50 50)"
          stroke="#282b2e"
          strokeWidth="2.4"
        >
          <rect x="14" y="20" width="69" height="81" rx="7" fill="#ff905c" />
          <rect x="22" y="15" width="69" height="79" rx="6" fill="#fffef9" />
          <path d="M34 32h22m-22 9h41m-41 9h30m-30 27h39" strokeWidth="3" />
          <rect
            x="34"
            y="59"
            width="40"
            height="8"
            stroke="none"
            fill="#ffb489"
          />
          <path d="M80 37V9c0-10-14-10-14 0v23c0 7 9 7 9 0V14" />
        </g>
        <g
          stroke="#25282a"
          strokeWidth="2.5"
          transform="translate(846 17) rotate(6 50 55)"
        >
          <path d="M0 45 111 2 76 105 49 68 28 88 25 56Z" fill="#fe7d49" />
          <path d="m0 45 111-43-86 54Z" fill="#fff8ea" />
          <path d="M25 56 111 2 45 64 28 88Z" fill="#fffdf6" />
          <path d="m45 64 4 4-21 20Z" fill="#232526" />
          <path d="m55 65 44-46-25 76Z" fill="url(#dots)" stroke="none" />
        </g>
        <path
          d="M103 55q0 13 12 14-12 1-12 14-1-13-13-14 12-1 13-14M991 35q0 14 12 15-12 1-12 14-1-13-13-14 12-1 13-15"
          stroke="#353739"
          strokeWidth="1.6"
          fill="#ffb54a"
        />
        <path
          d="M768 84v16m-8-8h16M265 61v12m-6-6h12"
          stroke="#f56a35"
          strokeWidth="3"
        />
        <circle cx="75" cy="120" r="4" fill="#ed7340" />
        <circle cx="1011" cy="99" r="4" fill="#ed7340" />
      </g>
    </svg>
  );
}
export function Art({ kind }: { kind: Kind }) {
  const c =
    kind === "rag" || kind === "handoff"
      ? 0
      : kind === "routing" || kind === "budget"
        ? 1
        : 2;
  return (
    <svg
      viewBox="0 0 140 120"
      aria-hidden
      width="132"
      height="114"
      fill="none"
      stroke="#2c3034"
      strokeWidth="2.2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {c === 0 ? (
        <g transform="rotate(8 65 60)">
          <path d="M27 30h58l14 14v57H27Z" fill="#3e83c9" />
          <path d="M32 25h58l14 14v57H32Z" fill="#fff" />
          <path d="M38 19h57l15 15v56H38Z" fill="#f7fcff" />
          <path d="M95 19v15h15M50 37h23M50 47h45M50 57h32M50 67h12" />
          <path d="m102 80 19 15q4 6-3 10l-21-20" fill="#f17841" />
          <circle cx="87" cy="68" r="21" fill="#88c8ff" fillOpacity=".9" />
          <circle cx="87" cy="68" r="15" fill="#e1f2ff" />
          <path d="m80 69 5 5 10-12" strokeWidth="3.4" />
        </g>
      ) : c === 1 ? (
        <g>
          <path d="M22 63h39V30h40m-40 33v30h40" />
          <path d="m90 23 9 7-9 7m0 49 9 7-9 7" />
          <path d="M14 52 32 42 50 52v21L32 84 14 73Z" fill="#a284ee" />
          <path d="m14 52 18 11 18-11-18-10Z" fill="#f5efff" />
          <path d="M32 63v21" />
          <rect x="101" y="17" width="25" height="26" rx="6" fill="#ff9c65" />
          <rect x="101" y="81" width="25" height="25" rx="6" fill="#fff" />
          <path d="m107 94 5 4 8-10" />
          <circle cx="61" cy="63" r="7" fill="#faf5ff" />
        </g>
      ) : (
        <g transform="rotate(-7 70 60)">
          <rect x="24" y="43" width="95" height="58" rx="6" fill="#6fba91" />
          <rect x="24" y="42" width="95" height="51" rx="5" fill="#fbfff9" />
          <path d="m62 56 21 11-21 12Z" fill="#ff8a51" />
          <path d="M24 42 21 28l91-18 3 14Z" fill="#f4fff6" />
          <path
            d="m29 40 8-15 12-3-8 16Zm28-5 8-16 12-2-8 15Zm28-6 8-15 12-3-8 16Z"
            fill="#303434"
          />
        </g>
      )}
      <path d="M15 18v12m-6-6h12m101 35v10m-5-5h10" />
      <circle cx="18" cy="93" r="3" fill="#fff" />
    </svg>
  );
}
