import * as React from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
};
const styles: Record<NonNullable<ButtonProps["variant"]>, string> = {
  default: "bg-teal-700 text-white hover:bg-teal-800 shadow-sm",
  destructive: "bg-rose-600 text-white hover:bg-rose-700",
  outline: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  secondary: "bg-slate-100 text-slate-800 hover:bg-slate-200",
  ghost: "text-slate-700 hover:bg-slate-100",
  link: "text-teal-700 underline-offset-4 hover:underline",
};
const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
  default: "h-10 px-4 py-2",
  sm: "h-9 rounded-xl px-3 text-sm",
  lg: "h-12 rounded-xl px-7",
  icon: "h-10 w-10",
};
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "default", size = "default", type = "button", ...props }, ref) =>
    <button ref={ref} type={type} className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:pointer-events-none disabled:opacity-50 ${styles[variant]} ${sizes[size]} ${className}`} {...props} />
);
Button.displayName = "Button";
export { Button };
