import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode };

// Icon-only button with a visible tooltip linked via aria-describedby; Escape hides it, focus stays.
export function IconButton({ label, children, className = "", ...rest }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="icon-btn-wrap">
      <button
        {...rest}
        type="button"
        aria-label={label}
        aria-describedby={id}
        className={`btn btn-surface icon-btn ${className}`.trim()}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        {children}
      </button>
      <span role="tooltip" id={id} className="tooltip" hidden={!open}>
        {label}
      </span>
    </span>
  );
}
