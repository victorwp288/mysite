// Two consecutive results per seed, ordered by the selected agent's seat.
async function showSeats() {
  const { outcomes } = await fetch("assets/lab/match.json").then(response => response.json());
  const pairs = outcomes.match(/../g);
  const matrix = document.querySelector(".matrix");
  const grid = matrix.querySelector(".cells");
  const buttons = matrix.querySelectorAll("button");
  const range = matrix.querySelector("input");
  const label = matrix.querySelector("label span");
  const result = matrix.querySelector("output");
  const cells = pairs.map(() => grid.appendChild(document.createElement("span")));

  function highlight(mode) {
    let count = 0;
    pairs.forEach((pair, i) => {
      const match = mode === 2 ? pair[0] !== pair[1] : pair[mode] === "W";
      cells[i].classList.toggle("hit", match);
      if (match) count++;
    });
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(mode === i)));
    matrix.querySelector(".legend").textContent = count + (mode === 2 ? " pairs with a different winner" : " wins from seat " + (mode+1));
  }

  function inspect(i) {
    grid.querySelector(".selected")?.classList.remove("selected");
    cells[i].classList.add("selected");
    range.value = i + 1;
    label.textContent = String(i + 1).padStart(3, "0");
    const [a,b] = Array.from(pairs[i], value => value === "W" ? "win" : "loss");
    result.textContent = "Seat 1 " + a + " · Seat 2 " + b;
    range.setAttribute("aria-valuetext", "Pair " + (i+1) + ", " + result.textContent);
  }
  grid.onclick = event => {
    const index = cells.indexOf(event.target);
    if (index >= 0) inspect(index);
  };
  range.oninput = () => inspect(range.valueAsNumber-1);
  buttons.forEach((button, i) => { button.onclick = () => highlight(i) });
  highlight(0);
  inspect(159);
  matrix.hidden = false;
}
showSeats().catch(() => { /* The full result is also written in the article. */ });
