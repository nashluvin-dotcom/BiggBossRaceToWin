import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, RotateCcw, Play, Trophy } from "lucide-react";
import "./ObstacleChallenge.css";

const COURSE = [
  { at: 8, lane: 0, type: "barrier" },
  { at: 15, lane: -1, type: "hammer" },
  { at: 22, lane: 1, type: "barrier" },
  { at: 29, lane: 0, type: "hammer" },
  { at: 36, lane: -1, type: "barrier" },
  { at: 43, lane: 1, type: "hammer" },
  { at: 50, lane: 0, type: "barrier" },
  { at: 57, lane: -1, type: "hammer" },
  { at: 64, lane: 1, type: "barrier" },
  { at: 71, lane: 0, type: "hammer" },
  { at: 78, lane: -1, type: "barrier" },
  { at: 85, lane: 1, type: "hammer" }
];

export default function ObstacleChallenge({ roster, contestantPhoto, onBack }) {
  const [phase, setPhase] = useState("select");
  const [selectedId, setSelectedId] = useState(roster[0]?.id || "");
  const [lane, setLane] = useState(0);
  const [distance, setDistance] = useState(0);
  const [seconds, setSeconds] = useState(90);
  const [jumping, setJumping] = useState(false);
  const [message, setMessage] = useState("REACH THE FINISH LINE!");
  const laneRef = useRef(0);
  const jumpRef = useRef(false);
  const jumpTimer = useRef(0);
  const distanceRef = useRef(0);
  const hitRef = useRef([]);
  const contestant = roster.find(c => c.id === selectedId) || roster[0];

  const startGame = () => {
    laneRef.current = 0;
    jumpRef.current = false;
    distanceRef.current = 0;
    hitRef.current = [];
    setLane(0);
    setDistance(0);
    setSeconds(90);
    setJumping(false);
    setMessage("RUN! AVOID THE OBSTACLES!");
    setPhase("playing");
  };

  const move = useCallback((direction) => {
    if (phase !== "playing") return;
    if (direction === "jump") {
      if (!jumpRef.current) {
        jumpRef.current = true;
        setJumping(true);
        setMessage("NICE JUMP!");
        jumpTimer.current = Date.now() + 750;
      }
      return;
    }
    const next = Math.max(-1, Math.min(1, laneRef.current + direction));
    laneRef.current = next;
    setLane(next);
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return undefined;

    const onKey = (event) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(event.key)) {
        event.preventDefault();
      }
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") move(-1);
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") move(1);
      if (event.key === "ArrowUp" || event.key === " ") move("jump");
    };

    window.addEventListener("keydown", onKey);
    const timer = setInterval(() => {
      if (Date.now() >= jumpTimer.current && jumpRef.current) {
        jumpRef.current = false;
        setJumping(false);
      }

      const next = distanceRef.current + 0.32;
      distanceRef.current = next;
      setDistance(next);

      if (next >= 90) {
        setPhase("won");
        setMessage("FINISH LINE REACHED!");
        return;
      }

      const obstacle = COURSE.find(item =>
        !hitRef.current.includes(item.at) &&
        next >= item.at && next < item.at + 0.32
      );

      if (obstacle) {
        hitRef.current.push(obstacle.at);
        if (laneRef.current === obstacle.lane &&
          !(obstacle.type === "barrier" && jumpRef.current)) {
          setMessage("YOU HIT AN OBSTACLE!");
          setPhase("failed");
        } else {
          setMessage("GREAT DODGE! KEEP RUNNING!");
        }
      }

      setSeconds(value => {
        if (value <= 1) {
          setPhase("timeout");
          return 0;
        }
        return value - 0.0356;
      });
    }, 100);

    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, move]);

  const progress = Math.min(100, (distance / 90) * 100);

  return (
    <main className="obstacle-game">
      <header className="obstacle-heading">
        <button className="obstacle-back" onClick={onBack}>
          <ArrowLeft /> BACK
        </button>
        <span>BIGG BOSS PREMIUM GAME</span>
        <h1>OBSTACLE CHALLENGE</h1>
        <p>RUN • JUMP • DODGE • SURVIVE</p>
      </header>

      {phase === "select" ? (
        <section className="obstacle-panel">
          <h2>CHOOSE YOUR CONTESTANT</h2>
          <div className="obstacle-roster">
            {roster.map(person => (
              <button
                key={person.id}
                className={`obstacle-person ${selectedId === person.id ? "selected" : ""}`}
                onClick={() => setSelectedId(person.id)}
              >
                <img src={contestantPhoto(person)} alt={person.name}
                  onError={e => { e.currentTarget.style.visibility = "hidden"; }} />
                <strong>{person.name}</strong>
              </button>
            ))}
          </div>
          <div className="obstacle-instructions">
            <strong>HOW TO PLAY</strong>
            <p>⬅ ➡ Change lanes</p>
            <p>⬆ JUMP over barriers</p>
            <p>🔨 Avoid swinging hammers by changing lanes</p>
            <p>🏁 Reach the finish before time runs out.</p>
          </div>
          <button className="obstacle-start" onClick={startGame}>
            <Play /> START CHALLENGE
          </button>
        </section>
      ) : (
        <>
          <section className="obstacle-status">
            <div className="obstacle-contestant">
              <img src={contestantPhoto(contestant)} alt={contestant?.name}
                onError={e => { e.currentTarget.style.visibility = "hidden"; }} />
              <strong>{contestant?.name}</strong>
            </div>
            <div><span>TIME</span><strong>{Math.ceil(seconds)}s</strong></div>
            <div><span>PROGRESS</span><strong>{Math.floor(progress)}%</strong></div>
          </section>

          <div className="obstacle-progress">
            <div style={{ width: `${progress}%` }} />
          </div>

          {phase === "playing" ? (
            <>
              <section className="obstacle-world">
                <div className="obstacle-sky">
                  <span className="obstacle-sign">FINISH</span>
                  <div className="obstacle-horizon" />
                </div>
                <div className="obstacle-track">
                  <div className="obstacle-lane-line left" />
                  <div className="obstacle-lane-line right" />
                  {COURSE.map(item => {
                    const remaining = item.at - distance;
                    if (remaining < 0 || remaining > 45) return null;
                    const y = 100 - (remaining / 45) * 100;
                    const scale = 0.35 + ((45 - remaining) / 45) * 0.8;
                    return (
                      <div
                        key={item.at}
                        className={`obstacle-object ${item.type}`}
                        style={{
                          left: `${50 + item.lane * 29}%`,
                          top: `${y}%`,
                          transform: `translate(-50%, -50%) scale(${scale})`
                        }}
                      >
                        {item.type === "barrier" ? "🚧" : "🔨"}
                      </div>
                    );
                  })}
                  <div className={`obstacle-runner ${jumping ? "jumping" : ""}`}
                    style={{ left: `${50 + lane * 29}%` }}>
                    <div className="runner-shadow" />
                    <img src={contestantPhoto(contestant)} alt={contestant?.name}
                      onError={e => { e.currentTarget.style.visibility = "hidden"; }} />
                    <span>{contestant?.name}</span>
                  </div>
                </div>
                <div className="obstacle-world-message">{message}</div>
              </section>

              <section className="obstacle-controls">
                <button onClick={() => move(-1)}>⬅<small>LEFT</small></button>
                <button className="jump-button" onClick={() => move("jump")}>⬆<small>JUMP</small></button>
                <button onClick={() => move(1)}>➡<small>RIGHT</small></button>
              </section>
              <p className="obstacle-hint">Change lanes to dodge hammers. Jump over barriers.</p>
            </>
          ) : (
            <section className="obstacle-result">
              <div className="obstacle-winner-photo">
                <img src={contestantPhoto(contestant)} alt={contestant?.name}
                  onError={e => { e.currentTarget.style.visibility = "hidden"; }} />
              </div>
              <h2>{phase === "won" ? "🏆 CHAMPION!" :
                phase === "failed" ? "💥 OBSTACLE HIT!" : "⏰ TIME UP!"}</h2>
              <p>{phase === "won"
                ? `${contestant?.name} conquered the obstacle course!`
                : `${contestant?.name} couldn't finish this race. Try again!`}</p>
              {phase === "won" && <Trophy size={42} color="#edbd4d" />}
              <button className="obstacle-start" onClick={startGame}>
                <RotateCcw /> PLAY AGAIN
              </button>
              <button className="obstacle-back-result" onClick={onBack}>BACK TO GAMES</button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
