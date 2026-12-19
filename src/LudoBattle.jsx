import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Crown, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6 } from "lucide-react";
import "./LudoBattle.css";

const COLORS = [
  { name: "RED", color: "#ef4444", light: "#fecaca", start: 0 },
  { name: "GREEN", color: "#22c55e", light: "#bbf7d0", start: 13 },
  { name: "YELLOW", color: "#eab308", light: "#fef08a", start: 26 },
  { name: "BLUE", color: "#3b82f6", light: "#bfdbfe", start: 39 },
];

const TRACK = Array.from({ length: 52 }, (_, i) => {
  const side = Math.floor(i / 13);
  const step = i % 13;
  const gap = 50 / 12;
  if (side === 0) return { x: 25 + step * gap, y: 25 };
  if (side === 1) return { x: 75, y: 25 + step * gap };
  if (side === 2) return { x: 75 - step * gap, y: 75 };
  return { x: 25, y: 75 - step * gap };
});



const YARD = [
  [{ x: 12, y: 12 }, { x: 20, y: 12 }, { x: 12, y: 20 }, { x: 20, y: 20 }],
  [{ x: 80, y: 12 }, { x: 88, y: 12 }, { x: 80, y: 20 }, { x: 88, y: 20 }],
  [{ x: 80, y: 80 }, { x: 88, y: 80 }, { x: 80, y: 88 }, { x: 88, y: 88 }],
  [{ x: 12, y: 80 }, { x: 20, y: 80 }, { x: 12, y: 88 }, { x: 20, y: 88 }],
];

const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];

function makeTokens() {
  return COLORS.map(() => [-1, -1, -1, -1]);
}

function tokenPosition(player, token, step) {
  if (step === -1) return YARD[player][token];
  if (step >= 57) {
    const offsets = [[-2, -2], [2, -2], [-2, 2], [2, 2]];
    return {
      x: 50 + offsets[token][0],
      y: 50 + offsets[token][1],
    };
  }

  const color = COLORS[player];
  if (step >= 51) {
    const entry = TRACK[(color.start + 51) % 52];
    const progress = (step - 50) / 7;
    return {
      x: entry.x + (50 - entry.x) * progress,
      y: entry.y + (50 - entry.y) * progress,
    };
  }

  return TRACK[(color.start + step) % 52];
}

function legalTokens(tokens, player, dice) {
  return tokens[player]
    .map((step, index) => ({ step, index }))
    .filter(({ step }) => {
      if (step === 57) return false;
      if (step === -1) return dice === 6;
      return step + dice <= 57;
    })
    .map(({ index }) => index);
}

const DiceIcon = ({ value }) => {
  const icons = [Dice1, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];
  const Icon = icons[value] || Dice1;
  return <Icon size={43} />;
};

