import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Crown, Flag, Trophy, Zap } from "lucide-react";
import "./HardRace.css";

const FEMALE_NAMES = [
  "aamrapalli", "arishfa", "karishma", "shravani",
  "ridhima", "jayshree"
];

const getRunnerImage = (contestant) => {
  const name = String(contestant.name || "").toLowerCase();
  return FEMALE_NAMES.some(n => name.includes(n))
    ? "/hard-race/female-running.gif"
    : "/hard-race/male-running.gif";
};

export default function HardRace({ roster = [], contestantPhoto, onBack }) {
  const [selected, setSelected] = useState(roster[0]?.id || "");
  const [phase, setPhase] = useState("select");
  const [countdown, setCountdown] = useState(3);
  const [progress, setProgress] = useState({});
  const [boost, setBoost] = useState(0);
  const [taps, setTaps] = useState(0);
  const [winner, setWinner] = useState(null);

  const progressRef = useRef({});
  const boostRef = useRef(0);

  useEffect(() => {
    if (phase !== "countdown") return;

    const timer = setInterval(() => {
      setCountdown(value => {
        if (value <= 1) {
          setPhase("racing");
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "racing") return;

    const timer = setInterval(() => {
      const next = { ...progressRef.current };

      roster.forEach(contestant => {
        const current = next[contestant.id] || 0;

        if (contestant.id === selected) {
          next[contestant.id] = Math.min(
            100,
            current + 0.65 + boostRef.current
          );
        } else {
          next[contestant.id] = Math.min(
            100,
            current + 1.45 + Math.random() * 0.70
          );
        }
      });

      progressRef.current = next;
      setProgress(next);

      boostRef.current *= 0.78;
      setBoost(boostRef.current);

      const finisher = roster.find(
        contestant => (next[contestant.id] || 0) >= 100
      );

      if (finisher) {
        setWinner(finisher);
        setPhase("finished");
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [phase, roster, selected]);

  function startRace() {
    if (!selected || roster.length < 2) return;

    const initial = {};
    roster.forEach(c => {
      initial[c.id] = 0;
    });

    progressRef.current = initial;
    boostRef.current = 0;

    setProgress(initial);
    setBoost(0);
    setTaps(0);
    setWinner(null);
    setCountdown(3);
    setPhase("countdown");
  }

  function tapToRun() {
    if (phase !== "racing") return;

    boostRef.current = Math.min(2.5, boostRef.current + 0.38);
    setBoost(boostRef.current);
    setTaps(value => value + 1);
  }

  function playAgain() {
    setPhase("select");
    setWinner(null);
    setBoost(0);
    setTaps(0);
  }

  const ranked = [...roster].sort(
    (a, b) => (progress[b.id] || 0) - (progress[a.id] || 0)
  );

  const selectedContestant = roster.find(c => c.id === selected);

  return (
    <main className="hard-race-page">
      <header className="hard-race-header">
        <button className="hard-race-back" onClick={onBack}>
          <ArrowLeft size={19} /> BACK
        </button>
        <div>
          <span>ULTIMATE CHALLENGE</span>
          <h1>60-SECOND HARD MODE</h1>
        </div>
        <Trophy size={29} />
      </header>

      {phase === "select" && (
        <section className="hard-select-screen">
          <div className="hard-intro">
            <Zap size={32} />
            <h2>CHOOSE YOUR RUNNER</h2>
            <p>Select your champion. Tap faster to make your runner faster!</p>
            <strong>60 SECONDS • ONE WINNER</strong>
          </div>

          <div className="hard-contestant-grid">
            {roster.map(c => (
              <button
                key={c.id}
                className={`hard-contestant ${selected === c.id ? "active" : ""}`}
                onClick={() => setSelected(c.id)}
              >
                <img src={contestantPhoto(c)} alt={c.name} />
                <strong>{c.name}</strong>
                {selected === c.id && <Crown size={18} />}
              </button>
            ))}
          </div>

          <button
            className="hard-start-button"
            disabled={!selected || roster.length < 2}
            onClick={startRace}
          >
            <Flag size={21} /> START 60-SECOND RACE
          </button>
          {roster.length < 2 && <p>Add at least two contestants to race.</p>}
        </section>
      )}

      {phase === "countdown" && (
        <section className="hard-countdown-screen">
          <p>ALL RUNNERS ARE READY</p>
          <strong>{countdown}</strong>
          <h2>GET READY TO RUN!</h2>
        </section>
      )}

      {(phase === "racing" || phase === "finished") && (
        <>
          <section className="hard-race-stats">
            <div><Flag /><strong>FINISH</strong><small>FIRST TO ARRIVE</small></div>
            <div><Zap /><strong>{taps}</strong><small>YOUR TAPS</small></div>
            <div><Flag /><strong>{roster.length}</strong><small>RUNNERS</small></div>
          </section>

          <section className="hard-stadium">
            <div className="hard-stadium-title">
              <span>🏟️ LIVE STADIUM RACE</span>
              <span>{phase === "racing" ? "● LIVE" : "RACE COMPLETE"}</span>
            </div>

            <div className="hard-track">
              <div className="hard-finish-line">FINISH</div>

              {ranked.map((c, index) => (
                <div className="hard-lane" key={c.id}>
                  <div className="hard-lane-label">
                    <span>{index + 1}</span>
                    <strong>{c.name}</strong>
                    {c.id === selected && <Crown size={15} />}
                  </div>

                  <div className="hard-running-track">
                    <div className="hard-track-stripes" />
                    <img
                      className="hard-runner-gif"
                      src={getRunnerImage(c)}
                      alt={`${c.name} running`}
                      style={{ left: `${Math.min(progress[c.id] || 0, 91)}%` }}
                    />
                  </div>
                  <div className="hard-progress-value">
                    {Math.floor(progress[c.id] || 0)}%
                  </div>
                </div>
              ))}
            </div>
          </section>

          {phase === "racing" && (
            <section className="hard-tap-area">
              <p>YOUR RUNNER: <strong>{selectedContestant?.name}</strong></p>
              <div className="hard-boost-meter">
                <div style={{ width: `${(boost / 2.5) * 100}%` }} />
              </div>
              <button className="hard-tap-button" onClick={tapToRun}>
                <Zap size={28} fill="currentColor" />
                TAP TO RUN!
              </button>
              <small>Keep tapping to increase your running speed!</small>
            </section>
          )}

          {phase === "finished" && winner && (
            <section className="hard-winner-panel">
              <div className="hard-confetti" aria-hidden="true">
                {Array.from({ length: 24 }, (_, i) => (
                  <i key={i} style={{ "--confetti-i": i }} />
                ))}
              </div>

              <div className="hard-champion-crown">
                <Trophy size={64} />
                <Crown size={30} />
              </div>

              <span className="hard-champion-label">🏆 GRAND CHAMPION 🏆</span>

              <div className="hard-winner-photo-wrap">
                <img
                  src={contestantPhoto(winner)}
                  alt={winner.name}
                  className="hard-winner-photo"
                />
              </div>

              <h2>{winner.name}</h2>
              <div className="hard-champion-ribbon">1st PLACE • FINISH LINE WINNER</div>
              <p>CONQUERED THE HARD MODE!</p>

              <button onClick={playAgain}>PLAY AGAIN</button>
              <button className="hard-winner-back" onClick={onBack}>BACK TO GAMES</button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
