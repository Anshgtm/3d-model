"use client";

import { useEffect, useRef } from "react";

interface Ripple {
  x: number;
  y: number;
  startedAt: number;
}

/** Interactive line grid covering the viewport. */
export function KineticGrid({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const spacing = 54;
    const ripples: Ripple[] = [];
    let width = 0;
    let height = 0;
    let pointer = { x: -1000, y: -1000 };
    let frame = 0;
    let pixelRatio = 1;

    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const movePointer = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
    };

    const addRipple = (event: PointerEvent) => {
      ripples.push({ x: event.clientX, y: event.clientY, startedAt: performance.now() });
      if (ripples.length > 4) ripples.shift();
    };

    const draw = (now: number) => {
      context.clearRect(0, 0, width, height);
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);
      const points: Array<Array<{ x: number; y: number; active: number }>> = [];

      for (let row = 0; row <= rows; row++) {
        points[row] = [];
        for (let col = 0; col <= cols; col++) {
          const x = col * spacing;
          const y = row * spacing;
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const distance = Math.hypot(dx, dy);
          const edge = Math.min(col, cols - col, row, rows - row, 1);
          const proximity = Math.max(0, 1 - distance / 250) * edge;
          let offsetX = 0;
          let offsetY = 0;

          if (distance > 1 && proximity > 0) {
            const amount = proximity * proximity * 15;
            offsetX = (dx / distance) * amount;
            offsetY = (dy / distance) * amount;
          }

          for (const ripple of ripples) {
            const age = (now - ripple.startedAt) / 1000;
            const rippleDistance = Math.hypot(x - ripple.x, y - ripple.y);
            const waveDistance = Math.abs(rippleDistance - age * 360);
            if (age < 1.2 && waveDistance < 45) {
              const strength = (1 - waveDistance / 45) * (1 - age / 1.2) * edge * 10;
              const angle = Math.atan2(y - ripple.y, x - ripple.x);
              offsetX += Math.cos(angle) * strength;
              offsetY += Math.sin(angle) * strength;
            }
          }

          points[row]![col] = { x: x - offsetX, y: y - offsetY, active: proximity };
        }
      }

      context.lineWidth = 0.8;
      for (let row = 0; row <= rows; row++) {
        for (let col = 0; col <= cols; col++) {
          const point = points[row]![col]!;
          const right = points[row]![col + 1];
          const below = points[row + 1]?.[col];
          const opacity = 0.09 + point.active * 0.56;
          context.strokeStyle = `rgba(165, 180, 252, ${opacity})`;
          if (right) {
            context.beginPath();
            context.moveTo(point.x, point.y);
            context.lineTo(right.x, right.y);
            context.stroke();
          }
          if (below) {
            context.beginPath();
            context.moveTo(point.x, point.y);
            context.lineTo(below.x, below.y);
            context.stroke();
          }
          context.fillStyle = `rgba(199, 210, 254, ${0.2 + point.active * 0.7})`;
          context.beginPath();
          context.arc(point.x, point.y, 1 + point.active * 1.2, 0, Math.PI * 2);
          context.fill();
        }
      }

      for (const ripple of ripples) {
        const age = (now - ripple.startedAt) / 1000;
        if (age < 1.2) {
          context.beginPath();
          context.arc(ripple.x, ripple.y, age * 360, 0, Math.PI * 2);
          context.strokeStyle = `rgba(165, 180, 252, ${(1 - age / 1.2) * 0.34})`;
          context.stroke();
        }
      }

      for (let index = ripples.length - 1; index >= 0; index--) {
        if (now - ripples[index]!.startedAt > 1200) ripples.splice(index, 1);
      }
      frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", movePointer);
    window.addEventListener("pointerdown", addRipple);
    frame = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", movePointer);
      window.removeEventListener("pointerdown", addRipple);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none fixed inset-0 z-0 h-screen w-screen ${className}`} />;
}
