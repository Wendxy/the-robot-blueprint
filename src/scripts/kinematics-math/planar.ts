import { jointAnnotations } from "../forward-kinematics/planar";
import { chain, example, format, heading, pair, position, rotate, type Joint, type Point } from "./model";
import { activity, arm, brass, fitPlot, green, line, matrix, origin, plot, range, screen, select, toggle } from "./view";

type Mode = "configuration" | "single" | "two" | "frames" | "product";

export function jointControls(root: HTMLElement, joints: Joint[], lengths: boolean, draw: () => void) {
  joints.forEach((joint,i) => {
    const suffix = joints.length === 1 ? "" : ["₁","₂"][i];
    range(root, "Joint angle θ"+suffix, -180, 180, joint.value, "°", 1, n => { joint.value = n; draw(); });
    if (lengths) range(root, "Link length L"+suffix, 0.5, 3, joint.length, "", 0.1, n => { joint.length = n; draw(); });
  });
}

export function planar(root: HTMLElement, mode: Mode) {
  const ui = activity(root);
  const joints = example().slice(0, mode === "single" ? 1 : 2);
  const [first, second] = joints;
  let showFrames = mode === "frames", reference = 0, tracing = false;
  let selected = [0,2];
  let trail: Point[] = [];

  function draw() {
    const { frames, local } = chain(joints);
    const end = frames[frames.length-1], tip = position(end), elbow = position(frames[1]);
    root.classList.toggle("math-show-frames",showFrames);
    const points = frames.map(position);
    const { scale, center } = fitPlot(tracing ? points.concat(trail) : points);
    const tipPx = screen(tip,scale);
    let detail = "";
    if (mode === "single") {
      const foot: Point = [tipPx[0],0];
      detail = `<polygon points="0,0 ${foot} ${tipPx}" fill="#dde9d7"/>` +
        line(origin,foot,green,2.5) + line(foot,tipPx,brass,2.5,true);
    }
    if (mode === "two" || mode === "single") {
      detail += jointAnnotations(screen(elbow,scale),tipPx,joints.map(j => j.value),!!second,174,126,center);
    }
    if (tracing) {
      const previous = trail[trail.length-1];
      if (!previous || previous[0] !== tip[0] || previous[1] !== tip[1]) trail.push(tip);
      if (trail.length > 600) trail.shift();
      detail += `<polyline points="${trail.map(p => screen(p,scale).join(",")).join(" ")}" fill="none" stroke="${brass}" stroke-width="1.5"/>`;
    }
    ui.scene.innerHTML = plot("Planar robot arm on the base coordinate grid",scale, detail + arm(frames,scale,showFrames),center);
    if (showFrames) ui.scene.insertAdjacentHTML("beforeend",
      '<p class="math-frame-key">Frames · 0 base, 1 elbow, 2 tool. <span><i></i>x-axis</span> <span><i></i>y-axis</span></p>');
    const angle = joints.reduce((sum,joint) => sum + joint.value, 0);
    const pose = `<strong>Tool pose</strong> · (x, y) = ${pair(tip)} · φ = ${angle}°`;
    if (mode === "frames") {
      const base = position(frames[reference]);
      const relative = rotate([tip[0]-base[0],tip[1]-base[1]],-heading(frames[reference]));
      ui.result.textContent = `Tool position in frame ${reference} · ${pair(relative)}`;
    } else if (mode === "configuration") {
      ui.result.innerHTML = `<strong>Joint configuration</strong> · q = [${first.value}°, ${second.value}°]<br>${pose}`;
    } else if (mode === "product") {
      const [row, col] = selected;
      const cellClass = (r: number, c: number) => r === 2 ? "homogeneous" : c === 2 ? "translation" : "rotation";
      const matrices = [
        matrix("Base ← elbow · A",local[0],(r,c) => cellClass(r,c) + (r === row ? " chosen" : "")),
        matrix("Elbow ← tool · B",local[1],(r,c) => cellClass(r,c) + (c === col ? " chosen" : "")),
        matrix("Base ← tool · AB",end,(r,c) => cellClass(r,c) + (r === row && c === col ? " chosen" : ""),true),
      ];
      const terms = local[0][row].map((a,k) => `(${format(a)} × ${format(local[1][k][col])})`);
      const firstStep = rotate([first.length,0],first.value), lastStep = rotate([second.length,0],angle);
      const trig: Point = [firstStep[0]+lastStep[0], firstStep[1]+lastStep[1]];
      ui.result.innerHTML = `<div class="math-matrices">${matrices.join("")}</div>
        <p>Row ${row+1} × column ${col+1} · ${terms.join(" + ")} ≈ <b>${format(end[row][col])}</b></p>
        <p>Matrix position ${pair(tip)} · Trigonometric position ${pair(trig)} · φ = ${angle}°</p>`;
    } else {
      const equations = ["cos","sin"].map((fn,i) => {
        const extra = second ? ` + ${second.length} ${fn}(${angle}°)` : "";
        return `${i ? "y" : "x"} = ${first.length} ${fn}(${first.value}°)${extra} ≈ ${format(tip[i])}`;
      });
      ui.result.innerHTML = `${equations.join("<br>")}<br>${second ? `Elbow ${pair(elbow)} · ` : ""}${pose}`;
    }
  }

  jointControls(ui.controls,joints,["single","two","product"].includes(mode),draw);
  if (mode === "frames" || mode === "two") {
    toggle(ui.options,"Show coordinate frames",showFrames,b => { showFrames = b; draw(); });
  }
  if (mode === "frames") {
    select(ui.options,"Express tool position in",["Frame 0 · base","Frame 1 · elbow","Frame 2 · tool"],reference,n => { reference = n; draw(); });
  }
  if (mode === "two") toggle(ui.options,"Trace the tool path",false,b => { tracing = b; trail = []; draw(); });
  if (mode === "product") {
    ui.result.addEventListener("click",event => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-cell]");
      if (!button) return;
      selected = button.dataset.cell!.split(",").map(Number);
      draw();
      ui.result.querySelector<HTMLButtonElement>(`[data-cell="${selected}"]`)!.focus({ preventScroll:true });
    });
  }
  draw();
}
