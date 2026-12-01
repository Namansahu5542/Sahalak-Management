export default function FlowerBackground({
  src = "/flower/flower.webp",
  seconds = 90, // time for one full rotation
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 grid place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_center,#161228_0%,#0b0817_75%)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        draggable={false}
        style={{ animationDuration: `${seconds}s` }}
        className="aspect-square w-[min(125vmin,1400px)] max-w-none animate-[spin_90s_linear_infinite] select-none will-change-transform motion-reduce:animate-none"
      />
    </div>
  );
}