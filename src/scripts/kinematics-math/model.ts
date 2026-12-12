export type Matrix = number[][];
export type Point = [number, number];
export type Joint = { type: "R" | "P"; length: number; value: number };

export const radians = Math.PI / 180;
export const format = (value: number) => String(Number(value.toFixed(3)));
export const pair = (point: Point) => `(${point.map(format).join(", ")})`;
export const identity = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

export function rotate([x, y]: Point, degrees: number): Point {
  const c = Math.cos(degrees * radians), s = Math.sin(degrees * radians);
  return [c*x - s*y, s*x + c*y];
}

export function multiply(a: Matrix, b: Matrix): Matrix {
  return a.map(row => b[0].map((_, col) =>
    row.reduce((sum, value, k) => sum + value*b[k][col], 0)));
}

export function linkTransform(joint: Joint): Matrix {
  const [c, s] = rotate([1, 0], joint.type === "R" ? joint.value : 0);
  const reach = joint.length + (joint.type === "P" ? joint.value : 0);
  return [[c, -s, reach*c], [s, c, reach*s], [0, 0, 1]];
}

export function chain(joints: Joint[]) {
  const local = joints.map(linkTransform);
  const frames = [identity()];
  for (const step of local) frames.push(multiply(frames[frames.length - 1], step));
  return { local, frames };
}

export const position = (frame: Matrix): Point => [frame[0][2], frame[1][2]];
export const heading = (frame: Matrix) => Math.atan2(frame[1][0], frame[0][0]) / radians;
export const example = (): Joint[] => [
  { type: "R", length: 2, value: 30 }, { type: "R", length: 1, value: 60 },
];
