import Image from "next/image";

export default function BrandMark({ className = "h-9 w-11" }) {
  return (
    <Image
      src="/brand/sahalak-logo-v2.svg"
      alt=""
      aria-hidden="true"
      width={56}
      height={45}
      unoptimized
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
