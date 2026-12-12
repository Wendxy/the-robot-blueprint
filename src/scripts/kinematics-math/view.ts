import { diagram, slider } from "../robot-shapes/controls";
import { format, heading, position, type Matrix, type Point } from "./model";

export function activity(root: HTMLElement) {
  root.innerHTML = '<div data-scene></div><div class="shape-sliders"></div><div class="math-options"></div><div class="fk-readout"></div>';
  return {
    scene: root.querySelector<HTMLElement>("[data-scene]")!,
    controls: root.querySelector<HTMLElement>(".shape-sliders")!,
    options: root.querySelector<HTMLElement>(".math-options")!,
    result: root.querySelector<HTMLElement>(".fk-readout")!,
  };
}

export function range(root: HTMLElement, name: string, min: number, max: number, value: number, unit: string, step: number, change: (n: number) => void) {
  slider(root, name, min, max, value, unit, change, step);
}

export function select(root: HTMLElement, title: string, names: string[], index: number, change: (n: number) => void) {
  const label = document.createElement("label");
  label.className = "arm-picker";
  label.textContent = title;
  const input = document.createElement("select");
  names.forEach(name => input.add(new Option(name)));
  input.selectedIndex = index;
  input.onchange = () => change(input.selectedIndex);
  label.append(input);
  root.append(label);
  return input;
}

export function toggle(root: HTMLElement, title: string, initial: boolean, change: (value: boolean) => void) {
  const label = document.createElement("label");
  label.className = "shape-toggle";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = initial;
  input.onchange = () => change(input.checked);
  label.append(input, title);
  root.append(label);
}

export const green = "#42694c", brass = "#996337", muted = "#829081";
export const origin: Point = [0, 0];
export const screen = ([x, y]: Point, scale: number): Point => [x * scale, -y * scale];
export function line(a: Point, b: Point, color: string, width = 2, dashed = false) {
  return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${width}" ${dashed ? 'stroke-dasharray="4 3"' : ""}/>`;
}
export function label([x, y]: Point, text: string, color = green) {
  return `<text x="${x}" y="${y}" class="math-label" fill="${color}">${text}</text>`;
}
export function arrow(a: Point, b: Point, color: string, dashed = false) {
  const angle = Math.atan2(b[1]-a[1], b[0]-a[0]) * 180 / Math.PI;
  if (Math.hypot(b[0]-a[0], b[1]-a[1]) < 1) return "";
  return line(a,b,color,2,dashed) + `<path d="M0 0 l-7 -3 v6 Z" transform="translate(${b}) rotate(${angle})" fill="${color}"/>`;
}

export function plot(title: string, scale: number, shapes: string) {
  const grid: string[] = [];
  // Coarsen the grid for long chains so the paper stays legible.
  const step = scale * Math.max(1, Math.ceil(14 / scale));
  for (let i = -Math.floor(174/step); i <= Math.floor(174/step); i++) {
    grid.push(line([i*step,-126],[i*step,126],"#d8dfd2",0.7));
  }
  for (let i = -Math.floor(126/step); i <= Math.floor(126/step); i++) {
    grid.push(line([-174,i*step],[174,i*step],"#d8dfd2",0.7));
  }
  return diagram("-180 -135 360 270", title, grid.join("") +
    arrow([-172,0],[166,0],muted) + arrow([0,125],[0,-118],muted) +
    label([157,17],"x",muted) + label([7,-115],"y",muted) + shapes);
}

export function axes(at: Point, angle: number, index: string, size = 26) {
  return `<g transform="translate(${at}) rotate(${-angle})">${arrow(origin,[size,0],green)}${arrow(origin,[0,-size],brass)}
    <g transform="translate(${size+2} -3) rotate(${angle})">${label(origin,"x"+index)}</g>
    <g transform="translate(2 ${-size-3}) rotate(${angle})">${label(origin,"y"+index,brass)}</g></g>`;
}

export function arm(frames: Matrix[], scale: number, showFrames = false, types = "") {
  const points = frames.map(frame => screen(position(frame),scale));
  const links = frames.slice(1).map((frame,i) => {
    const a = points[i], b = points[i+1], length = Math.hypot(b[0]-a[0], b[1]-a[1]);
    const prismatic = types[i] === "P";
    return `<g class="drawn-arm" transform="translate(${a}) rotate(${-heading(frame)})">
      <rect x="0" y="-5" width="${length}" height="10" rx="4" fill="${i % 2 ? "#e2bc8e" : "#a8c0a6"}"/>
      ${prismatic ? `<rect x="0" y="-8" width="${length*.45}" height="16" rx="2" fill="#c4cfbb"/>` : ""}</g>`;
  });
  const pins = points.slice(0,-1).map(([x,y]) => `<g class="drawn-arm"><circle cx="${x}" cy="${y}" r="5" fill="#e4b780"/><circle cx="${x}" cy="${y}" r="1.5"/></g>`);
  const last = frames.length-1;
  const grip = `<g transform="translate(${points[last]}) rotate(${-heading(frames[last])})" class="drawn-arm" fill="none"><path d="M-2 0 L3 -6 H9 M-2 0 L3 6 H9"/></g>`;
  return links.join("") + pins.join("") + grip +
    (showFrames ? frames.map((frame,i) => axes(points[i],heading(frame),String(i))).join("") : "");
}

type CellStyle = (r: number, c: number) => string;
export function matrix(title: string, values: Matrix, style: CellStyle = (r,c) => r === 2 ? "homogeneous" : c === 2 ? "translation" : "rotation", selectable = false) {
  const rows = values.map((row,r) => '<tr>' + row.map((value,c) => {
    const cls = style(r,c);
    const body = selectable ? `<button type="button" data-cell="${r},${c}" aria-label="Row ${r+1}, column ${c+1}, ${format(value)}" aria-pressed="${cls.includes("chosen")}">${format(value)}</button>` : format(value);
    return `<td class="${cls}">${body}</td>`;
  }).join("") + '</tr>').join("");
  return `<table class="math-matrix"><caption>${title}</caption><tbody>${rows}</tbody></table>`;
}
