import { pair, rotate, type Point } from "./model";
import { activity, arrow, axes, brass, fitPlot, green, label, line, matrix, muted, origin, plot, range, screen, vectorLabels } from "./view";

export function transformExplorer(root: HTMLElement, translation: boolean) {
  const ui = activity(root);
  let angle = translation ? 90 : 35;
  const point: Point = translation ? [1,0] : [1.5,0.5];
  const offset: Point = [2,3];
  function draw() {
    const rotated = rotate(point,angle);
    const xBasis = rotate([1,0],angle), yBasis = rotate([0,1],angle);
    if (translation) {
      const world: Point = [rotated[0]+offset[0],rotated[1]+offset[1]];
      const { scale, center } = fitPlot([world,offset,rotated]);
      const local = screen(offset,scale), step = screen(rotated,scale), end = screen(world,scale);
      ui.scene.innerHTML = plot("Fixed world axes, translated local frame and point",scale,
        axes(local,angle,30) + arrow(origin,step,green) + arrow(step,end,brass,true) +
        arrow(local,end,green,true) +
        `<circle cx="${end[0]}" cy="${end[1]}" r="3.5" fill="${green}"/>` + label([end[0]+9,end[1]-4],"p"),center);
      ui.result.innerHTML = `<strong>Rotate</strong> · R ${pair(point)} = ${pair(rotated)}<br>
        <strong>Translate</strong> · ${pair(rotated)} + ${pair(offset)} = ${pair(world)}`;
    } else {
      const { scale, center } = fitPlot([point,rotated,xBasis,yBasis,[1,0],[0,1]],76);
      const vectors = [xBasis,yBasis].map((v,i) => {
        const tip = screen(v,scale), color = i ? brass : green;
        return line([tip[0],0],tip,color,1,true) + line([0,tip[1]],tip,color,1,true) +
          arrow(origin,tip,color);
      });
      const input = screen(point,scale), output = screen(rotated,scale);
      ui.scene.innerHTML = plot("Original and rotated unit axes and input vector",scale,
        arrow(origin,[scale,0],muted,true) + arrow(origin,[0,-scale],muted,true) +
        vectors.join("") + arrow(origin,input,muted,true) + arrow(origin,output,"#263e30") +
        vectorLabels([
          { tip:screen(xBasis,scale),name:"x′",color:green }, { tip:screen(yBasis,scale),name:"y′",color:brass },
          { tip:input,name:"p",color:muted }, { tip:output,name:"Rp",color:"#263e30" },
        ],center),center);
      ui.result.innerHTML = '<div class="math-matrices">' +
        matrix("Rotation R",[[xBasis[0],yBasis[0]],[xBasis[1],yBasis[1]]],(_,c) => c ? "translation" : "rotation") +
        `<div>p = ${pair(point)}<br><strong>Rp = ${pair(rotated)}</strong></div></div>`;
    }
  }
  range(ui.controls,"Rotation θ",-180,180,angle,"°",1,n => { angle = n; draw(); });
  if (translation) ["x","y"].forEach((axis,i) =>
    range(ui.controls,"Translation along "+axis,-3,3,offset[i],"",0.1,n => { offset[i] = n; draw(); }));
  ["x","y"].forEach((axis,i) =>
    range(ui.controls,`${translation ? "Local point" : "Input vector"} · ${axis}`,-2,2,point[i],"",0.1,n => { point[i] = n; draw(); }));
  draw();
}

export function orderExplorer(root: HTMLElement) {
  const ui = activity(root);
  let angle = 90, distance = 2;
  const start: Point = [1,0];
  function path(rotationFirst: boolean) {
    const before: Point = rotationFirst ? start : [1+distance,0];
    const arc = Array.from({length:49},(_,i) => rotate(before,angle*i/48));
    const rotated = arc[arc.length-1];
    const end: Point = rotationFirst ? [rotated[0]+distance,rotated[1]] : rotated;
    return { arc, end, from:rotationFirst ? rotated : start, to:rotationFirst ? end : before };
  }
  function card({arc,end,from,to}: ReturnType<typeof path>, rotationFirst: boolean, scale: number, center: Point) {
    const xy = (p: Point) => screen(p,scale);
    const [x,y] = xy(end);
    const drawing = `<polyline points="${arc.map(p => xy(p).join(",")).join(" ")}" stroke="${green}" stroke-width="2.5" fill="none"/>` +
      arrow(xy(from),xy(to),brass) +
      `<circle cx="${scale}" cy="0" r="4" fill="#faf8ee" stroke="${green}"/><circle cx="${x}" cy="${y}" r="4" fill="${green}"/>`;
    const title = rotationFirst ? "Rotate → translate" : "Translate → rotate";
    return `<div class="joint-card"><h4>${title}</h4>${plot(title,scale,drawing,center)}
      <b>${rotationFirst ? "T R" : "R T"} p</b> · ${pair(end)}</div>`;
  }
  function draw() {
    const paths = [path(true),path(false)];
    const { scale, center } = fitPlot(paths.flatMap(p => [start,p.end,...p.arc]));
    ui.scene.innerHTML = `<div class="joint-pair">${paths.map((p,i) => card(p,i === 0,scale,center)).join("")}</div>`;
  }
  range(ui.controls,"Rotation θ",-180,180,angle,"°",1,n => { angle = n; draw(); });
  range(ui.controls,"Translation along x",-3,3,distance,"",0.1,n => { distance = n; draw(); });
  draw();
}
