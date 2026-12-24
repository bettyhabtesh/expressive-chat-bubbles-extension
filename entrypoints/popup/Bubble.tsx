import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { BubbleSide, BubbleStyle } from "@/src/bubbles/types";
import { renderBubble } from "@/src/engine/renderBubble";

/** A real character bubble, drawn by the same renderer the website uses. */
export function Bubble({
  style,
  side,
  message,
}: {
  style: BubbleStyle;
  side: BubbleSide;
  message: string;
}) {
  const host = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const bubble = renderBubble({ style, side, message });
    host.current?.appendChild(bubble.root);
    return () => bubble.destroy();
  }, [style, side, message]);

  return <span ref={host} className="bubble-host" />;
}

/**
 * Shrinks its content to fit the available box. With `fill`, the content is
 * laid out wider as it shrinks, so left/right alignment still reaches the edges.
 */
export function Fit({ children, fill = false }: { children: ReactNode; fill?: boolean }) {
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;

    const fit = () => {
      // Always measure at full size, so the result can't feed back into itself.
      const previous = content.style.getPropertyValue("--fit");
      content.style.setProperty("--fit", "1");
      const { offsetWidth: w, offsetHeight: h } = content;
      if (!w || !h) {
        content.style.setProperty("--fit", previous || "1");
        return;
      }
      const byHeight = box.clientHeight / h;
      const scale = Math.min(1, fill ? byHeight : Math.min(byHeight, box.clientWidth / w));
      content.style.setProperty("--fit", scale.toFixed(4));
    };

    // Fitting can resize the content, so never do it inside the observer.
    let frame = 0;
    const queueFit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };

    fit();
    // Runs after the bubbles have measured themselves, before the first paint.
    queueFit();
    const observer = new ResizeObserver(queueFit);
    observer.observe(box);
    observer.observe(content);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [fill]);

  return (
    <span ref={outer} className={`fit${fill ? " fit-fill" : ""}`}>
      <span ref={inner} className="fit-content">
        {children}
      </span>
    </span>
  );
}
