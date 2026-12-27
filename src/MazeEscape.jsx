import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import "./MazeEscape.css";

const SIZE = 11;

function createMaze() {
  const cells = Array.from({ length: SIZE * SIZE }, () => ({
    walls: [true, true, true, true],
    visited: false
  }));

  const directions = [
    [-1, 0, 0, 2],
    [0, 1, 1, 3],
    [1, 0, 2, 0],
    [0, -1, 3, 1]
  ];

  const stack = [0];
  cells[0].visited = true;

  while (stack.length) {
    const current = stack[stack.length - 1];
    const x = current % SIZE;
    const y = Math.floor(current / SIZE);

    const options = directions
      .map(([dy, dx, wall, opposite]) => ({
        next: (y + dy) * SIZE + x + dx,
        wall,
        opposite,
        valid: x + dx >= 0 && x + dx < SIZE &&
          y + dy >= 0 && y + dy < SIZE
      }))
      .filter(d => d.valid && !cells[d.next].visited);

    if (!options.length) {
      stack.pop();
      continue;
    }

    const choice = options[Math.floor(Math.random() * options.length)];
    cells[current].walls[choice.wall] = false;
    cells[choice.next].walls[choice.opposite] = false;
    cells[choice.next].visited = true;
    stack.push(choice.next);
  }

  cells[0].walls[3] = false;
  cells[SIZE * SIZE - 1].walls[1] = false;

  return cells;
}

export default function MazeEscape({ roster, contestantPhoto, onBack }) {
  const [phase, setPhase] = useState("select");
  const [selectedId, setSelectedId] = useState(roster[0]?.id || "");
  const [maze, setMaze] = useState([]);
  const [position, setPosition] = useState(0);
  const [seconds, setSeconds] = useState(60);
  const [moves, setMoves] = useState(0);
  const [message, setMessage] = useState("FIND YOUR WAY OUT!");

  const contestant = roster.find(c => c.id === selectedId) || roster[0];

  function startGame() {
    setMaze(createMaze());
    setPosition(0);
    setSeconds(60);
    setMoves(0);
    setMessage("ESCAPE BEFORE TIME RUNS OUT!");
    setPhase("playing");
  }

  const move = useCallback((dx, dy) => {
    if (phase !== "playing" || !maze.length) return;

    const x = position % SIZE;
    const y = Math.floor(position / SIZE);
    const nextX = x + dx;
    const nextY = y + dy;

    if (nextX < 0 || nextX >= SIZE || nextY < 0 || nextY >= SIZE) return;

    const direction = dy === -1 ? 0 : dx === 1 ? 1 : dy === 1 ? 2 : 3;

    if (maze[position].walls[direction]) {
      setMessage("BLOCKED! TRY ANOTHER PATH!");
      return;
    }

    const next = nextY * SIZE + nextX;
    setPosition(next);
    setMoves(v => v + 1);

    if (next === SIZE * SIZE - 1) {
      setMessage("MAZE ESCAPED!");
      setPhase("won");
    }
  }, [phase, maze, position]);

  useEffect(() => {
    if (phase !== "playing") return;

    const timer = setInterval(() => {
      setSeconds(value => {
        if (value <= 1) {
          clearInterval(timer);
          setPhase("lost");
          setMessage("TIME'S UP! TRY AGAIN!");
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return;

    function handleKey(e) {
      const keys = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        d: [1, 0]
      };

      if (keys[e.key]) {
        e.preventDefault();
        move(...keys[e.key]);
      }
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [phase, move]);

  return (
    <main className="maze-game">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft /> BACK TO GAMES
      </button>

      <header className="maze-heading">
        <span>🧩 PREMIUM BRAIN CHALLENGE</span>
        <h1>MAZE ESCAPE</h1>
        <p>Can you find the way out?</p>
      </header>

      {phase === "select" ? (
        <section className="maze-panel">
          <h2>CHOOSE YOUR CONTESTANT</h2>
          <div className="maze-roster">
            {roster.map(person => (
              <button
                key={person.id}
                className={`maze-person ${selectedId === person.id ? "selected" : ""}`}
                onClick={() => setSelectedId(person.id)}
              >
                <img src={contestantPhoto(person)} alt={person.name}
                  onError={e => { e.currentTarget.style.visibility = "hidden"; }} />
                <strong>{person.name}</strong>
              </button>
            ))}
          </div>
          <button className="maze-start" onClick={startGame}>
            START MAZE CHALLENGE
          </button>
        </section>
      ) : (
        <>
          <section className="maze-status">
            <div>
              <span>CONTESTANT</span>
              <strong>{contestant?.name}</strong>
            </div>
            <div>
              <span>TIME LEFT</span>
              <strong className={seconds <= 15 ? "maze-danger" : ""}>
                {seconds}s
              </strong>
            </div>
            <div>
              <span>MOVES</span>
              <strong>{moves}</strong>
            </div>
          </section>

          <section className="maze-board">
            {maze.map((cell, index) => {
              const player = index === position;
              const exit = index === SIZE * SIZE - 1;

              return (
                <div
                  key={index}
                  className={`maze-cell ${player ? "maze-player" : ""} ${exit ? "maze-exit" : ""}`}
                  style={{
                    borderTop: cell.walls[0] ? "2px solid #f2c14e" : "2px solid transparent",
                    borderRight: cell.walls[1] ? "2px solid #f2c14e" : "2px solid transparent",
                    borderBottom: cell.walls[2] ? "2px solid #f2c14e" : "2px solid transparent",
                    borderLeft: cell.walls[3] ? "2px solid #f2c14e" : "2px solid transparent"
                  }}
                >
                  {player ? (
                    <img src={contestantPhoto(contestant)} alt="Player"
                      onError={e => { e.currentTarget.style.display = "none"; }} />
                  ) : exit ? "🏁" : ""}
                </div>
              );
            })}
          </section>

          <p className="maze-message">{message}</p>

          {phase === "playing" ? (
            <div className="maze-controls">
              <button onClick={() => move(0, -1)}>▲</button>
              <div>
                <button onClick={() => move(-1, 0)}>◀</button>
                <button onClick={() => move(0, 1)}>▼</button>
                <button onClick={() => move(1, 0)}>▶</button>
              </div>
              <small>USE ARROWS OR KEYBOARD TO MOVE</small>
            </div>
          ) : (
            <section className="maze-result">
              <div className="maze-winner-photo">
                <img src={contestantPhoto(contestant)} alt={contestant?.name}
                  onError={e => { e.currentTarget.style.display = "none"; }} />
              </div>
              <h2>{phase === "won" ? "🏆 MAZE CHAMPION!" : "TIME'S UP!"}</h2>
              <p>{phase === "won"
                ? `${contestant?.name} escaped in ${moves} moves!`
                : `${contestant?.name} couldn't escape this time.`}</p>
              <button className="maze-start" onClick={() => {
                setPhase("select");
                setSelectedId(contestant?.id || "");
              }}>
                <RotateCcw size={18} /> PLAY AGAIN
              </button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
