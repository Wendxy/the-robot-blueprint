import "../../styles/robot-shapes.css";
import "../../styles/forward-kinematics.css";
import "../../styles/kinematics-math.css";
import { planar } from "./planar";
import { transformExplorer, orderExplorer } from "./transforms";
import { builder, compareJoints } from "./chains";
import { spatial } from "./spatial";

const demos: Record<string,(root: HTMLElement) => void> = {
  configuration: root => planar(root,"configuration"),
  single: root => planar(root,"single"),
  two: root => planar(root,"two"),
  frames: root => planar(root,"frames"),
  rotation: root => transformExplorer(root,false),
  translation: root => transformExplorer(root,true),
  order: orderExplorer,
  product: root => planar(root,"product"),
  joints: compareJoints,
  spatial,
  builder,
};
for (const root of document.querySelectorAll<HTMLElement>("[data-kinematics-math]")) {
  demos[root.dataset.kinematicsMath!](root);
}
