import { MEGURUTO_MARK_PATH } from "./markPath";

interface MegurutoMarkProps {
  className?: string;
}

export function MegurutoMark({ className }: MegurutoMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      focusable="false"
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="64" height="64" rx="14" fill="#243C58" />
      <path
        fill="#FFFFFF"
        transform="translate(5 52) scale(0.054 -0.054)"
        d={MEGURUTO_MARK_PATH}
      />
    </svg>
  );
}
