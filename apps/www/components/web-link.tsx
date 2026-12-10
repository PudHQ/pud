import { contactAppearance, copyAddressAttributes, emailDestination, linkAttributes, wwwOrigin } from "@pud/navigation";
import type { ComponentPropsWithRef, ComponentPropsWithoutRef } from "react";

type CopyAppearance = ComponentPropsWithoutRef<"button">;
type Link = ComponentPropsWithRef<"a"> & { copyButtonProps?: CopyAppearance };

function ContactButton({ address, label, children, ...appearance }: CopyAppearance & { address: string; label?: string }) {
  return <>
    <button {...appearance} {...copyAddressAttributes(address, label)}>{children}</button>
    <noscript><span>{address}</span></noscript>
  </>;
}

/** One renderer for an absolute or data-dependent href. Keep the current tab
 * for routes and fragments. Convert email destinations before emitting HTML. */
export function WebLink({ copyButtonProps, ...props }: Link) {
  const contact = emailDestination(props.href);
  if (contact) {
    const appearance = contactAppearance(props);
    if (!contact.address) return <span {...appearance}>{props.children}</span>;
    const label = typeof props.children === "string" ? props.children : undefined;
    return <ContactButton {...appearance} {...copyButtonProps} address={contact.address} label={label}>{props.children ?? contact.address}</ContactButton>;
  }
  return <a {...props} {...linkAttributes(props.href, wwwOrigin)} />;
}

export function CopyEmail({ address, children, className }: { address: string; children?: string; className?: string }) {
  return <ContactButton address={address} label={children} className={className}><span>{children ?? address}</span></ContactButton>;
}
