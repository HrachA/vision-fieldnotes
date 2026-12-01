"use strict";

const control = id => document.getElementById(id);
const fixed = (value, digits = 2) => (Math.abs(value) < .5 * 10 ** -digits ? 0 : value).toFixed(digits);
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const winner = scores => scores.indexOf(Math.max(...scores));
const GREEN = "#416e3a", VIOLET = "#6a4697";

// Algebraic view. These are the three templates used in the four-pixel exercise.
const templates = [
  {name: "Top stripe", weights: [1, 1, -1, -1], bias: 0},
  {name: "Left stripe", weights: [1, -1, 1, -1], bias: 0},
  {name: "Diagonal", weights: [1, -1, -1, 1], bias: .1}
];
const initialPixels = [1, .8, .2, 0];
// Two sliders with a step of 0.05 can produce values with up to four decimals.
const pixelNumber = value => fixed(value, 4).replace(/(\.\d{2}\d*?)0+$/, "$1");
const pixelClass = control("pixel-class");
templates.forEach(({name}, index) => pixelClass.add(new Option(name, index)));
const pixelControls = initialPixels.map((value, index) => {
  const label = document.createElement("label");
  const range = document.createElement("input");
  const output = document.createElement("output");
  range.id = "pixel-" + index;
  range.type = "range";
  range.min = 0; range.max = 1; range.step = .05; range.value = value;
  output.htmlFor = range.id;
  label.append("Pixel " + (index + 1) + " ", output, range);
  control("pixel-inputs").append(label);
  return {label, output, range};
});

function renderPixels() {
  const brightness = Number(control("brightness").value);
  control("brightness-value").value = fixed(brightness);
  const pixels = pixelControls.map(({label, output, range}) => {
    const value = Number(range.value) * brightness;
    const shade = Math.round(34 + 215 * value);
    label.style.backgroundColor = `rgb(${shade} ${shade} ${shade})`;
    label.style.color = value > .5 ? "#181a16" : "#fff";
    output.value = pixelNumber(value);
    return value;
  });
  const scores = templates.map(({weights, bias}) => dot(pixels, weights) + bias);
  const selected = Number(pixelClass.value);
  const {weights: selectedWeights, bias: selectedBias} = templates[selected];
  const signedWeight = weight => weight > 0 ? "+" + weight : "−" + Math.abs(weight);
  control("worked-pixels").textContent = "[" + pixels.map(pixelNumber).join(", ") + "]";
  control("worked-weights").textContent = "[" + selectedWeights.map(signedWeight).join(", ") + "]";
  control("worked-bias").textContent = pixelNumber(selectedBias);
  const products = selectedWeights.map((weight, i) => "(" + signedWeight(weight) + " × " + pixelNumber(pixels[i]) + ")");
  control("worked-score").textContent =
    products.join(" + ") + " + " + pixelNumber(selectedBias) + " = " + pixelNumber(scores[selected]);
  const best = winner(scores);
  const rows = templates.map(({name, weights, bias}, index) => {
    const row = document.createElement("tr");
    if (index === best) row.className = "winner";
    const header = document.createElement("th");
    header.scope = "row";
    header.textContent = name;
    row.append(header);
    const contributions = weights.map((weight, i) => pixelNumber(weight * pixels[i]));
    for (const value of [contributions.join(" + ").replaceAll("+ -", "− "), pixelNumber(bias), pixelNumber(scores[index])]) {
      row.insertCell().textContent = value;
    }
    return row;
  });
  control("pixel-scores").replaceChildren(...rows);
  const tied = templates.filter((_, i) => Math.abs(scores[i] - scores[best]) < 1e-10);
  control("pixel-winner").textContent = tied.length > 1
    ? "Tie · " + tied.map(item => item.name).join(" and ")
    : "Prediction · " + templates[best].name;
}
for (const {range} of pixelControls) range.oninput = renderPixels;
control("brightness").oninput = renderPixels;
pixelClass.onchange = renderPixels;
control("pixel-reset").onclick = () => {
  pixelControls.forEach(({range}, index) => { range.value = initialPixels[index]; });
  control("brightness").value = 1;
  renderPixels();
};
renderPixels();

