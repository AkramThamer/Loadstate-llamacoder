import { Toaster as SonnerToaster, type ToasterProps } from "sonner";
function Toaster(props: ToasterProps) {
  return <SonnerToaster dir="rtl" toastOptions={{ classNames: { toast: "font-sans" } }} {...props} />;
}
export { Toaster };
