/** Small coloured bits flying out from a point on the screen. */
export function burst(x: number, y: number, colours: readonly string[], count = 8) {
  if (typeof document.body.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("span");
    bit.setAttribute("aria-hidden", "true");
    bit.style.cssText = `position:fixed;left:${x - 4}px;top:${y - 4}px;width:8px;height:8px;border-radius:50%;pointer-events:none;z-index:2000;background:${colours[i % colours.length]}`;
    document.body.append(bit);
    const turn = Math.random() * Math.PI * 2;
    const far = 24 + Math.random() * 44;
    bit.animate(
      [{ transform: "none", opacity: 1 }, { transform: `translate(${Math.cos(turn) * far}px, ${Math.sin(turn) * far + 34}px) scale(.4)`, opacity: 0 }],
      { duration: 800, easing: "cubic-bezier(.1,.7,.4,1)" },
    ).onfinish = () => bit.remove();
  }
}