// The same score gap defines the shaded regions, point predictions, and line.
const clusters = [
  [-1,-.7,0],[-.45,.35,0],[-.8,.85,0],[-.95,.12,0],[-.58,-.32,0],[-.38,-.91,0],
  [.4,-.5,1],[.64,.28,1],[.98,-.12,1],[.8,.85,1],[.32,.72,1],[.93,-.83,1]
];
const xor = [[-1,-1,0],[-1,1,1],[1,-1,1],[1,1,0]];
const map = control("linear-map");
const lineCtx = map.getContext("2d");
const range = 1.35;
const plot = {left: 54, top: 18, width: 370, height: 370};
const plotX = x => plot.left + (x + range) * plot.width / (2 * range);
const plotY = y => plot.top + (range - y) * plot.height / (2 * range);

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function renderBoundary() {
  const angle = Number(control("linear-angle").value);
  const bias = Number(control("linear-bias").value);
  const radians = angle * Math.PI / 180;
  const wx = Math.cos(radians), wy = Math.sin(radians);
  const product = control("linear-feature").value === "product";
  const points = control("linear-dataset").value === "xor" ? xor : clusters;
  const vertical = product ? "x₁x₂" : "x₂";
  const classify = (x, y) => Number(wx*x + wy*y + bias > 0);
  control("angle-value").value = angle + "°";
  control("bias-value").value = fixed(bias);
  lineCtx.clearRect(0, 0, map.width, map.height);
  lineCtx.save();
  lineCtx.beginPath();
  lineCtx.rect(plot.left, plot.top, plot.width, plot.height);
  lineCtx.clip();
  for (let y = 0; y < plot.height; y += 4) {
    for (let x = 0; x < plot.width; x += 4) {
      const side = classify(range * (2*(x+2)/plot.width-1), range * (1-2*(y+2)/plot.height));
      lineCtx.fillStyle = side ? "#e9def4" : "#e1edda";
      lineCtx.fillRect(plot.left+x, plot.top+y, 4, 4);
    }
  }
  lineCtx.strokeStyle = "#fff";
  for (const tick of [-1, 0, 1]) {
    line(lineCtx, plotX(tick), plot.top, plotX(tick), plot.top+plot.height);
    line(lineCtx, plot.left, plotY(tick), plot.left+plot.width, plotY(tick));
  }
  lineCtx.strokeStyle = "#30352d"; lineCtx.lineWidth = 2;
  line(lineCtx, plotX(-bias*wx+4*wy), plotY(-bias*wy-4*wx),
                plotX(-bias*wx-4*wy), plotY(-bias*wy+4*wx));
  let correct = 0;
  for (const [x, rawY, label] of points) {
    const y = product ? x * rawY : rawY;
    const px = plotX(x), py = plotY(y);
    const match = classify(x,y) === label;
    correct += Number(match);
    lineCtx.fillStyle = label ? VIOLET : GREEN;
    lineCtx.beginPath();
    if (label) {
      lineCtx.moveTo(px,py-9); lineCtx.lineTo(px+9,py+7); lineCtx.lineTo(px-9,py+7); lineCtx.closePath();
    } else lineCtx.arc(px,py,7,0,2*Math.PI);
    lineCtx.fill();
    if (!match) {
      lineCtx.strokeStyle = "#20241e";
      line(lineCtx, px+10, py-10, px+18, py-2);
      line(lineCtx, px+18, py-10, px+10, py-2);
    }
  }
  lineCtx.restore();
  lineCtx.font = "17px sans-serif"; lineCtx.fillStyle = "#41473e";
  lineCtx.textAlign = "center";
  for (const tick of [-1, 0, 1]) {
    lineCtx.fillText(tick, plotX(tick), plot.top + plot.height + 22);
    lineCtx.fillText(tick, plot.left - 15, plotY(tick)+5);
  }
  lineCtx.fillText("x₁", plotX(0), map.height - 7);
  lineCtx.fillText(vertical, plot.left - 20, plot.top + 5);
  control("line-equation").textContent = `B − A = ${fixed(wx)} × x₁ + (${fixed(wy)}) × ${vertical} + (${fixed(bias)})`;
  control("line-result").textContent = `${correct} of ${points.length} points classified correctly`;
}
for (const id of ["linear-angle","linear-bias"]) control(id).oninput = renderBoundary;
control("linear-dataset").onchange = () => {
  control("linear-feature").value = "raw";
  control("linear-feature").disabled = control("linear-dataset").value !== "xor";
  renderBoundary();
};
control("linear-feature").onchange = () => {
  if (control("linear-feature").value === "product") {
    control("linear-angle").value = -90;
    control("linear-bias").value = 0;
  }
  renderBoundary();
};
control("line-reset").onclick = () => {
  control("linear-angle").value = control("linear-feature").value === "product" ? -90 : 0;
  control("linear-bias").value = 0;
  renderBoundary();
};
renderBoundary();

