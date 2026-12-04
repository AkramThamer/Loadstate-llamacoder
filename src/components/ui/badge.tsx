import * as React from "react";
type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "secondary" | "destructive" | "outline" };
const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "border-transparent bg-teal-100 text-teal-800",
  secondary: "border-transparent bg-slate-100 text-slate-700",
  destructive: "border-transparent bg-rose-100 text-rose-700",
  outline: "border-slate-200 text-slate-700",
};
function Badge({ className = "", variant = "default", ...props }: BadgeProps) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${variants[variant]} ${className}`} {...props} />;
}
export { Badge };
