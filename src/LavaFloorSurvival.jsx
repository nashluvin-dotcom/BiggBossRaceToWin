import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Trophy, Play, RotateCcw } from "lucide-react";
import "./LavaFloorSurvival.css";

const COLS = 8;
const ROWS = 4;
const TOTAL = COLS * ROWS;

function randomHazards() {
  const safeBoxes = new Set();
  while (safeBoxes.size < Math.ceil(TOTAL * 0.25)) {
    safeBoxes.add(Math.floor(Math.random() * TOTAL));
  }
  return Array.from({ length: TOTAL }, (_, i) => i)
    .filter(index => !safeBoxes.has(index));
}

export default function LavaFloorSurvival({ roster, contestantPhoto, onBack }) {
  const [phase, setPhase] = useState("select");
  const [selectedId, setSelectedId] = useState(roster[0]?.id || "");
  const [fighters, setFighters] = useState([]);
  const [hazards, setHazards] = useState([]);
  const [countdown, setCountdown] = useState(3);
  const [round, setRound] = useState(1);
  const [message, setMessage] = useState("CHOOSE YOUR SURVIVOR");
  const [result, setResult] = useState("");

  const fightersRef = useRef([]);
  const hazardsRef = useRef([]);
  const countdownRef = useRef(3);
  const phaseRef = useRef("select");

  function changePhase(value) {
    phaseRef.current = value;
    setPhase(value);
  }

  function updateFighters(updater) {
    setFighters(previous => {
      const next = updater(previous);
      fightersRef.current = next;
      return next;
    });
  }

  function startGame() {
    if (roster.length < 2) {
      setMessage("ADD AT LEAST TWO CONTESTANTS");
      return;
    }

    const chosen = roster.find(c => c.id === selectedId) || roster[0];

    const starting = roster.map((person, i) => ({
      id: person.id,
      name: person.name,
      photo: contestantPhoto(person),
      x: i % COLS,
      y: Math.floor(i / COLS),
      alive: true,
      isPlayer: person.id === chosen.id
    }));

    fightersRef.current = starting;
    hazardsRef.current = [];
    countdownRef.current = 3;

    setFighters(starting);
    setHazards([]);
    setCountdown(3);
    setRound(1);
    setResult("");
    setMessage("GET READY! FIND A SAFE BOX!");
    changePhase("playing");
  }

  function movePlayer(dx, dy) {
    if (phaseRef.current !== "playing" || countdownRef.current <= 0) return;

    updateFighters(previous => previous.map(f => {
      if (!f.isPlayer || !f.alive) return f;

      const x = Math.max(0, Math.min(COLS - 1, f.x + dx));
      const y = Math.max(0, Math.min(ROWS - 1, f.y + dy));

      if (x === f.x && y === f.y) return f;

      // A warning box is dangerous, but it is still possible to leave it.
      return { ...f, x, y };
    }));

    setMessage("MOVE TO A SAFE BOX!");
  }

  // Each round: mark 2–3 random boxes and give everyone three seconds.
  useEffect(() => {
    if (phase !== "playing") return;

    const dangerous = randomHazards();

    hazardsRef.current = dangerous;
    countdownRef.current = 3;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHazards(dangerous);
    setCountdown(3);
    setMessage(`ROUND ${round}: ESCAPE THE LAVA!`);

    const clock = setInterval(() => {
      countdownRef.current = Math.max(0, countdownRef.current - 1);
      setCountdown(countdownRef.current);
    }, 1000);

    const resolution = setTimeout(() => {
      clearInterval(clock);
      countdownRef.current = 0;
      setCountdown(0);
      setMessage("🔥 LAVA ERUPTION! 🔥");

      const dangerousNow = hazardsRef.current;

      updateFighters(previous =>
        previous.map(f => {
          const tile = f.y * COLS + f.x;
          return f.alive && dangerousNow.includes(tile)
            ? { ...f, alive: false }
            : f;
        })
      );

      const survivors = fightersRef.current.filter(f => {
        const tile = f.y * COLS + f.x;
        return f.alive && !dangerousNow.includes(tile);
      });

      const playerAlive = survivors.some(f => f.isPlayer);

      if (!playerAlive) {
        setResult("LOSE");
        setMessage("YOU WERE CAUGHT BY THE LAVA!");
        changePhase("result");
      } else if (survivors.length === 1) {
        setResult("WIN");
        setMessage("LAST SURVIVOR! CHAMPION!");
        changePhase("result");
      } else {
        setMessage(`${survivors.length} SURVIVORS! NEXT ROUND!`);
        setTimeout(() => {
          if (phaseRef.current === "playing") {
            setRound(value => value + 1);
          }
        }, 1100);
      }
    }, 3000);

    return () => {
      clearInterval(clock);
      clearTimeout(resolution);
    };
  }, [phase, round]);

  // Computer AI: actively finds and moves towards safe boxes.
  useEffect(() => {
    if (phase !== "playing" || countdown <= 0) return;

    const ai = setInterval(() => {
      const danger = hazardsRef.current;

      updateFighters(previous => previous.map(f => {
        if (!f.alive || f.isPlayer) return f;

        const current = f.y * COLS + f.x;

        // Already safe? Sometimes reposition to another safe box.
        const safeTiles = Array.from({ length: TOTAL }, (_, i) => i)
          .filter(i => !danger.includes(i));

        if (!danger.includes(current) && Math.random() < 0.35) {
          return f;
        }

        if (!safeTiles.length) return f;

        // Choose the nearest safe destination.
        safeTiles.sort((a, b) => {
          const ax = a % COLS;
          const ay = Math.floor(a / COLS);
          const bx = b % COLS;
          const by = Math.floor(b / COLS);

          const da = Math.abs(ax - f.x) + Math.abs(ay - f.y);
          const db = Math.abs(bx - f.x) + Math.abs(by - f.y);

          return da - db;
        });

        const target = safeTiles[0];
        const tx = target % COLS;
        const ty = Math.floor(target / COLS);

        const options = [
          { x: f.x + Math.sign(tx - f.x), y: f.y },
          { x: f.x, y: f.y + Math.sign(ty - f.y) }
        ].filter(p =>
          p.x >= 0 && p.x < COLS &&
          p.y >= 0 && p.y < ROWS &&
          (p.x !== f.x || p.y !== f.y) &&
          !danger.includes(p.y * COLS + p.x)
        );

        if (!options.length) {
          // Find another safe adjacent box if the direct path is blocked.
          const alternatives = [
            { x: f.x - 1, y: f.y },
            { x: f.x + 1, y: f.y },
            { x: f.x, y: f.y - 1 },
            { x: f.x, y: f.y + 1 }
          ].filter(p =>
            p.x >= 0 && p.x < COLS &&
            p.y >= 0 && p.y < ROWS &&
            !danger.includes(p.y * COLS + p.x)
          );

          if (!alternatives.length) return f;

          const next = alternatives[Math.floor(Math.random() * alternatives.length)];
          return { ...f, ...next };
        }

        const next = options[0];
        return { ...f, ...next };
      }));
    }, 450);

    return () => clearInterval(ai);
  }, [phase, countdown]);

  const aliveCount = fighters.filter(f => f.alive).length;

  return (
    <main className="container lava-screen">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft /> BACK TO GAMES
      </button>

      <header className="lava-heading">
        <div className="hero-label">🌋 PREMIUM SURVIVAL CHALLENGE</div>
        <h1>LAVA FLOOR <span>SURVIVAL</span></h1>
        <p>FIND A SAFE BOX BEFORE THE LAVA ERUPTS!</p>
      </header>

      {phase === "select" ? (
        <section className="panel lava-select">
          <h2>CHOOSE YOUR SURVIVOR</h2>
          <p>Computer contestants will move automatically.</p>

          <div className="lava-select-grid">
            {roster.map(person => (
              <button
                key={person.id}
                className={`lava-select-card ${selectedId === person.id ? "chosen" : ""}`}
                onClick={() => setSelectedId(person.id)}
              >
                <img src={contestantPhoto(person)} alt={person.name} />
                <strong>{person.name}</strong>
                <span>{selectedId === person.id ? "SELECTED" : "SELECT"}</span>
              </button>
            ))}
          </div>

          <button className="lava-start" onClick={startGame} disabled={roster.length < 2}>
            <Play /> ENTER THE ARENA
          </button>
        </section>
      ) : (
        <>
          <section className="lava-status">
            <div><small>ROUND</small><strong>{round}</strong></div>
            <div><small>ALIVE</small><strong>{aliveCount}</strong></div>
            <div className="lava-countdown">
              <small>LAVA IN</small>
              <strong>{countdown > 0 ? `${countdown}s` : "🔥"}</strong>
            </div>
          </section>

          <div className="lava-message">{message}</div>

          <section className="lava-arena">
            <div className="lava-warning">
              {countdown > 0
                ? `⚠️ ${hazards.length} DANGER BOXES — FIND SAFETY!`
                : "🔥 LAVA ERUPTION! 🔥"}
            </div>

            <div className="lava-grid">
              {Array.from({ length: TOTAL }, (_, index) => {
                const x = index % COLS;
                const y = Math.floor(index / COLS);
                const dangerous = hazards.includes(index);
                const occupants = fighters.filter(f =>
                  f.alive && f.x === x && f.y === y
                );

                return (
                  <div
                    key={index}
                    className={`lava-platform ${dangerous ? "lava-warning-tile" : ""} ${dangerous && countdown === 0 ? "lava-erupted" : ""}`}
                  >
                    {dangerous && countdown > 0 && (
                      <span className="lava-tile-count">{countdown}</span>
                    )}

                    {dangerous && countdown === 0 && (
                      <span className="lava-tile-fire">🔥</span>
                    )}

                    {occupants.map(f => (
                      <div
                        key={f.id}
                        className={`lava-character ${f.isPlayer ? "human" : "computer"}`}
                      >
                        <img src={f.photo} alt={f.name} />
                        <span>{f.isPlayer ? "YOU" : f.name}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>

            <div className="lava-pit">🔥 VOLCANIC ARENA 🔥</div>
          </section>

          {phase === "playing" && (
            <section className="lava-controls">
              <button onClick={() => movePlayer(-1, 0)}>◀ LEFT</button>
              <button onClick={() => movePlayer(0, -1)}>⬆ UP</button>
              <button onClick={() => movePlayer(0, 1)}>⬇ DOWN</button>
              <button onClick={() => movePlayer(1, 0)}>RIGHT ▶</button>
            </section>
          )}

          {phase === "result" && (
            <section className="lava-result">
              <div className="lava-trophy"><Trophy size={65} /></div>
              <h2>{result === "WIN" ? "SURVIVAL CHAMPION!" : "ELIMINATED!"}</h2>
              <p>{result === "WIN"
                ? "You survived every danger box!"
                : "The lava caught you. Try again!"}</p>
              <button className="lava-start" onClick={startGame}>
                <RotateCcw /> PLAY AGAIN
              </button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
