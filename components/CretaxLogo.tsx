interface CretaxLogoProps {
  size?: "sm" | "md";
  dark?: boolean;
}

export default function CretaxLogo({ size = "md", dark = false }: CretaxLogoProps) {
  const fontSize = size === "sm" ? "text-xl" : "text-2xl";
  const color = dark ? "text-white" : "text-gray-950";
  return (
    <span
      className={`${fontSize} ${color} tracking-tight select-none`}
      style={{ fontFamily: "'Clash Display', sans-serif", fontWeight: 500 }}
    >
      Cretax
    </span>
  );
}

export function CretaxIcon({ size = 28 }: { size?: number }) {
  return (
    <span
      className="text-gray-950 tracking-tight select-none"
      style={{
        fontFamily: "'Clash Display', sans-serif",
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1,
      }}
    >
      Cretax
    </span>
  );
}
