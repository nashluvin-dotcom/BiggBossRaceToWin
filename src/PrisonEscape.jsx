import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, RotateCcw, Eye, DoorOpen } from "lucide-react";
import "./PrisonEscape.css";

const MAP = [
  "#############",
  "#P....#.....#",
  "###.#.#.###.#",
  "#...#...#...#",
  "#.#####.#.#.#",
  "#.....K.#.#.#",
  "#.###.###.#.#",
  "#...#.....#.#",
  "###.#####.#.#",
  "#...G...D...#",
  "#.#########.#",
  "#K....G....E#",
  "#############"
];

const DIRECTIONS = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 }
];

function buildLevel() {
  return MAP.map(row => row.split(""));
}

export default function PrisonEscape({ roster, contestantPhoto, onBack }) {
  const [phase, setPhase] = useState("select");
  const [selectedId, setSelectedId] = useState(roster[0]?.id || "");
  const [map, setMap] = useState(buildLevel);
  const [player, setPlayer] = useState({ x: 1, y: 1, dir: 1 });
  const [keys, setKeys] = useState(0);
  const [seconds, setSeconds] = useState(120);
  const [alert, setAlert] = useState(0);
  const [message, setMessage] = useState("FIND THE KEYS. AVOID THE GUARDS.");

  const contestant = roster.find(c => c.id === selectedId) || roster[0];

  const startGame = () => {
    setMap(buildLevel());
    setPlayer({ x: 1, y: 1, dir: 1 });
    setKeys(0);
    setSeconds(120);
    setAlert(0);
    setMessage("ESCAPE THE PRISON!");
    setPhase("playing");
  };

  const move = useCallback((action) => {
    if (phase !== "playing") return;

    if (action === "left") {
      setPlayer(p => ({ ...p, dir: (p.dir + 3) % 4 }));
      return;
    }

    if (action === "right") {
      setPlayer(p => ({ ...p, dir: (p.dir + 1) % 4 }));
      return;
    }

    const direction = DIRECTIONS[player.dir];
    const sign = action === "back" ? -1 : 1;
    const x = player.x + direction.x * sign;
    const y = player.y + direction.y * sign;
    const cell = map[y]?.[x];

    if (!cell || cell === "#") {
      setMessage("BLOCKED! FIND ANOTHER ROUTE.");
      return;
    }

    if (cell === "D" && keys < 2) {
      setMessage("SECURITY DOOR LOCKED! FIND BOTH KEYS.");
      return;
    }

    if (cell === "G") {
      setAlert(v => Math.min(v + 35, 100));
      setMessage("GUARD SPOTTED YOU! HIDE OR ESCAPE!");
      if (alert >= 65) {
        setPhase("caught");
        return;
      }
    } else {
      setMessage("MOVE QUIETLY. WATCH THE GUARDS.");
      setAlert(v => Math.max(0, v - 12));
    }

    if (cell === "K") {
      setKeys(v => v + 1);
      setMessage("KEY COLLECTED! KEEP MOVING.");
    }

    if (cell === "E") {
      if (keys >= 2) {
        setMessage("YOU ESCAPED THE PRISON!");
        setPhase("won");
        return;
      }
      setMessage("EXIT LOCKED! COLLECT BOTH KEYS.");
    }

    setMap(old => {
      const next = old.map(row => [...row]);
      if (cell === "K") next[y][x] = ".";
      if (cell === "D") next[y][x] = ".";
      return next;
    });

    setPlayer(p => ({ ...p, x, y }));
  }, [phase, player, map, keys, alert]);

  useEffect(() => {
    if (phase !== "playing") return;

    const timer = setInterval(() => {
      setSeconds(v => {
        if (v <= 1) {
          clearInterval(timer);
          setPhase("timeout");
          return 0;
        }
        return v - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return;

    const handleKey = e => {
      const controls = {
        ArrowUp: "forward",
        w: "forward",
        ArrowDown: "back",
        s: "back",
        ArrowLeft: "left",
        a: "left",
        ArrowRight: "right",
        d: "right"
      };

      if (controls[e.key]) {
        e.preventDefault();
        move(controls[e.key]);
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [phase, move]);

  const forward = DIRECTIONS[player.dir];
  const front = map[player.y + forward.y]?.[player.x + forward.x] || "#";

  return (
    <main className="prison-game">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft /> BACK TO GAMES
      </button>

      <header className="prison-heading">
        <span>🔒 PREMIUM SURVIVAL CHALLENGE</span>
        <h1>PRISON ESCAPE</h1>
        <p>One contestant. Two keys. One chance to escape.</p>
      </header>

      {phase === "select" ? (
        <section className="prison-panel">
          <h2>CHOOSE YOUR PRISONER</h2>
          <div className="prison-roster">
            {roster.map(person => (
              <button
                key={person.id}
                className={`prison-person ${selectedId === person.id ? "selected" : ""}`}
                onClick={() => setSelectedId(person.id)}
              >
                <img src={contestantPhoto(person)} alt={person.name}
                  onError={e => { e.currentTarget.style.visibility = "hidden"; }} />
                <strong>{person.name}</strong>
              </button>
            ))}
          </div>
          <button className="prison-start" onClick={startGame}>
            <DoorOpen /> ENTER THE PRISON
          </button>
        </section>
      ) : (
        <>
          <section className="prison-status">
            <div className="prison-prisoner-info">
              <img src={contestantPhoto(contestant)} alt={contestant?.name}
                onError={e => { e.currentTarget.style.visibility = "hidden"; }} />
              <div><span>PRISONER</span><strong>{contestant?.name}</strong></div>
            </div>
            <div><span>TIME</span><strong>{seconds}s</strong></div>
            <div><span>KEYS</span><strong>{keys}/2</strong></div>
          </section>

          <section className="prison-objective">
            <strong>🎯 YOUR MISSION</strong>
            <span>{keys < 2 ? `Find ${2 - keys} more ${2 - keys === 1 ? "key" : "keys"} to unlock the security door.` : "Both keys collected! Find the exit door and escape."}</span>
          </section>

          <section className="prison-scene">
            <div className="prison-ceiling" />
            <div className="prison-wall prison-wall-left" />
            <div className="prison-wall prison-wall-right" />
            <div className="prison-floor" />

            <div className="prison-distance">
              <div className="prison-bars" />
              <div className={`prison-object ${front === "D" ? "locked-door" : ""}`}>
                {front === "D" ? "🔒" : front === "G" ? "👮" : front === "K" ? "🔑" : front === "E" ? "🚪" : ""}
              </div>
            </div>

            <div className="prison-view-player">
              <img src={contestantPhoto(contestant)} alt={contestant?.name}
                onError={e => { e.currentTarget.style.display = "none"; }} />
            </div>

            <div className="prison-view-label">
              {front === "#" ? "WALL AHEAD" :
                front === "G" ? "GUARD AHEAD!" :
                  front === "K" ? "KEY AHEAD" :
                    front === "D" ? "SECURITY DOOR" :
                      front === "E" ? "EXIT AHEAD" : "CORRIDOR"}
            </div>

            <div className="prison-guard-light" />
          </section>

          <section className="prison-minimap-panel">
            <div className="prison-minimap-heading">🗺️ PRISON MAP <span>YOU ARE HERE</span></div>
            <div className="prison-minimap">
              {map.map((row, y) => row.map((cell, x) => {
                const isPlayer = player.x === x && player.y === y;
                const symbol = isPlayer ? "🟡" :
                  cell === "K" ? "🔑" :
                  cell === "G" ? "👮" :
                  cell === "D" ? "🔒" :
                  cell === "E" ? "🚪" : "";
                return <i key={`${x}-${y}`} className={cell === "#" ? "map-wall" : "map-cell"}>{symbol}</i>;
              }))}
            </div>
            <div className="prison-map-legend">🟡 YOU &nbsp; 🔑 KEY &nbsp; 👮 GUARD &nbsp; 🚪 EXIT</div>
          </section>

          <section className="prison-alert">
            <Eye size={17} />
            <span>GUARD ALERT</span>
            <div><i style={{ width: `${alert}%` }} /></div>
            <strong>{alert}%</strong>
          </section>

          <p className="prison-message">{message}</p>

          {phase === "playing" ? (
            <section className="prison-controls">
              <button type="button" className="prison-turn-left"
                onClick={() => move("left")}>
                ◀<small>TURN LEFT</small>
              </button>
              <button type="button" className="prison-forward"
                onClick={() => move("forward")}>
                ▲<small>FORWARD</small>
              </button>
              <button type="button" className="prison-turn-right"
                onClick={() => move("right")}>
                ▶<small>TURN RIGHT</small>
              </button>
              <button type="button" className="prison-backward"
                onClick={() => move("back")}>
                ▼<small>BACK</small>
              </button>
            </section>
          ) : (
            <section className="prison-result">
              <div className="prison-winner-photo">
                <img src={contestantPhoto(contestant)} alt={contestant?.name}
                  onError={e => { e.currentTarget.style.display = "none"; }} />
              </div>
              <h2>{phase === "won" ? "🏆 PRISON BREAK SUCCESS!" :
                phase === "caught" ? "🚨 CAUGHT BY THE GUARDS!" : "⏰ TIME'S UP!"}</h2>
              <p>{phase === "won" ? `${contestant?.name} escaped the prison!` :
                "The escape attempt failed. Try again!"}</p>
              <button className="prison-start" onClick={startGame}>
                <RotateCcw /> TRY AGAIN
              </button>
              <button className="prison-secondary" onClick={() => setPhase("select")}>
                CHANGE CONTESTANT
              </button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
