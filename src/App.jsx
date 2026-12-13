import React, { useEffect, useState } from "react";
import {
  Trophy, Users, Gamepad2, Crown, Play, ArrowLeft,
  Zap, CheckCircle2, Timer, Flag, Wifi, Target
} from "lucide-react";
import "./App.css";

const ROSTER = [
  { id: "qazi", name: "Qazi", photo: "/contestants/Qazi.jpg" },
  { id: "scout", name: "Scout", photo: "/contestants/Scout.jpg" },
  { id: "yung", name: "Yung", photo: "/contestants/Yung.jpg" },
  { id: "aamrapalli", name: "Aamrapalli", photo: "/contestants/Aamrapalli.jpg" },
  { id: "arishfa", name: "Arishfa", photo: "/contestants/Arishfa.jpg" },
  { id: "gullu", name: "Gullu", photo: "/contestants/Gullu.jpg" }
];

const INITIAL_PROGRESS = () =>
  Object.fromEntries(ROSTER.map(c => [c.id, 0]));

const makeTarget = () => ({
  x: 8 + Math.random() * 78,
  y: 8 + Math.random() * 68,
  id: Math.random()
});

export default function App() {
  const [competition, setCompetition] = useState("BIGG BOSS");
  const [screen, setScreen] = useState("dashboard");
  const [selected, setSelected] = useState("qazi");
  const [progress, setProgress] = useState(INITIAL_PROGRESS);
  const [phase, setPhase] = useState("joining");
  const [winner, setWinner] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [votes, setVotes] = useState(0);
  const [joiningSeconds, setJoiningSeconds] = useState(10);
  const [countdown, setCountdown] = useState(5);
  const [target, setTarget] = useState(null);
  const [eventText, setEventText] = useState("GET READY FOR THE RACE!");

  const selectedContestant = ROSTER.find(c => c.id === selected);
  const rivals = ROSTER.filter(c => c.id !== selected);
  const joinedCount = Math.min(5, Math.ceil((10 - joiningSeconds) / 2));

  function createRace() {
    if (!selected) {
      alert("Please select your favourite contestant!");
      return;
    }

    setProgress(INITIAL_PROGRESS());
    setWinner(null);
    setSeconds(0);
    setVotes(0);
    setJoiningSeconds(10);
    setCountdown(5);
    setTarget(null);
    setPhase("joining");
    setEventText("WAITING FOR OTHER PLAYERS...");
    setScreen("arena");
  }

  // 10-second simulated player joining lobby.
  useEffect(() => {
    if (screen !== "arena" || phase !== "joining") return;

    const timer = setInterval(() => {
      setJoiningSeconds(value => {
        if (value <= 1) {
          setPhase("countdown");
          setCountdown(5);
          setEventText("ALL RACERS HAVE JOINED!");
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [screen, phase]);

  // Automatic 5-4-3-2-1 race countdown.
  useEffect(() => {
    if (phase !== "countdown") return;

    const timer = setInterval(() => {
      setCountdown(value => {
        if (value <= 1) {
          setPhase("racing");
          setSeconds(0);
          setEventText("GO! THE RACE HAS STARTED!");
          setTarget(makeTarget());
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase]);

  // Computer-controlled opponents race automatically.
  useEffect(() => {
    if (phase !== "racing" || winner) return;

    const timer = setInterval(() => {
      setSeconds(s => s + 1);

      setProgress(old => {
        const next = { ...old };
        let winningContestant = null;

        ROSTER.forEach(contestant => {
          if (contestant.id === selected || next[contestant.id] >= 100) {
            return;
          }

          let movement = 1.8 + Math.random() * 0.7;
          const chance = Math.random();

          if (chance < 0.07) {
            movement += 1.8;
            setEventText(`${contestant.name} GOT A HUGE SPEED BOOST! ⚡`);
          } else if (chance > 0.96) {
            movement *= 0.45;
            setEventText(`${contestant.name} SLOWED DOWN!`);
          } else if (chance > 0.88) {
            movement += 1.2;
            setEventText(`${contestant.name} IS MAKING A COMEBACK!`);
          }

          next[contestant.id] = Math.min(
            100,
            next[contestant.id] + movement
          );

          if (next[contestant.id] >= 100 && !winningContestant) {
            winningContestant = contestant;
          }
        });

        if (winningContestant) {
          setWinner(winningContestant);
          setPhase("finished");
          setTarget(null);
          setEventText(`${winningContestant.name} WINS THE RACE!`);
        }

        return next;
      });
    }, 900);

    return () => clearInterval(timer);
  }, [phase, winner, selected]);

  // The tap target keeps appearing at different positions.
  useEffect(() => {
    if (phase !== "racing" || winner) return;

    setTarget(makeTarget());

    const timer = setInterval(() => {
      setTarget(current => current || makeTarget());
    }, 1500);

    return () => clearInterval(timer);
  }, [phase, winner]);

  function hitTarget() {
    if (phase !== "racing" || winner || !target) return;

    setVotes(v => v + 1);
    setEventText("PERFECT TAP! YOUR CHAMPION MOVED FORWARD! ⚡");
    setTarget(makeTarget());

    setProgress(old => {
      const next = { ...old };
      next[selected] = Math.min(100, (next[selected] || 0) + 2.2);

      if (next[selected] >= 100) {
        const champ = selectedContestant;
        setWinner(champ);
        setPhase("finished");
        setTarget(null);
        setEventText(`${champ.name} WINS THE RACE!`);
      }

      return next;
    });
  }

  function backToDashboard() {
    setPhase("finished");
    setWinner(null);
    setTarget(null);
    setScreen("dashboard");
  }

  function playAgain() {
    setProgress(INITIAL_PROGRESS());
    setWinner(null);
    setSeconds(0);
    setVotes(0);
    setJoiningSeconds(10);
    setCountdown(5);
    setTarget(null);
    setPhase("joining");
    setEventText("WAITING FOR OTHER PLAYERS...");
  }

  const sortedContestants = [...ROSTER].sort(
    (a, b) => (progress[b.id] || 0) - (progress[a.id] || 0)
  );

  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon"><Trophy /></div>
          <div>
            <h2>RACE TO WIN</h2>
            <small>ULTIMATE COMPETITION ARENA</small>
          </div>
        </div>
        <span className="admin">ADMIN</span>
      </header>

      {screen === "dashboard" ? (
        <main className="container">
          <section className="hero">
            <div className="hero-label">
              <Crown size={15} /> THE ULTIMATE SHOWDOWN
            </div>
            <h1>CHOOSE YOUR<br /><span>CHAMPION</span></h1>
            <p>Select your favourite contestant and challenge all five rivals!</p>
            <div className="hero-trophy"><Trophy size={90} /></div>
          </section>

          <section className="panel">
            <div className="section-title">
              <Gamepad2 />
              <div>
                <h3>CREATE YOUR RACE</h3>
                <small>SET UP YOUR COMPETITION</small>
              </div>
            </div>

            <label>COMPETITION NAME</label>
            <input
              value={competition}
              onChange={e => setCompetition(e.target.value)}
              placeholder="Enter competition name"
            />
          </section>

          <section className="panel">
            <div className="section-title">
              <Users />
              <div>
                <h3>CONTESTANT GALLERY</h3>
                <small>6 CONTESTANTS • SELECT ONE CHAMPION</small>
              </div>
            </div>

            <div className="select-grid">
              {ROSTER.map((c, i) => (
                <button
                  key={c.id}
                  className={selected === c.id ? "select-card active" : "select-card"}
                  onClick={() => setSelected(c.id)}
                >
                  <img src={c.photo} alt={c.name} />
                  <strong>{c.name}</strong>
                  {selected === c.id && <Crown color="#efc45d" />}
                  <small>{selected === c.id ? "YOUR CHAMPION" : `CONTESTANT 0${i + 1}`}</small>
                </button>
              ))}
            </div>

            <div className="selected-message">
              <CheckCircle2 />
              <span>
                {selectedContestant?.name} selected!
                All other 5 contestants will automatically join the race.
              </span>
            </div>
          </section>

          <button
            className="create-btn"
            disabled={!competition.trim() || !selected}
            onClick={createRace}
          >
            <Play fill="currentColor" /> CREATE RACE ARENA
          </button>

          <footer>RACE TO WIN © 2026 • PLAY TO BECOME CHAMPION</footer>
        </main>
      ) : (
        <main className="container arena">
          <button className="back-btn" onClick={backToDashboard}>
            <ArrowLeft /> BACK TO GALLERY
          </button>

          <section className="arena-title">
            <div className="hero-label">
              <Zap size={15} /> LIVE COMPETITION
            </div>
            <h1>{competition}</h1>
            <h2>RACE TO WIN</h2>
            <Trophy className="arena-trophy" size={60} />
          </section>

          {phase === "joining" && (
            <section className="joining-panel">
              <div className="joining-live"><Wifi size={17} /> LIVE PLAYER LOBBY</div>
              <h2>PLAYERS ARE JOINING...</h2>
              <div className="joining-clock">{joiningSeconds}</div>
              <p>RACE STARTING SOON</p>

              <div className="joining-grid">
                <div className="joining-player joined">
                  <img src={selectedContestant.photo} alt={selectedContestant.name} />
                  <strong>{selectedContestant.name}</strong>
                  <small><CheckCircle2 size={12} /> YOU</small>
                </div>

                {rivals.map((c, i) => (
                  <div className={`joining-player ${i < joinedCount ? "joined" : ""}`} key={c.id}>
                    {i < joinedCount ? (
                      <>
                        <img src={c.photo} alt={c.name} />
                        <strong>{c.name}</strong>
                        <small><CheckCircle2 size={12} /> JOINED</small>
                      </>
                    ) : (
                      <>
                        <div className="waiting-avatar">?</div>
                        <strong>WAITING...</strong>
                        <small>CONNECTING</small>
                      </>
                    )}
                  </div>
                ))}
              </div>
              <div className="joining-progress">
                <div style={{ width: `${(joinedCount / 5) * 100}%` }} />
              </div>
              <p className="joining-note">Finding opponents for your race...</p>
            </section>
          )}

          {phase === "countdown" && (
            <section className="countdown-panel">
              <div className="joining-live"><Wifi size={17} /> ALL 6 RACERS READY</div>
              <p>RACE STARTING IN</p>
              <div className="big-countdown">{countdown}</div>
              <h2>GET READY!</h2>
              <div className="countdown-players">
                {ROSTER.map(c => (
                  <img key={c.id} src={c.photo} alt={c.name} />
                ))}
              </div>
            </section>
          )}

          {(phase === "racing" || phase === "finished") && (
            <>
              <section className="race-status">
                <div><Timer /><strong>{minutes}:{secs}</strong><small>RACE TIME</small></div>
                <div><Zap /><strong>{votes}</strong><small>YOUR TAPS</small></div>
                <div><Users /><strong>6</strong><small>RACERS</small></div>
              </section>

              <section className="race-board">
                <div className="finish">
                  <Flag size={30} />
                  <b>FINISH</b>
                </div>

                {sortedContestants.map((c, i) => (
                  <div className="race-lane" key={c.id}>
                    <div className="lane-name">
                      <span>{i + 1}</span>
                      <img src={c.photo} alt={c.name} />
                      <strong>{c.name}</strong>
                      {c.id === selected && <Crown size={17} color="#efc45d" />}
                    </div>

                    <div className="track">
                      <div className="track-line" />
                      <div
                        className="racer"
                        style={{ left: `${Math.min(progress[c.id] || 0, 91)}%` }}
                      >
                        <img src={c.photo} alt={c.name} />
                      </div>
                    </div>

                    <div className="percentage">
                      {Math.floor(progress[c.id] || 0)}%
                    </div>
                  </div>
                ))}
              </section>

              {phase === "racing" && (
                <>
                  <section className="event-panel">
                    <Zap />
                    <strong>{eventText}</strong>
                  </section>

                  <section className="vote-panel">
                    <h3><Target size={17} /> TAP THE MOVING TARGET!</h3>
                    <p>{selectedContestant.name}</p>
                    <div className="target-zone">
                      <div className="target-instruction">TAP THE GLOWING CIRCLE</div>
                      {target && (
                        <button
                          key={target.id}
                          className="tap-target"
                          style={{ left: `${target.x}%`, top: `${target.y}%` }}
                          onClick={hitTarget}
                          aria-label="Tap to vote"
                        >
                          <Zap fill="currentColor" />
                        </button>
                      )}
                    </div>
                    <small>Target changes position every 2.3 seconds!</small>
                    <small>Only a successful tap moves your champion forward.</small>
                  </section>
                </>
              )}
            </>
          )}

          {winner && (
            <section className="winner-panel">
              <div className="champion-confetti" aria-hidden="true">
                {Array.from({ length: 36 }, (_, i) => (
                  <span
                    key={i}
                    style={{
                      left: `${(i * 37) % 100}%`,
                      animationDelay: `${(i % 12) * 0.17}s`,
                      animationDuration: `${2.4 + (i % 5) * 0.3}s`
                    }}
                  />
                ))}
              </div>
              <Trophy size={85} />
              <h2>WE HAVE A WINNER!</h2>
              <h1>{winner.name}</h1>
              <img src={winner.photo} alt={winner.name} />
              <h3>RACE COMPLETED IN {minutes}:{secs}</h3>
              <p>{winner.id === selected ? "YOUR CHAMPION HAS WON!" : "THE RIVAL TAKES THE VICTORY!"}</p>
              <button className="create-btn" onClick={playAgain}>
                <Play /> PLAY AGAIN
              </button>
              <button className="back-btn" onClick={backToDashboard}>
                <ArrowLeft /> CHOOSE ANOTHER CHAMPION
              </button>
            </section>
          )}
        </main>
      )}
    </div>
  );
}
