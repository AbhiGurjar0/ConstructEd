"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Transfer } from "@/lib/player/transfers";
import styles from "./execution.module.css";

type Point = { x: number; y: number };
const xy = ({ x, y }: Point) => `${x} ${y}`;

// Round each corner of a path through the gutters. Reverse the point
// order for reads, so both the dashes and the value travel toward the bar.
function rounded(points: Point[]) {
  let d = `M${xy(points[0])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i];
    const near = (p: Point) => {
      const dx = p.x - corner.x;
      const dy = p.y - corner.y;
      const t = Math.min(.5, 12 / Math.hypot(dx, dy));
      return { x: corner.x + dx * t, y: corner.y + dy * t };
    };
    d += ` L${xy(near(points[i - 1]))} Q${xy(corner)} ${xy(near(points[i + 1]))}`;
  }
  return d + ` L${xy(points.at(-1)!)}`;
}

function route(port: Point, card: Point, link: Transfer, lane: number, edge?: number) {
  const points = [port];
  if (link.scene === "frame" && edge !== undefined) {
    // Approach from the side, clear of the waiting frames under this one.
    points.push({ x: port.x, y: port.y - 24 }, { x: edge, y: port.y - 24 }, { x: edge, y: card.y });
  } else if (edge !== undefined) {
    points.push({ x: port.x, y: lane }, { x: edge, y: lane },
      { x: edge, y: card.y - 7 }, { x: card.x, y: card.y - 7 });
  } else if (!link.scene && Math.abs(card.x - port.x) > 48) {
    points.push({ x: port.x, y: lane }, { x: card.x, y: lane });
  } else {
    const [a, b] = link.write ? [port, card] : [card, port];
    const dy = (b.y - a.y) * .72;
    return `M${xy(a)} C${a.x} ${a.y + dy} ${b.x} ${b.y - dy} ${xy(b)}`;
  }
  points.push(card);
  return rounded(link.write ? points : points.reverse());
}

export default function ValuePaths({ links }: { links: Transfer[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const overlay = ref.current;
    const stage = overlay?.parentElement;
    if (!overlay || !stage || !links.length) return;
    const flow = stage.querySelector<HTMLElement>("[data-flow]")!;
    const slots = stage.querySelector<HTMLElement>("[data-slots]")!;
    const viewport = stage.firstElementChild!;
    const memory = links.filter(link => link.slot);
    const ports = links.map(link => flow.querySelector(`[data-port="${link.port}"]`)!);
    const cards = Array.from(slots.querySelectorAll<HTMLElement>("[data-slot]"));
    const paths = Array.from(overlay.querySelectorAll<SVGPathElement>("path"));
    const packets = Array.from(overlay.querySelectorAll<HTMLElement>("span"));

    const measure = () => {
      const bounds = overlay.getBoundingClientRect();
      const bar = flow.getBoundingClientRect();
      const top = slots.getBoundingClientRect().top;
      const targets = ports.map(el => el.getBoundingClientRect());
      const cells = Array.from(viewport.querySelectorAll<HTMLElement>("[data-scene]"));
      const stackRight = Math.max(0, ...cells.filter(el => el.dataset.scene === "saved-frame")
        .map(el => el.getBoundingClientRect().right));
      const endpoints = links.map(link => {
        const element = link.scene ? cells.find(el => el.dataset.scene === link.scene)
          : cards.find(el => el.dataset.slot === link.slot);
        return element?.getBoundingClientRect();
      });
      const centers = endpoints.map(box => box ? box.left + box.width / 2 : 0);
      links.forEach((link, i) => {
        const box = endpoints[i];
        const scene = !!link.scene;
        const group = paths[i].parentElement!;
        const packet = packets[i];
        const hidden = !box || box.width === 0 || (scene &&
          (box.bottom > bar.top - 24 || box.top < bounds.top || box.left < bounds.left || box.right > bounds.right));
        group.style.display = packet.style.display = hidden ? "none" : "";
        if (!box || hidden) return;

        const target = targets[i];
        const peers = links.map((_, j) => j).filter(j => links[j].port === link.port && !!links[j].scene === scene)
          .sort((a, b) => centers[a] - centers[b]);
        const spread = Math.min(44, target.width / peers.length);
        const port = {
          x: target.left + target.width / 2 - bounds.left + (peers.indexOf(i) - (peers.length - 1) / 2) * spread,
          y: (scene ? bar.top : bar.bottom) - bounds.top,
        };
        const wrapped = !scene && box.top > top + 2;
        const left = centers[i] < bounds.left + bounds.width / 2;
        const frame = link.scene === "frame";
        const edge = frame ? Math.min(bounds.width - 18, Math.max(stackRight, box.right) - bounds.left + 30)
          : wrapped ? left ? 15 : bounds.width - 15 : undefined;
        const both = links.some(other => other.slot && other.slot === link.slot && other.write !== link.write);
        const card = {
          x: centers[i] - bounds.left + (both ? (link.write ? 14 : -14) : 0),
          y: (scene ? box.bottom + 4 : box.top) - bounds.top,
        };
        if (frame) {
          card.x = box.right - bounds.left + 2;
          card.y = box.top - bounds.top + box.height / 2;
        }
        const lane = port.y + (top - bar.bottom) * (memory.indexOf(link) + 1) / (memory.length + 1);
        const d = route(port, card, link, lane, edge);
        if (paths[i].getAttribute("d") === d) return;
        packet.dataset.edge = wrapped ? left ? "left" : "right" : "";
        paths[i].setAttribute("d", d);
        packet.style.offsetPath = `path("${d}")`;
        const start = link.write ? port : card;
        const end = link.write ? card : port;
        group.querySelector("circle")!.setAttribute("transform", `translate(${xy(start)})`);
        const angle = frame && link.write ? 90 : scene === link.write ? 180 : 0;
        group.querySelector("polygon")!.setAttribute("transform", `translate(${xy(end)}) rotate(${angle})`);
      });
    };
    measure();
    const resize = new ResizeObserver(measure);
    [overlay, slots, flow, ...cards].forEach(node => resize.observe(node));
    // Drei projects labels into HTML. Follow camera changes and late WebGL
    // mounts without polling the scene or running a React render every frame.
    const movement = new MutationObserver(measure);
    if (links.some(link => link.scene)) {
      movement.observe(viewport, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "data-scene"] });
    }
    return () => { resize.disconnect(); movement.disconnect(); };
  }, [links]);

  return (
    <div ref={ref} className={styles.paths} aria-hidden="true">
      <svg width="100%" height="100%">
        {links.map(({ write }, i) => (
          <g key={i} data-write={write}>
            <path />
            <circle r="3" />
            <polygon points="-4,-7 0,0 4,-7" />
          </g>
        ))}
      </svg>
      {links.map(({ write, label, scene }, i) => {
        const earlier = links.slice(0, i).filter(link => link.write === write && !!link.scene === !!scene);
        const delay = earlier.length * .28;
        return <span key={i} data-write={write} style={{ "--stagger": delay } as CSSProperties}>{label}</span>;
      })}
    </div>
  );
}
