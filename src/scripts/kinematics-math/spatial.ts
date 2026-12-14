import { diagram } from "../robot-shapes/controls";
import { project, type Vector } from "../robot-shapes/projection";
import { identity, multiply, radians, type Matrix } from "./model";
import { activity, arrow, green, matrix, muted, range, select, vectorLabels } from "./view";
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
  // World x runs down-left and y down-right as viewed from above (+z).
  const xy = ([x,y,z]: Vector) => project([y,x,z]) as Point;
  const center = xy([0,0,0]);
  const vertices: Vector[] = [];
  for (const z of [-39,39]) for (const y of [-39,39]) for (const x of [-39,39]) vertices.push(turn([x,y,z]));
  const faces = [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]];
  const colors = ["#dce6d5","#e4bc90","#c5d6bd","#d4e1ce","#f1d8b8","#a4bea0"];
  const polygons = faces.map((indices,i) => {
    const points = indices.map(k => vertices[k]);
    const depth = points.reduce((sum,[x,y,z]) => sum + x+y+(.72/.87)*z,0);
    return { depth, svg: `<polygon points="${points.map(p => xy(p).join(",")).join(" ")}" fill="${colors[i]}" stroke="#46654b" stroke-width="1.6"/>` };
  }).sort((a,b) => a.depth-b.depth);
  const behind: string[] = [], inFront: string[] = [];
  const labels: Parameters<typeof vectorLabels>[0] = [];
  for (const [i,axis] of axes.entries()) {
    const unit: Vector = [0,0,0];
    unit[i] = 1;
    for (const local of [false,true]) {
      const direction = local ? turn(unit) : unit;
      const along = (distance: number) => xy(direction.map(v => v*distance) as Vector);
      const tip = along(local ? 75 : 99), color = local ? green : muted;
      // Only the exposed part of each local axis extends beyond its cube face.
      const segment = arrow(local ? along(39) : center,tip,color,!local);
      const near = direction[0]+direction[1]+(.72/.87)*direction[2] > 0;
      (local && near ? inFront : behind).push(segment);
      labels.push({ tip, name:axis.toLowerCase()+(local ? "′" : ""), color });
    }
  }
  return diagram("82 57 237 195","Cube with dashed fixed axes and solid local axes",
    behind.join("") + polygons.map(p => p.svg).join("") + inFront.join("") +
    vectorLabels(labels,[200.5,154.5],[118.5,97.5]));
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