const hinge = gap => Math.max(0, 1-gap);
const entropy = gap => Math.log1p(Math.exp(-gap));
const lossCtx = control("loss-plot").getContext("2d");
const lossX = gap => 42 + (gap+3)*530/7;
const lossY = loss => 316 - loss*72;
function renderLoss() {
  const gap = Number(control("score-gap").value);
  control("gap-value").value = fixed(gap);
  control("hinge-value").textContent = fixed(hinge(gap),3);
  control("entropy-value").textContent = fixed(entropy(gap),3);
  control("probability-value").textContent = fixed(100 / (1 + Math.exp(-gap)),1) + "%";
  control("gap-result").textContent = gap === 0 ? "The class scores tie." : gap > 0 ? "The true class wins." : "The rival class wins.";
  lossCtx.clearRect(0,0,600,374);
  lossCtx.fillStyle = "#454a42"; lossCtx.font = "17px sans-serif";
  lossCtx.textAlign = "center";
  lossCtx.strokeStyle = "#dadeD4"; lossCtx.lineWidth = 1;
  for (let loss = 0; loss <= 4; loss++) {
    line(lossCtx,42,lossY(loss),572,lossY(loss));
    lossCtx.fillText(loss,24,lossY(loss)+6);
  }
  for (let mark = -3; mark <= 4; mark++) lossCtx.fillText(mark,lossX(mark),341);
  lossCtx.fillText("Score gap",307,369);
  lossCtx.strokeStyle = "#697166"; lossCtx.setLineDash([4,4]);
  line(lossCtx,lossX(gap),lossY(0),lossX(gap),lossY(4));
  for (const [fn, color, dashed] of [[hinge,GREEN,[]],[entropy,VIOLET,[7,4]]]) {
    lossCtx.strokeStyle = color; lossCtx.lineWidth = 3; lossCtx.setLineDash(dashed);
    lossCtx.beginPath(); lossCtx.moveTo(lossX(-3),lossY(fn(-3)));
    for (let i=1; i<=140; i++) {
      const x = -3 + i/20;
      lossCtx.lineTo(lossX(x),lossY(fn(x)));
    }
    lossCtx.stroke();
    lossCtx.beginPath();
    lossCtx.arc(lossX(gap),lossY(fn(gap)),5,0,Math.PI*2);
    lossCtx.fillStyle = color; lossCtx.fill();
  }
  lossCtx.setLineDash([]);
}
control("score-gap").oninput = renderLoss;
renderLoss();

function renderPenalty() {
  const strength = Number(control("lambda").value);
  control("lambda-value").value = fixed(strength);
  control("single-penalty").textContent = fixed(strength,3);
  control("spread-penalty").textContent = fixed(strength*.25,3);
}
control("lambda").oninput = renderPenalty;
renderPenalty();

function paintPixels(id, pixels, color) {
  const ctx = control(id).getContext("2d");
  const image = ctx.createImageData(28,28);
  pixels.forEach((pixel,index) => image.data.set([...color(pixel),255],4*index));
  ctx.putImageData(image,0,0);
}
function weightColor(value) {
  const neutral = [239,238,230];
  const end = value < 0 ? [108,69,158] : [64,123,53];
  return neutral.map((channel,i) => channel + Math.abs(value)*(end[i]-channel));
}
async function loadModel() {
  const example = control("linear-sample"), digit = control("linear-class");
  try {
    const response = await fetch("assets/linear-mnist.json");
    if (!response.ok) throw new Error("Missing model");
    const {weights, bias, examples} = await response.json();
    const limit = Math.max(...weights.flat().map(Math.abs));
    const inputs = examples.map(({label,pixels}) => {
      const input = pixels.map(pixel => pixel/255);
      const scores = weights.map((row,i) => dot(row,input)+bias[i]);
      return {label,input,scores,predicted:winner(scores)};
    });
    inputs.forEach(({label,predicted}, i) => example.add(new Option(
      label === predicted ? `Digit ${label}` : `Digit ${label} · misclassified`, i
    )));
    weights.forEach((_, i) => digit.add(new Option("Digit " + i, i)));

    function renderExample(selectWinner) {
      const {label,input,scores,predicted} = inputs[Number(example.value)];
      if (selectWinner) digit.value = predicted;
      const selected = Number(digit.value);
      const contributions = weights[selected].map((value,i) => value*input[i]);
      paintPixels("test-digit",input,amount => [32+171*amount,36+208*amount,30+122*amount]);
      paintPixels("weight-map",weights[selected],value => weightColor(value/limit));
      paintPixels("contribution-map",contributions,value => weightColor(value/limit));
      control("model-status").textContent = `True label ${label} · Predicted ${predicted}`;
      control("digit-equation").textContent = `Score for ${selected} = ${fixed(dot(weights[selected],input))} + (${fixed(bias[selected])}) bias = ${fixed(scores[selected])}`;
      const exp = scores.map(score => Math.exp(score-scores[predicted]));
      const total = exp.reduce((sum,item) => sum+item,0);
      const bars = exp.map((value,i) => {
        const percent = value/total*100;
        const bar = document.createElement("div"), column = document.createElement("div");
        const fill = document.createElement("i"), name = document.createElement("strong");
        const amount = document.createElement("small");
        bar.className = i === predicted ? "probability winner" : "probability";
        column.className = "prob-column"; column.setAttribute("aria-hidden","true");
        fill.style.height = percent + "%"; column.append(fill);
        name.textContent = i; amount.textContent = fixed(percent,1) + "%";
        bar.append(column,name,amount);
        return bar;
      });
      control("digit-probabilities").replaceChildren(...bars);
    }
    example.onchange = () => renderExample(true);
    digit.onchange = () => renderExample(false);
    renderExample(true);
    example.disabled = digit.disabled = false;
  } catch {
    control("model-status").textContent = "The trained classifier could not load. Refresh to retry.";
  }
}
loadModel();