export default function LudoBattle({ roster = [], contestantPhoto, onBack }) {
  const [selected, setSelected] = useState([]);
  const [humanId, setHumanId] = useState("");
  const [started, setStarted] = useState(false);
  const [tokens, setTokens] = useState(makeTokens);
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState(null);
  const [rolling, setRolling] = useState(false);
  const [message, setMessage] = useState("Choose four contestants to begin.");
  const [winner, setWinner] = useState(null);
  const [difficulty, setDifficulty] = useState(1);

  const humanIndex = selected.findIndex((p) => p.id === humanId);
  const currentPlayer = selected[turn];
  const isHumanTurn = started && turn === humanIndex && !winner;
  const moves = dice ? legalTokens(tokens, turn, dice) : [];

  function toggleContestant(person) {
    setSelected((current) => {
      if (current.some((item) => item.id === person.id)) {
        const next = current.filter((item) => item.id !== person.id);
        if (humanId === person.id) setHumanId(next[0]?.id || "");
        return next;
      }
      if (current.length >= 4) return current;
      const next = [...current, person];
      if (next.length === 1) setHumanId(person.id);
      return next;
    });
  }

  function startGame() {
    setTokens(makeTokens());
    setTurn(humanIndex >= 0 ? humanIndex : 0);
    setDice(null);
    setWinner(null);
    setDifficulty(1);
    setStarted(true);
    setMessage(`${selected[humanIndex]?.name || "Your player"} starts! Roll the dice.`);
  }

  function nextTurn(extra = false) {
    setDice(null);
    if (!extra) setTurn((current) => (current + 1) % 4);
    setDifficulty((level) => Math.min(5, level + 0.08));
  }

  const rollDice = useCallback(() => {
    if (rolling || dice !== null || winner) return;
    setRolling(true);
    setMessage(`${currentPlayer.name} is rolling...`);

    setTimeout(() => {
      const value = Math.floor(Math.random() * 6) + 1;
      setDice(value);
      setRolling(false);

      const available = legalTokens(tokens, turn, value);
      setMessage(
        available.length
          ? `${currentPlayer.name}: rolled ${value}. Choose a token!`
          : `${currentPlayer.name}: rolled ${value}. No legal move.`
      );
    }, 650);
  }, [rolling, dice, winner, currentPlayer, tokens, turn]);

  function moveToken(tokenIndex) {
    if (dice === null || rolling || winner) return;
    if (turn !== humanIndex) return;
    if (!moves.includes(tokenIndex)) return;
    performMove(turn, tokenIndex, dice);
  }

  const performMove = useCallback((playerIndex, tokenIndex, roll) => {
    const next = tokens.map((row) => [...row]);
    const oldStep = next[playerIndex][tokenIndex];
    const newStep = oldStep === -1 ? 0 : oldStep + roll;
    next[playerIndex][tokenIndex] = newStep;

    let captured = false;

    if (newStep >= 0 && newStep < 51) {
      const globalPosition = (COLORS[playerIndex].start + newStep) % 52;

      if (!SAFE.includes(globalPosition)) {
        for (let opponent = 0; opponent < 4; opponent++) {
          if (opponent === playerIndex) continue;

          next[opponent] = next[opponent].map((opponentStep) => {
            if (opponentStep < 0 || opponentStep >= 51) return opponentStep;

            const opponentPosition =
              (COLORS[opponent].start + opponentStep) % 52;

            if (opponentPosition === globalPosition) {
              captured = true;
              return -1;
            }
            return opponentStep;
          });
        }
      }
    }

    const finished = next[playerIndex].every((step) => step === 57);
    const extra = roll === 6 || captured || newStep === 57;

    setTokens(next);
    setDice(null);

    if (finished) {
      setWinner(playerIndex);
      setMessage(`🏆 ${selected[playerIndex].name} WINS LUDO BATTLE!`);
      return;
    }

    if (newStep === 57) {
      setMessage(`${selected[playerIndex].name} reached HOME!`);
    } else if (captured) {
      setMessage(`${selected[playerIndex].name} captured an opponent!`);
    } else {
      setMessage(`${selected[playerIndex].name} moved a token.`);
    }

    if (!extra) {
      setTurn((playerIndex + 1) % 4);
    }

    setDifficulty((level) => Math.min(5, level + 0.08));
  }, [tokens, selected]);

  useEffect(() => {
    if (!started || winner || turn === humanIndex || rolling) return;

    const timer = setTimeout(() => {
      if (dice === null) {
        rollDice();
        return;
      }

      const available = legalTokens(tokens, turn, dice);

      if (!available.length) {
        setMessage(`${selected[turn].name} has no move. Next player's turn.`);
        nextTurn(false);
        return;
      }

      const scored = available.map((index) => {
        const step = tokens[turn][index];
        const destination = step === -1 ? 0 : step + dice;
        let score = Math.random() * difficulty * 3;

        if (step === -1) score += 5 + difficulty;
        if (destination === 57) score += 100;
        if (destination >= 51) score += 8;

        if (destination >= 0 && destination < 51) {
          const global = (COLORS[turn].start + destination) % 52;
          if (!SAFE.includes(global)) {
            for (let opponent = 0; opponent < 4; opponent++) {
              if (opponent === turn) continue;
              if (tokens[opponent].some((s) =>
                s >= 0 && s < 51 &&
                (COLORS[opponent].start + s) % 52 === global
              )) score += 30 + difficulty * 4;
            }
          }
        }

        return { index, score };
      });

      scored.sort((a, b) => b.score - a.score);
      performMove(turn, scored[0].index, dice);
    }, dice === null ? 1000 : 850);

    return () => clearTimeout(timer);
  }, [
    started, turn, dice, tokens, rolling, winner,
    humanIndex, difficulty, performMove, rollDice, selected
  ]);

  const ready = selected.length === 4 && humanId;

  function renderTokenPosition(player, token, step) {
    const position = tokenPosition(player, token, step);
    return {
      left: `${position.x}%`,
      top: `${position.y}%`,
    };
  }

  return (
    <main className="ludo-screen">
      <header className="ludo-header">
        <button className="ludo-back" onClick={onBack}>
          <ArrowLeft size={19} /> BACK
        </button>
        <div>
          <span>ULTIMATE BOARD GAME</span>
          <h1>🎲 LUDO BATTLE</h1>
        </div>
        <Crown className="ludo-header-icon" size={25} />
      </header>

      {!started ? (
        <section className="ludo-selection">
          <div className="ludo-intro">
            <Crown size={30} />
            <h2>CHOOSE YOUR 4 PLAYERS</h2>
            <p>Select four contestants and choose who you want to control.</p>
            <strong>{selected.length} / 4 SELECTED</strong>
          </div>

          <div className="ludo-player-grid">
            {roster.map((person) => {
              const index = selected.findIndex((item) => item.id === person.id);
              const isSelected = index !== -1;
              const isHuman = humanId === person.id;

              return (
                <button
                  type="button"
                  key={person.id}
                  className={`ludo-contestant ${isSelected ? "selected" : ""} ${isHuman ? "human" : ""}`}
                  onClick={() => toggleContestant(person)}
                >
                  <div className="ludo-contestant-photo">
                    {contestantPhoto(person)
                      ? <img src={contestantPhoto(person)} alt={person.name} />
                      : <span>{person.name?.[0] || "?"}</span>}
                    {isSelected && <b>{index + 1}</b>}
                  </div>
                  <strong>{person.name}</strong>
                  <small>{isHuman ? "👑 YOU" : isSelected ? "🤖 COMPUTER" : "TAP TO SELECT"}</small>
                </button>
              );
            })}
          </div>

          {selected.length > 0 && (
            <div className="ludo-role-panel">
              <h3>👑 SELECT YOUR PLAYER</h3>
              <div className="ludo-role-list">
                {selected.map((person) => (
                  <button
                    type="button"
                    key={person.id}
                    className={humanId === person.id ? "active" : ""}
                    onClick={() => setHumanId(person.id)}
                  >
                    <span className="ludo-role-avatar">
                      {contestantPhoto(person)
                        ? <img src={contestantPhoto(person)} alt={person.name} />
                        : person.name?.[0] || "?"}
                    </span>
                    <span className="ludo-role-name">{person.name}</span>
                    <small>{humanId === person.id ? "YOU" : "CPU"}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button className="ludo-start-btn" disabled={!ready} onClick={startGame}>
            START LUDO BATTLE 🎲
          </button>
          <p className="ludo-selection-note">1 PLAYER vs 3 COMPUTER OPPONENTS</p>
        </section>
      ) : (
        <section className="ludo-game">
          <div className="ludo-score-row">
            {selected.map((person, index) => (
              <div
                key={person.id}
                className={`ludo-score-player ${turn === index ? "active" : ""}`}
                style={{ "--player-color": COLORS[index].color }}
              >
                <span>{person.id === humanId ? "YOU" : "CPU"}</span>
                <strong>{person.name}</strong>
                <small>{tokens[index].filter((s) => s === 57).length}/4 HOME</small>
              </div>
            ))}
          </div>

          <div className="ludo-status">
            <strong>{winner !== null ? "🏆 GAME OVER" : `${currentPlayer?.name}'S TURN`}</strong>
            <p>{message}</p>
            <small>COMPUTER DIFFICULTY: {["EASY", "NORMAL", "SMART", "HARD", "EXPERT"][Math.min(4, Math.floor(difficulty - 1))]}</small>
          </div>

          <div className="ludo-board-preview ludo-real-board">
            
            <div className="ludo-board-zone red">
              {selected[0] && (contestantPhoto(selected[0]) 
                ? <img className="ludo-zone-full-photo" src={contestantPhoto(selected[0])} alt={selected[0].name} />
                : <strong className="ludo-zone-fallback">{selected[0].name}</strong>)}
            </div>
            
            <div className="ludo-board-zone green">
              {selected[1] && (contestantPhoto(selected[1]) 
                ? <img className="ludo-zone-full-photo" src={contestantPhoto(selected[1])} alt={selected[1].name} />
                : <strong className="ludo-zone-fallback">{selected[1].name}</strong>)}
            </div>
            
            <div className="ludo-board-zone yellow">
              {selected[2] && (contestantPhoto(selected[2]) 
                ? <img className="ludo-zone-full-photo" src={contestantPhoto(selected[2])} alt={selected[2].name} />
                : <strong className="ludo-zone-fallback">{selected[2].name}</strong>)}
            </div>
            
            <div className="ludo-board-zone blue">
              {selected[3] && (contestantPhoto(selected[3]) 
                ? <img className="ludo-zone-full-photo" src={contestantPhoto(selected[3])} alt={selected[3].name} />
                : <strong className="ludo-zone-fallback">{selected[3].name}</strong>)}
            </div>

            {TRACK.map((point, index) => (
              <div
                key={index}
                className={`ludo-track-cell ${SAFE.includes(index) ? "safe" : ""}`}
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
              >
                {SAFE.includes(index) ? "★" : ""}
              </div>
            ))}

            {COLORS.map((color, player) => (
              <div
                key={color.name}
                className="ludo-home-lane"
                style={{
                  "--lane-color": color.color,
                  "--lane-angle": `${player * 90}deg`,
                }}
              />
            ))}

            <div className="ludo-board-center">🏆<br />HOME</div>

            {tokens.map((row, player) =>
              row.map((step, token) => {
                const position = renderTokenPosition(player, token, step);
                const canMove = player === turn && isHumanTurn && dice !== null && moves.includes(token);

                return (
                  <button
                    type="button"
                    key={`${player}-${token}`}
                    aria-label={`${selected[player]?.name || "Player"} token ${token + 1}`}
                    className={`ludo-token ${canMove ? "can-move" : ""}`}
                    style={{
                      ...position,
                      "--token-color": COLORS[player].color,
                      "--token-light": COLORS[player].light,
                    }}
                    onClick={() => moveToken(token)}
                    disabled={!canMove}
                  >
                    {contestantPhoto(selected[player])
                      ? <img src={contestantPhoto(selected[player])} alt={selected[player].name}/>
                      : <span>{selected[player]?.name?.[0] || "?"}</span>}
                  </button>
                );
              })
            )}
          </div>

          <div className="ludo-controls">
            <div className={`ludo-dice ${rolling ? "rolling" : ""}`}>
              {dice ? <DiceIcon value={dice} /> : <Dice1 size={43} />}
            </div>

            {winner !== null ? (
              <button className="ludo-start-btn" onClick={startGame}>PLAY AGAIN</button>
            ) : isHumanTurn ? (
              dice === null ? (
                <button className="ludo-start-btn" onClick={rollDice} disabled={rolling}>
                  {rolling ? "ROLLING..." : "ROLL DICE 🎲"}
                </button>
              ) : moves.length ? (
                <p className="ludo-instruction">TAP A GLOWING TOKEN TO MOVE</p>
              ) : (
                <button className="ludo-start-btn" onClick={() => nextTurn(false)}>
                  NO LEGAL MOVE — PASS TURN
                </button>
              )
            ) : (
              <p className="ludo-instruction">🤖 COMPUTER IS PLAYING...</p>
            )}
          </div>

          <button className="ludo-change-btn" onClick={() => setStarted(false)}>
            CHANGE PLAYERS
          </button>
        </section>
      )}
    </main>
  );
}
