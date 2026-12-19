import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Shield, Zap, RotateCcw } from "lucide-react";
import "./BoxingBattle.css";

export default function BoxingBattle({ roster, contestantPhoto, onBack }) {
  const [phase, setPhase] = useState("select");
  const [selectedId, setSelectedId] = useState(roster[0]?.id || "");
  const [player, setPlayer] = useState(null);
  const [opponent, setOpponent] = useState(null);
  const [playerHealth, setPlayerHealth] = useState(100);
  const [cpuHealth, setCpuHealth] = useState(100);
  const [seconds, setSeconds] = useState(60);
  const [result, setResult] = useState("");
  const [message, setMessage] = useState("SELECT YOUR BOXER");
  const [blocking, setBlocking] = useState(false);
  const [dodging, setDodging] = useState(false);
  const [playerMove, setPlayerMove] = useState("");
  const [cpuMove, setCpuMove] = useState("");

  const playerHealthRef = useRef(100);
  const cpuHealthRef = useRef(100);
  const blockRef = useRef(false);
  const dodgeRef = useRef(false);
  const cooldownRef = useRef(false);
  const blockTimerRef = useRef(null);
  const dodgeTimerRef = useRef(null);
  const moveTimerRef = useRef(null);

  function startFight() {
    if (roster.length < 2) {
      setMessage("ADD AT LEAST TWO CONTESTANTS FIRST");
      return;
    }

    const chosen = roster.find(c => c.id === selectedId) || roster[0];
    const opponents = roster.filter(c => c.id !== chosen.id);
    const rival = opponents[Math.floor(Math.random() * opponents.length)];

    setPlayer(chosen);
    setOpponent(rival);
    playerHealthRef.current = 100;
    cpuHealthRef.current = 100;
    blockRef.current = false;
    dodgeRef.current = false;
    cooldownRef.current = false;
    setPlayerHealth(100);
    setCpuHealth(100);
    setSeconds(60);
    setResult("");
    setBlocking(false);
    setDodging(false);
    setPlayerMove("");
    setCpuMove("");
    setMessage("FIGHT! FIGHT! FIGHT!");
    setPhase("fight");
  }

  function finishFight(winner) {
    setResult(winner);
    setPhase("result");
    setMessage(winner === "WIN" ? "YOU KNOCKED OUT THE COMPUTER!" : "THE COMPUTER WINS!");
  }

  function damageOpponent(amount) {
    if (phase !== "fight") return;

    const next = Math.max(0, cpuHealthRef.current - amount);
    cpuHealthRef.current = next;
    setCpuHealth(next);
    setCpuMove("hit");
    setMessage(amount >= 15 ? "HEAVY PUNCH! DIRECT HIT!" : "NICE PUNCH!");

    if (moveTimerRef.current) clearTimeout(moveTimerRef.current);
    moveTimerRef.current = setTimeout(() => setCpuMove(""), 350);

    if (next <= 0) finishFight("WIN");
  }

  function punch() {
    if (phase !== "fight" || cooldownRef.current) return;

    cooldownRef.current = true;
    setPlayerMove("punch");
    damageOpponent(8);

    setTimeout(() => {
      cooldownRef.current = false;
      setPlayerMove("");
    }, 350);
  }

  function heavyPunch() {
    if (phase !== "fight" || cooldownRef.current) return;

    cooldownRef.current = true;
    setPlayerMove("heavy");
    damageOpponent(15);

    setTimeout(() => {
      cooldownRef.current = false;
      setPlayerMove("");
    }, 650);
  }

  function block() {
    if (phase !== "fight") return;

    blockRef.current = true;
    setBlocking(true);
    setMessage("GUARD UP! BLOCKING!");

    if (blockTimerRef.current) clearTimeout(blockTimerRef.current);
    blockTimerRef.current = setTimeout(() => {
      blockRef.current = false;
      setBlocking(false);
    }, 1100);
  }

  function dodge() {
    if (phase !== "fight") return;

    dodgeRef.current = true;
    setDodging(true);
    setMessage("DODGE!");

    if (dodgeTimerRef.current) clearTimeout(dodgeTimerRef.current);
    dodgeTimerRef.current = setTimeout(() => {
      dodgeRef.current = false;
      setDodging(false);
    }, 850);
  }

  // Match countdown.
  useEffect(() => {
    if (phase !== "fight") return;

    const timer = setInterval(() => {
      setSeconds(value => {
        if (value <= 1) {
          finishFight(
            playerHealthRef.current >= cpuHealthRef.current ? "WIN" : "LOSE"
          );
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase]);

  // Computer boxer AI.
  useEffect(() => {
    if (phase !== "fight") return;

    const ai = setInterval(() => {
      if (Math.random() < 0.25) {
        setCpuMove("block");
        setMessage("COMPUTER IS GUARDING!");
        setTimeout(() => setCpuMove(""), 450);
        return;
      }

      const heavy = Math.random() < 0.45;
      const damage = heavy ? 19 : 10;

      setCpuMove(heavy ? "heavy" : "punch");

      if (dodgeRef.current) {
        setMessage("PERFECT DODGE! COMPUTER MISSED!");
      } else {
        const actualDamage = blockRef.current
          ? Math.max(1, Math.floor(damage * 0.2))
          : damage;

        const next = Math.max(0, playerHealthRef.current - actualDamage);
        playerHealthRef.current = next;
        setPlayerHealth(next);
        setMessage(
          blockRef.current
            ? "BLOCKED! MINIMUM DAMAGE!"
            : heavy
              ? "COMPUTER HEAVY PUNCH!"
              : "COMPUTER PUNCHED YOU!"
        );

        if (next <= 0) finishFight("LOSE");
      }

      setTimeout(() => setCpuMove(""), 400);
    }, 850);

    return () => clearInterval(ai);
  }, [phase]);

  useEffect(() => {
    return () => {
      clearTimeout(blockTimerRef.current);
      clearTimeout(dodgeTimerRef.current);
      clearTimeout(moveTimerRef.current);
    };
  }, []);

  const healthWidth = value => `${Math.max(0, value)}%`;

  return (
    <main className="container boxing-screen">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft /> BACK TO GAMES
      </button>

      <section className="boxing-heading">
        <div className="hero-label">🥊 PREMIUM PLAYER VS COMPUTER</div>
        <h1>BOXING <span>BATTLE</span></h1>
        <p>ENTER THE RING. FIGHT FOR THE CHAMPION TITLE.</p>
      </section>

      {phase === "select" ? (
        <section className="panel boxing-select">
          <h2>CHOOSE YOUR BOXER</h2>
          <p>Your computer opponent will be selected randomly.</p>

          <div className="boxing-select-grid">
            {roster.map(person => (
              <button
                type="button"
                key={person.id}
                className={`boxing-select-card ${selectedId === person.id ? "chosen" : ""}`}
                onClick={() => setSelectedId(person.id)}
              >
                <img src={contestantPhoto(person)} alt={person.name} />
                <strong>{person.name}</strong>
                <span>{selectedId === person.id ? "SELECTED" : "CHOOSE"}</span>
              </button>
            ))}
          </div>

          <button
            className="boxing-start"
            onClick={startFight}
            disabled={roster.length < 2}
          >
            🥊 START BOXING MATCH
          </button>

          {roster.length < 2 && (
            <p className="boxing-warning">Add at least two contestants to start.</p>
          )}
        </section>
      ) : (
        <>
          <section className="boxing-scoreboard">
            <div className="boxing-fighter-info">
              <div>
                <span>YOU</span>
                <strong>{player?.name}</strong>
              </div>
              <img src={contestantPhoto(player)} alt={player?.name} />
            </div>

            <div className="boxing-clock">
              <small>ROUND 1</small>
              <strong>{`00:${String(seconds).padStart(2, "0")}`}</strong>
              <span>VS</span>
            </div>

            <div className="boxing-fighter-info computer">
              <img src={contestantPhoto(opponent)} alt={opponent?.name} />
              <div>
                <span>COMPUTER</span>
                <strong>{opponent?.name}</strong>
              </div>
            </div>
          </section>

          <section className="boxing-health-panel">
            <div className="boxing-health">
              <div><span>{player?.name}</span><strong>{playerHealth}%</strong></div>
              <div className="boxing-health-track">
                <div className="boxing-health-fill player-health" style={{ width: healthWidth(playerHealth) }} />
              </div>
            </div>
            <div className="boxing-health">
              <div><span>{opponent?.name}</span><strong>{cpuHealth}%</strong></div>
              <div className="boxing-health-track">
                <div className="boxing-health-fill cpu-health" style={{ width: healthWidth(cpuHealth) }} />
              </div>
            </div>
          </section>

          <section className="boxing-ring">
            <div className="boxing-rope rope-one" />
            <div className="boxing-rope rope-two" />
            <div className="boxing-rope rope-three" />

            <div className={`boxing-character player-character ${playerMove} ${blocking ? "guarding" : ""} ${dodging ? "dodging" : ""}`}>
              <img src={contestantPhoto(player)} alt={player?.name} />
              <span>🥊</span>
              <strong>{player?.name}</strong>
            </div>

            <div className="boxing-vs">VS</div>

            <div className={`boxing-character cpu-character ${cpuMove}`}>
              <img src={contestantPhoto(opponent)} alt={opponent?.name} />
              <span>🥊</span>
              <strong>{opponent?.name}</strong>
            </div>

            {phase === "result" && (
              <div className="boxing-result-overlay">
                <div className="boxing-result-card">
                  <div className="boxing-trophy">🏆</div>
                  <h2>{result === "WIN" ? "YOU WIN!" : "COMPUTER WINS!"}</h2>
                  <p>{result === "WIN" ? "CHAMPION OF THE RING!" : "BETTER LUCK NEXT TIME!"}</p>
                  <button className="boxing-start" onClick={startFight}>
                    <RotateCcw size={18} /> REMATCH
                  </button>
                  <button className="back-btn" onClick={onBack}>
                    <ArrowLeft /> BACK TO GAMES
                  </button>
                </div>
              </div>
            )}
          </section>

          <div className="boxing-commentary">{message}</div>

          {phase === "fight" && (
            <section className="boxing-controls">
              <button className="boxing-control punch-control" onClick={punch}>
                🥊<strong>PUNCH</strong><small>QUICK HIT</small>
              </button>
              <button className="boxing-control heavy-control" onClick={heavyPunch}>
                💥<strong>HEAVY</strong><small>BIG DAMAGE</small>
              </button>
              <button className={`boxing-control block-control ${blocking ? "active" : ""}`} onClick={block}>
                <Shield /><strong>BLOCK</strong><small>DEFEND</small>
              </button>
              <button className={`boxing-control dodge-control ${dodging ? "active" : ""}`} onClick={dodge}>
                <Zap /><strong>DODGE</strong><small>AVOID HIT</small>
              </button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
