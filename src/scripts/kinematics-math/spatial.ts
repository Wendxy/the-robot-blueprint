import { diagram } from "../robot-shapes/controls";
import { project, type Vector } from "../robot-shapes/projection";
import { identity, multiply, radians, type Matrix } from "./model";
import { activity, arrow, green, label, matrix, muted, range, select } from "./view";
import type { Point } from "./model";

type Axis = "X" | "Y" | "Z";
const orders = ["XYZ","XZY","YXZ","YZX","ZXY","ZYX"];
const axes: Axis[] = ["X","Y","Z"];
function rotation(axis: Axis, angle: number) {
  const c = Math.cos(angle*radians), s = Math.sin(angle*radians);
  if (axis === "X") return [[1,0,0],[0,c,-s],[0,s,c]];
  if (axis === "Y") return [[c,0,s],[0,1,0],[-s,0,c]];
  return [[c,-s,0],[s,c,0],[0,0,1]];
}

function cube(transform: Matrix) {
  const turn = (v: Vector): Vector => transform.map(row => row.reduce((n,x,i) => n+x*v[i],0)) as Vector;
  const xy = (p: Vector) => project(p) as Point;
  const center = xy([0,0,0]);
  const vertices: Vector[] = [];
  for (const z of [-29,29]) for (const y of [-29,29]) for (const x of [-29,29]) vertices.push(turn([x,y,z]));
  const faces = [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]];
  const colors = ["#dce6d5","#e4bc90","#c5d6bd","#d4e1ce","#f1d8b8","#a4bea0"];
  const polygons = faces.map((indices,i) => {
    const points = indices.map(k => vertices[k]);
    const depth = points.reduce((sum,[x,y,z]) => sum + x+y+(.72/.87)*z,0);
    return { depth, svg: `<polygon points="${points.map(p => xy(p).join(",")).join(" ")}" fill="${colors[i]}" stroke="#46654b" stroke-width="1.6"/>` };
  }).sort((a,b) => a.depth-b.depth);
  function triad(local: boolean) {
    return axes.map((axis,i) => {
      const v: Vector = [0,0,0];
      v[i] = local ? 68 : 95;
      const tip = xy(local ? turn(v) : v), color = local ? green : muted;
      return arrow(center,tip,color,!local) + label([tip[0]+3,tip[1]-3],axis.toLowerCase()+(local ? "′" : ""),color);
    }).join("");
  }
  return diagram("82 57 237 195","Cube with dashed fixed axes and solid local axes",
    triad(false) + polygons.map(p => p.svg).join("") + triad(true));
}

export function spatial(root: HTMLElement) {
  const ui = activity(root);
  const angles = [90,90,0], sequences = ["XYZ","YXZ"];
  function draw() {
    ui.scene.innerHTML = '<div class="joint-pair">' + sequences.map(order => {
      let result = identity();
      for (const axis of order as Iterable<Axis>) {
        result = multiply(rotation(axis,angles[axes.indexOf(axis)]),result);
      }
      return `<div class="joint-card"><h4>${order.split("").join(" → ")}</h4>${cube(result)}
        ${matrix(order.split("").reverse().map(axis => "R"+axis.toLowerCase()).join(" · "),result,() => "rotation")}</div>`;
    }).join("") + '</div>';
  }
  axes.forEach((axis,i) => range(ui.controls,"Rotation about "+axis.toLowerCase(),-180,180,angles[i],"°",1,n => { angles[i] = n; draw(); }));
  sequences.forEach((order,i) => select(ui.options,`Sequence ${i+1} · first to last`,orders.map(s => s.split("").join(" → ")),orders.indexOf(order),n => { sequences[i] = orders[n]; draw(); }));
  draw();
}
