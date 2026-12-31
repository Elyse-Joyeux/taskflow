import { avatarTone, initials } from "@/lib/ui";

export default function Avatar({
  name,
  seed,
  size = "md",
  className = "",
}: {
  name: string | null | undefined;
  seed?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span className={`avatar avatar-${size} tone-${avatarTone(seed ?? name)} ${className}`.trim()} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
