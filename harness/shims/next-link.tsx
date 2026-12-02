import { forwardRef, type AnchorHTMLAttributes } from "react";
import { navigate } from "./router";
type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean; replace?: boolean };
const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, onClick, prefetch: _p, replace, ...rest }, ref) {
  return <a ref={ref} href={href} onClick={(e) => { onClick?.(e); if (e.defaultPrevented || e.metaKey || e.ctrlKey || rest.target === "_blank") return; e.preventDefault(); navigate(href, !!replace); }} {...rest} />;
});
export default Link;
