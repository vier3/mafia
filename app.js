const minPlayers = 4;
const maxPlayers = 12;

const dialog = document.querySelector("#game-dialog");
const inputsContainer = document.querySelector("#player-inputs");
const addPlayerButton = document.querySelector("#add-player");
const startButton = document.querySelector("#start-game");
const errorMessage = document.querySelector("#form-error");
const setupScreen = document.querySelector("#dialog-content");
const dealScreen = document.querySelector("#deal-screen");
const readyScreen = document.querySelector("#game-ready");
const revealButton = document.querySelector("#reveal-role-button");
const nextButton = document.querySelector("#next-player");

let players = [];
let currentPlayer = 0;
let revealed = false;

function playerRow(index, name = "") {
  const row = document.createElement("div");
  row.className = "player-row";

  const label = document.createElement("label");
  label.htmlFor = `player-${index}`;
  label.textContent = String(index + 1).padStart(2, "0");

  const input = document.createElement("input");
  input.id = `player-${index}`;
  input.name = "player";
  input.type = "text";
  input.maxLength = 24;
  input.required = true;
  input.autocomplete = "off";
  input.placeholder = `Ім'я гравця ${index + 1}`;
  input.value = name;
  input.addEventListener("input", () => {
    errorMessage.textContent = "";
  });

  row.append(label, input);
  if (inputsContainer.children.length >= minPlayers) {
    const removeButton = document.createElement("button");
    removeButton.className = "remove-player";
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Видалити гравця ${index + 1}`);
    removeButton.addEventListener("click", () => {
      if (inputsContainer.children.length > minPlayers) {
        row.remove();
        renumberPlayers();
        updateAddButton();
      }
    });
    row.append(removeButton);
  } else {
    row.append(document.createElement("span"));
  }
  return row;
}

function renumberPlayers() {
  [...inputsContainer.children].forEach((row, index) => {
    const label = row.querySelector("label");
    const input = row.querySelector("input");
    const removeButton = row.querySelector("button");
    label.textContent = String(index + 1).padStart(2, "0");
    label.htmlFor = `player-${index}`;
    input.id = `player-${index}`;
    input.placeholder = `Ім'я гравця ${index + 1}`;
    if (removeButton) {
      removeButton.setAttribute("aria-label", `Видалити гравця ${index + 1}`);
    }
  });
}

function updateAddButton() {
  const count = inputsContainer.children.length;
  addPlayerButton.hidden = count >= maxPlayers;
  addPlayerButton.textContent = count === maxPlayers ? "Досягнуто максимум гравців" : "＋ Додати гравця";
}

function resetDialog() {
  setupScreen.hidden = false;
  dealScreen.hidden = true;
  readyScreen.hidden = true;
  errorMessage.textContent = "";
  players = [];
  currentPlayer = 0;
  revealed = false;
}

function openDialog() {
  resetDialog();
  inputsContainer.replaceChildren();
  for (let index = 0; index < 6; index += 1) {
    inputsContainer.append(playerRow(index));
  }
  updateAddButton();
  dialog.showModal();
  document.querySelector("#player-0").focus();
}

document.querySelectorAll("#open-game, #open-game-bottom").forEach((button) => {
  button.addEventListener("click", openDialog);
});

document.querySelector("#close-game").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", resetDialog);

addPlayerButton.addEventListener("click", () => {
  const index = inputsContainer.children.length;
  if (index >= maxPlayers) return;
  inputsContainer.append(playerRow(index));
  updateAddButton();
  document.querySelector(`#player-${index}`).focus();
});

function assignRoles(count) {
  const roleList = [];
  const mafiaCount = count >= 10 ? 3 : count >= 7 ? 2 : 1;
  for (let index = 0; index < mafiaCount; index += 1) roleList.push("Мафія");
  roleList.push("Детектив");
  if (count >= 6) roleList.push("Лікар");
  while (roleList.length < count) roleList.push("Мирний житель");
  for (let index = roleList.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [roleList[index], roleList[swapIndex]] = [roleList[swapIndex], roleList[index]];
  }
  return roleList;
}

startButton.addEventListener("click", () => {
  const names = [...inputsContainer.querySelectorAll("input")].map((input) => input.value.trim());
  if (names.some((name) => !name)) {
    errorMessage.textContent = "Впиши ім'я для кожного гравця.";
    inputsContainer.querySelector("input:not(:valid)")?.focus();
    return;
  }
  const normalizedNames = names.map((name) => name.toLocaleLowerCase("uk"));
  if (new Set(normalizedNames).size !== names.length) {
    errorMessage.textContent = "Імена мають бути різними — так буде простіше грати.";
    return;
  }

  const roles = assignRoles(names.length);
  players = names.map((name, index) => ({ name, role: roles[index] }));
  currentPlayer = 0;
  setupScreen.hidden = true;
  dealScreen.hidden = false;
  showPlayerTurn();
});

function showPlayerTurn() {
  const player = players[currentPlayer];
  document.querySelector("#deal-progress").textContent =
    `ГРАВЕЦЬ ${String(currentPlayer + 1).padStart(2, "0")} / ${String(players.length).padStart(2, "0")}`;
  document.querySelector("#deal-title").textContent = `Передай телефон, ${player.name}`;
  document.querySelector("#role-reveal").hidden = true;
  revealButton.hidden = false;
  nextButton.hidden = true;
  document.querySelector("#privacy-note").hidden = false;
  revealed = false;
}

revealButton.addEventListener("click", () => {
  if (revealed) return;
  revealed = true;
  const player = players[currentPlayer];
  const roleInfo = {
    "Мафія": ["♠", "Вночі обирай жертву разом зі своєю командою. Вдень не видавай себе."],
    "Детектив": ["⌕", "Щоночі перевіряй одного гравця. Допоможи місту, не розкривши себе."],
    "Лікар": ["✚", "Щоночі обирай, кого врятувати. Місто розраховує на тебе."],
    "Мирний житель": ["◌", "Слухай уважно, шукай суперечності й голосуй за підозрюваних."],
  };
  const [glyph, description] = roleInfo[player.role];
  document.querySelector("#reveal-glyph").textContent = glyph;
  document.querySelector("#reveal-role").textContent = player.role;
  document.querySelector("#reveal-role").classList.toggle("mafia-role", player.role === "Мафія");
  document.querySelector("#reveal-description").textContent = description;
  document.querySelector("#role-reveal").hidden = false;
  revealButton.hidden = true;
  nextButton.hidden = false;
  nextButton.querySelector("span").textContent =
    currentPlayer === players.length - 1 ? "Завершити роздачу" : "Передати наступному";
  document.querySelector("#privacy-note").hidden = true;
});

nextButton.addEventListener("click", () => {
  currentPlayer += 1;
  if (currentPlayer >= players.length) {
    dealScreen.hidden = true;
    readyScreen.hidden = false;
    return;
  }
  showPlayerTurn();
});

document.querySelector("#play-again").addEventListener("click", openDialog);

for (let index = 0; index < minPlayers; index += 1) {
  inputsContainer.append(playerRow(index));
}
updateAddButton();
