import * as React from "react";
const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className = "", type = "text", ...props }, ref) =>
    <input ref={ref} type={type} className={`flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/15 disabled:cursor-not-allowed disabled:opacity-50 ${className}`} {...props} />
);
Input.displayName = "Input";
export { Input };
