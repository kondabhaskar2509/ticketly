import { useEffect, useRef, useState } from "react";

export const Reveal = ({
  children,
  className = "",
  delay = 0,
  direction = "up",
}) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const initialTransform =
    direction === "up"
      ? "translate-y-7"
      : direction === "left"
      ? "translate-x-7"
      : direction === "right"
      ? "-translate-x-7"
      : "scale-95";

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible ? "opacity-100 translate-y-0 translate-x-0 scale-100" : `opacity-0 ${initialTransform}`
      } ${className}`}
    >
      {children}
    </div>
  );
};

