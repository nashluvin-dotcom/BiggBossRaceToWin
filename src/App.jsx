import { useCallback, useEffect, useRef, useState } from "react";
import {
  Trophy, Users, Gamepad2, Crown, Play, ArrowLeft,
  Zap, CheckCircle2, Timer, Flag, Wifi, Target,
  ShieldCheck, Lock, Smartphone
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

function getDeviceId() {
  const key = "race_to_win_device_id";

  try {
    let id = localStorage.getItem(key);

    if (!id) {
      id = window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : "device_" + Date.now() + "_" + Math.random().toString(36).slice(2);

      localStorage.setItem(key, id);
    }

    return id;
  } catch {
    return "device_" + Date.now() + "_" + Math.random().toString(36).slice(2);
  }
}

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

  // Payment states
  const [deviceId, setDeviceId] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [checkingUnlock, setCheckingUnlock] = useState(true);
  const [paymentPhone, setPaymentPhone] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [pendingOrderId, setPendingOrderId] = useState("");
  const bootStarted = useRef(false);

  const selectedContestant = ROSTER.find(c => c.id === selected);
  const rivals = ROSTER.filter(c => c.id !== selected);
  const joinedCount = Math.min(5, Math.ceil((10 - joiningSeconds) / 2));

  const createRace = useCallback(() => {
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
  }, [selected]);

  const verifyPayment = useCallback(async (orderId, id) => {
    setPaymentBusy(true);
    setPaymentError("");
    setPaymentMessage("VERIFYING YOUR PAYMENT...");

    try {
      const response = await fetch("/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, deviceId: id })
      });

      const result = await response.json();

      if (response.ok && result.unlocked === true) {
        setIsUnlocked(true);
        setPendingOrderId("");
        setPaymentMessage("PAYMENT VERIFIED! YOUR GAME IS UNLOCKED.");

        window.history.replaceState(
          {},
          document.title,
          window.location.pathname + window.location.hash
        );

        createRace();
        return true;
      }

      setPendingOrderId(orderId);
      setScreen("payment");
      setPaymentMessage(
        result.message || "Payment is not confirmed yet. Please try again."
      );
      return false;

    } catch {
      setPendingOrderId(orderId);
      setScreen("payment");
      setPaymentError("Could not verify payment. Please try again.");
      return false;

    } finally {
      setPaymentBusy(false);
    }
  }, [createRace]);

  // Check existing unlock or verify Cashfree redirect.
  useEffect(() => {
    if (bootStarted.current) return;
    bootStarted.current = true;

    async function initializePayment() {
      const id = getDeviceId();
      setDeviceId(id);

      const params = new URLSearchParams(window.location.search);
      const orderId = params.get("order_id");

      try {
        if (orderId) {
          await verifyPayment(orderId, id);
          return;
        }

        const response = await fetch("/api/check-unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deviceId: id })
        });

        const result = await response.json();

        if (response.ok && result.unlocked === true) {
          setIsUnlocked(true);
        }

      } catch (error) {
        console.error("Unlock check failed:", error);
      } finally {
        setCheckingUnlock(false);
      }
    }

    initializePayment();
  }, [verifyPayment]);

  function handleCreateRace() {
    if (!competition.trim() || !selected) return;

    if (isUnlocked) {
      createRace();
    } else {
      setPaymentError("");
      setPaymentMessage("");
      setScreen("payment");
    }
  }

  async function handlePayment() {
    setPaymentError("");
    setPaymentMessage("");

    if (!/^[6-9]\d{9}$/.test(paymentPhone)) {
      setPaymentError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!deviceId) {
      setPaymentError("Device verification is still loading. Try again.");
      return;
    }

    if (!window.Cashfree) {
      setPaymentError("Payment service is unavailable. Refresh and try again.");
      return;
    }

    setPaymentBusy(true);

    try {
      const response = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId,
          phone: paymentPhone
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not create payment.");
      }

      if (result.unlocked === true) {
        setIsUnlocked(true);
        setPaymentMessage("YOUR GAME IS ALREADY UNLOCKED!");
        createRace();
        return;
      }

      if (!result.payment_session_id) {
        throw new Error("Payment session was not received.");
      }

      const cashfree = window.Cashfree({ mode: "sandbox" });

      await cashfree.checkout({
        paymentSessionId: result.payment_session_id,
        redirectTarget: "_self"
      });

    } catch (error) {
      setPaymentError(
        error.message || "Payment could not be started. Please try again."
      );
    } finally {
      setPaymentBusy(false);
    }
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

    const initialTimer = setTimeout(() => {
      setTarget(makeTarget());
    }, 0);

    const timer = setInterval(() => {
      setTarget(current => current || makeTarget());
    }, 1500);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(timer);
    };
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
            disabled={!competition.trim() || !selected || checkingUnlock}
            onClick={handleCreateRace}
          >
            <Play fill="currentColor" />
            {checkingUnlock ? "CHECKING ACCESS..." : isUnlocked ? "CREATE RACE ARENA" : "UNLOCK & CREATE RACE"}
          </button>

          <footer>RACE TO WIN © 2026 • PLAY TO BECOME CHAMPION</footer>
        </main>

      ) : screen === "payment" ? (
        <main className="container payment-screen">
          <button
            className="back-btn payment-back"
            onClick={() => {
              setScreen("dashboard");
              setPaymentError("");
              setPaymentMessage("");
            }}
          >
            <ArrowLeft /> BACK TO GALLERY
          </button>

          <section className="payment-panel">
            <div className="payment-icon">
              <Trophy size={42} />
            </div>

            <div className="hero-label">
              <Lock size={15} /> PREMIUM ACCESS
            </div>

            <h1>UNLOCK YOUR<br /><span>RACE ARENA</span></h1>

            <div className="payment-offer">
              <div className="payment-price">₹5</div>
              <h2>UNLIMITED GAMES!</h2>
              <p>One-Time Payment • Play Unlimited Races</p>
            </div>

            <div className="payment-benefits">
              <div><CheckCircle2 /> Pay just once</div>
              <div><CheckCircle2 /> Unlimited future races</div>
              <div><CheckCircle2 /> No subscription or monthly fee</div>
            </div>

            <div className="payment-form">
              <label htmlFor="payment-phone">
                <Smartphone size={17} /> YOUR MOBILE NUMBER
              </label>

              <input
                id="payment-phone"
                className="payment-input"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={paymentPhone}
                onChange={e => setPaymentPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="Enter 10-digit mobile number"
              />

              <button
                className="create-btn payment-btn"
                disabled={paymentBusy || checkingUnlock}
                onClick={handlePayment}
              >
                {paymentBusy ? "PLEASE WAIT..." : "PAY ₹5 & UNLOCK"}
              </button>
            </div>

            {paymentError && (
              <div className="payment-error">{paymentError}</div>
            )}

            {paymentMessage && (
              <div className="payment-message">{paymentMessage}</div>
            )}

            {pendingOrderId && (
              <button
                className="back-btn payment-retry"
                disabled={paymentBusy}
                onClick={() => verifyPayment(pendingOrderId, deviceId)}
              >
                <CheckCircle2 /> CHECK PAYMENT AGAIN
              </button>
            )}

            <div className="payment-security">
              <ShieldCheck size={19} />
              <span>Payment is verified securely before unlocking your game.</span>
            </div>

            <p className="payment-note">
              One payment unlocks unlimited races on this browser/device.
              Clearing browser data or switching browsers may require payment again.
            </p>

            <p className="payment-test-note">
              TEST MODE: Cashfree Sandbox payment. No real money is charged.
            </p>
          </section>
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
