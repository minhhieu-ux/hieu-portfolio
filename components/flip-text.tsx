// Text that rolls up on hover: the label slides up and out while a copy
// slides up into its place. Put it inside an element with the `group`
// class — hovering that element triggers the roll. Styles: `flip-text` in
// app/globals.css (the copy is CSS-generated and hidden from screen readers).
export function FlipText({ children }: { children: string }) {
  return (
    <span className="flip-text">
      <span data-text={children}>{children}</span>
    </span>
  );
}
