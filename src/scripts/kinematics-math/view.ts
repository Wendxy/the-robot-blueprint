import { diagram, slider } from "../robot-shapes/controls";
import { format, heading, position, rotate, type Matrix, type Point } from "./model";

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
// Place short labels outside arrowheads. Coincident tips share a label.
export function vectorLabels(vectors: { tip: Point; name: string; color: string }[], center: Point, halfSize: Point = [180,135]) {
  const groups: { tip: Point; names: string[]; color: string }[] = [];
  for (const {tip,name,color} of vectors) {
    const group = groups.find(g => Math.hypot(g.tip[0]-tip[0],g.tip[1]-tip[1]) < 8);
    if (group) group.names.push(name);
    else groups.push({ tip, names:[name], color });
  }
  const placed: { x: number; y: number; w: number }[] = [];
  return groups.map(({tip,names,color}) => {
    const name = names.join(" / "), w = name.length*7+3;
    const positions = [[8,-7],[-w-5,-7],[8,16],[-w-5,16],[-w/2,-16],[-w/2,24]];
    const boxes = positions.map(([dx,dy]) => ({
      x:Math.max(center[0]-halfSize[0]+3,Math.min(center[0]+halfSize[0]-w-3,tip[0]+dx)),
      y:Math.max(center[1]-halfSize[1]+14,Math.min(center[1]+halfSize[1]-4,tip[1]+dy)), w,
    }));
    const best = boxes.find(b => !placed.some(p => Math.abs(p.y-b.y)<15 && b.x<p.x+p.w+3 && p.x<b.x+w+3)
      && !groups.some(g => g.tip[0]>=b.x-2 && g.tip[0]<=b.x+w+2 && g.tip[1]>=b.y-12 && g.tip[1]<=b.y+3)) || boxes[0];
    placed.push(best);
    return label([best.x,best.y],name,color);
  }).join("");
}

export function arrow(a: Point, b: Point, color: string, dashed = false) {
  const angle = Math.atan2(b[1]-a[1], b[0]-a[0]) * 180 / Math.PI;
  if (Math.hypot(b[0]-a[0], b[1]-a[1]) < 1) return "";
  return line(a,b,color,2,dashed) + `<path d="M0 0 l-7 -3 v6 Z" transform="translate(${b}) rotate(${angle})" fill="${color}"/>`;
}

// Centre the drawing on its geometry, with room for the jaws, axes and labels.
export function fitPlot(points: Point[], maxScale = 84) {
  let left = 0, right = 0, bottom = 0, top = 0;
  for (const [x,y] of points) {
    left = Math.min(left,x);
    right = Math.max(right,x);
    bottom = Math.min(bottom,y);
    top = Math.max(top,y);
  }
  const scale = Math.min(maxScale,264/(right-left),172/(top-bottom));
  const center = screen([(left+right)/2,(top+bottom)/2],scale);
  return { scale, center };
}

export function plot(title: string, scale: number, shapes: string, center: Point = origin) {
  const [cx,cy] = center;
  const left = cx-174, right = cx+174, top = cy-126, bottom = cy+126;
  const step = scale * Math.max(1, Math.ceil(17/scale));
  const grid: string[] = [];
  for (let i = Math.ceil(left/step); i <= Math.floor(right/step); i++) {
    grid.push(line([i*step,top],[i*step,bottom],"#d8dfd2",0.7));
  }
  for (let i = Math.ceil(top/step); i <= Math.floor(bottom/step); i++) {
    grid.push(line([left,i*step],[right,i*step],"#d8dfd2",0.7));
  }
  return diagram(`${cx-180} ${cy-135} 360 270`,title,grid.join("") +
    arrow([left,0],[right-5,0],muted) + arrow([0,bottom],[0,top+6],muted) +
    label([right-16,16],"x",muted) + label([7,top+12],"y",muted) + shapes);
}

// Label frame origins once. Arrow colours identify directions even when frames coincide.
export function axes(at: Point, angle: number, size = 26) {
  const axis = (direction: number, color: string) => {
    const [dx,dy] = screen(rotate([size,0],direction),1);
    return arrow(at,[at[0]+dx,at[1]+dy],color);
  };
  return axis(angle,green) + axis(angle+90,brass);
}

function frameLabels(points: Point[], angles: number[]) {
  const groups: { at: Point; indices: number[] }[] = [];
  points.forEach((at,i) => {
    const near = groups.find(g => Math.hypot(g.at[0]-at[0],g.at[1]-at[1]) < 12);
    if (near) near.indices.push(i);
    else groups.push({ at,indices:[i] });
  });
  const occupied: Point[] = [];
  return groups.map(({at,indices}) => {
    // Keep badges away from other origins, axis tips and previously placed badges.
    const obstacles = [...points,...occupied];
    points.forEach(([x,y],i) => {
      for (const angle of [angles[i],angles[i]+90]) {
        const [dx,dy] = screen(rotate([26,0],angle),1);
        obstacles.push([x+dx,y+dy]);
      }
    });
    const candidates: Point[] = [[-17,16],[17,17],[-17,-16],[17,-16],[0,24],[0,-24],[24,0],[-24,0]];
    function score([dx,dy]: Point) {
      const bx = at[0]+dx, by = at[1]+dy;
      let clearance = Math.min(...obstacles.map(([x,y]) => Math.hypot(bx-x,by-y)));
      for (let i=1; i<points.length; i++) {
        const [x,y] = points[i-1], vx = points[i][0]-x, vy = points[i][1]-y;
        const t = Math.max(0,Math.min(1,((bx-x)*vx+(by-y)*vy)/(vx*vx+vy*vy || 1)));
        clearance = Math.min(clearance,Math.hypot(bx-x-t*vx,by-y-t*vy)-5);
      }
      return clearance;
    }
    const [dx,dy] = candidates.sort((a,b) => score(b)-score(a))[0];
    const x = at[0]+dx, y = at[1]+dy, name = indices.join("/");
    occupied.push([x,y]);
    const width = 12+name.length*7;
    return `<g class="math-frame-tag">${line(at,[x,y],muted,1)}
      <rect x="${x-width/2}" y="${y-8}" width="${width}" height="16" rx="6"/>
      <text x="${x}" y="${y}" dominant-baseline="central" text-anchor="middle">${name}</text></g>`;
  }).join("");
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
  const pins = points.slice(0,-1).map(([x,y],i) => types[i] === "P" ? "" : `<g class="drawn-arm"><circle cx="${x}" cy="${y}" r="5" fill="#e4b780"/><circle cx="${x}" cy="${y}" r="1.5"/></g>`);
  const last = frames.length-1;
  const grip = `<g class="drawn-arm math-gripper" transform="translate(${points[last]}) rotate(${-heading(frames[last])})">
    <rect x="0" y="-4" width="7" height="8" rx="2" fill="#a8bca6"/>
    <path d="M7 -3 L12 -8 H22 M7 3 L12 8 H22" fill="none" stroke-width="3.5"/>
    <circle r="2.3" fill="#faf8ef"/></g>`;
  const angles = frames.map(heading);
  const localAxes = showFrames ? points.map((p,i) => axes(p,angles[i])).join("") + frameLabels(points,angles) : "";
  return links.join("") + pins.join("") + grip + localAxes;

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
