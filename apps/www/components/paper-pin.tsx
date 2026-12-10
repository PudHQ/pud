/** The pin's origin is the puncture. Its photographed head leans up and left. */
export function PaperPin({ index = 0 }: { index?: number }) {
  return (
    <span aria-hidden="true" className="paper-pinhole">
      <span className="paper-pin" data-pin={index % 4} />
    </span>
  );
}
