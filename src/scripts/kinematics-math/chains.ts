import { chain, example, format, heading, pair, position, type Joint } from "./model";
import { activity, arm, fitPlot, matrix, plot, range, select } from "./view";

export function compareJoints(root: HTMLElement) {
  const ui = activity(root);
  const revolute = example();
  const slide: Joint = { type:"P", length:0, value:2 };
  function draw() {
    const prismatic: Joint[] = [{...revolute[0],length:0}, slide];
    const arms = [revolute,prismatic].map(chain);
    const { scale, center } = fitPlot(arms.flatMap(({frames}) => frames.map(position)),90);
    ui.scene.innerHTML = '<div class="joint-pair">' + arms.map(({local,frames},i) => {
      const end = frames[2], title = i ? "RP · telescoping arm" : "2R · hinged arm";
      return `<div class="joint-card"><h4>${title}</h4>
        ${plot(title,scale,arm(frames,scale,false,i ? "RP" : "RR"),center)}
        ${matrix("Second joint transform",local[1])}
        <p>Tool ${pair(position(end))} · φ = ${format(heading(end))}°</p></div>`;
    }).join("") + '</div>';
  }
  range(ui.controls,"Shoulder angle · both arms",-180,180,revolute[0].value,"°",1,n => { revolute[0].value = n; draw(); });
  range(ui.controls,"2R · elbow angle",-180,180,revolute[1].value,"°",1,n => { revolute[1].value = n; draw(); });
  range(ui.controls,"RP · extension",0,3,slide.value,"",0.1,n => { slide.value = n; draw(); });
  draw();
}

export function builder(root: HTMLElement) {
  const ui = activity(root);
  const joints = example();
  let selected = 1;
  const picker = select(ui.options,"Inspect and edit a joint",[],0,n => { selected = n; controls(); draw(); });
  const actions = document.createElement("div");
  actions.className = "shape-control-row";
  ui.options.append(actions);
  function button(name: string, action: () => void) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "robot-button secondary";
    button.textContent = name;
    button.onclick = action;
    actions.append(button);
    return button;
  }
  button("Add joint",() => { joints.push({ type:"R", length:1, value:0 }); selected = joints.length-1; refresh(); });
  const remove = button("Remove selected joint",() => {
    joints.splice(selected,1);
    selected = Math.min(selected,joints.length-1);
    refresh();
  });
  // Keep the picker above the fields it controls.
  root.insertBefore(ui.options,ui.controls);
  function controls() {
    ui.controls.replaceChildren();
    const joint = joints[selected];
    select(ui.controls,"Joint type",["Revolute","Prismatic"],joint.type === "P" ? 1 : 0,n => {
      joint.type = n ? "P" : "R";
      joint.value = 0;
      refresh();
      ui.controls.querySelector("select")!.focus();
    });
    range(ui.controls,"Fixed link length",0,3,joint.length,"",0.1,n => { joint.length = n; draw(); });
    if (joint.type === "R") range(ui.controls,"Joint angle",-180,180,joint.value,"°",1,n => { joint.value = n; draw(); });
    else range(ui.controls,"Extension along local x",0,3,joint.value,"",0.1,n => { joint.value = n; draw(); });
  }
  function draw() {
    const { local,frames } = chain(joints);
    const { scale, center } = fitPlot(frames.map(position));
    const frame = frames[selected+1], tip = frames[joints.length];
    ui.scene.innerHTML = plot("Custom robot with the selected joint endpoint marked",scale,
      arm(frames,scale,false,joints.map(j => j.type).join("")) +
      `<circle cx="${frame[0][2]*scale}" cy="${-frame[1][2]*scale}" r="10" stroke="#96612d" stroke-width="2" stroke-dasharray="3 2" fill="none"/>`,center);
    ui.result.innerHTML = `<div class="math-matrices">${matrix(`Joint ${selected+1} · local`,local[selected])}
      ${matrix(`Base to frame ${selected+1}`,frame)}</div>
      <p><strong>Final tool pose</strong> · ${pair(position(tip))} · φ = ${format(heading(tip))}°</p>`;
  }
  function refresh() {
    picker.replaceChildren(...joints.map((j,i) => new Option(`Joint ${i+1} · ${j.type}`)));
    picker.selectedIndex = selected;
    remove.disabled = joints.length === 1;
    controls();
    draw();
  }
  refresh();
}
