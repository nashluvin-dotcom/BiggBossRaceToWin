import { useCallback, useEffect, useRef, useState } from "react";
import {
  Trophy, Users, Gamepad2, Crown, Play, ArrowLeft,
  Zap, CheckCircle2, Timer, Flag, Wifi, Target, Bomb,
  ShieldCheck, Lock, Smartphone, Swords
} from "lucide-react";
import "./App.css";
import LavaFloorSurvival from "./LavaFloorSurvival";
import BoxingBattle from "./BoxingBattle.jsx";
import LudoBattle from "./LudoBattle.jsx";
import MazeEscape from "./MazeEscape.jsx";
import PrisonEscape from "./PrisonEscape.jsx";
import ObstacleChallenge from "./ObstacleChallenge.jsx";
import FighterArena from "./FighterArena.jsx";
import HardRace from "./HardRace.jsx";

function shuffleContestants(list) {
  const items = [...list];

  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  return items;
}

const ROSTER = [
  { id: "qazi", name: "Qazi", photo: "/contestants/Qazi.jpg" },
  { id: "scout", name: "Scout", photo: "/contestants/Scout.jpg" },
  { id: "yung", name: "Yung", photo: "/contestants/Yung.jpg" },
  { id: "aamrapalli", name: "Aamrapalli", photo: "/contestants/Aamrapalli.jpg" },
  { id: "arishfa", name: "Arishfa", photo: "/contestants/Arishfa.jpg" },
  { id: "gullu", name: "Gullu", photo: "/contestants/Gullu.jpg" }
];


const ROADIES_ROSTER = [
  { id: "roadies-karishma", name: "Karishma Talwar", photo: "/contestants/roadies/Karishma.jpg" },
  { id: "roadies-shravani", name: "Shravani Sarjerao", photo: "/contestants/roadies/Shravani.jpg" },
  { id: "roadies-ridhima", name: "Ridhima", photo: "/contestants/roadies/Ridhima.jpg" },
  { id: "roadies-jayshree", name: "Jayshree Goswami", photo: "/contestants/roadies/Jayshree.jpg" },
  { id: "roadies-ganesh", name: "Ganesh (Arwin)", photo: "/contestants/roadies/Ganesh.jpg" },
  { id: "roadies-justin", name: "Justin", photo: "/contestants/roadies/Justin.jpg" }
];

const COMPETITIONS_STORAGE_KEY = "race_to_win_competitions_v1";

function loadCompetitions() {
  try {
    const saved = JSON.parse(localStorage.getItem(COMPETITIONS_STORAGE_KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch (error) {
    console.warn("Could not load saved competitions:", error);
  }

  return [{ id: "bigg-boss", name: "BIGG BOSS", contestants: ROSTER }];
}


const PHOTO_DB_NAME = "race_to_win_photo_database";
const PHOTO_STORE_NAME = "contestant_photos";

function openPhotoDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PHOTO_DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(PHOTO_STORE_NAME)) {
        request.result.createObjectStore(PHOTO_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveContestantPhoto(key, blob) {
  const db = await openPhotoDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE_NAME, "readwrite");
    tx.objectStore(PHOTO_STORE_NAME).put(blob, key);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

async function getContestantPhotoBlob(key) {
  const db = await openPhotoDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE_NAME, "readonly");
    const req = tx.objectStore(PHOTO_STORE_NAME).get(key);
    req.onsuccess = () => { db.close(); resolve(req.result || null); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}

async function deleteContestantPhoto(key) {
  if (!key) return;
  const db = await openPhotoDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE_NAME, "readwrite");
    tx.objectStore(PHOTO_STORE_NAME).delete(key);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

function saveCompetitions(items) {
  try {
    localStorage.setItem(COMPETITIONS_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("Could not save competitions:", error);
    alert("Storage full. Please use smaller contestant photos.");
  }
}

const COMPETITION_PRESETS = [
  ["bigg-boss", "🏠 BIGG BOSS"],
  ["roadies", "🔥 MTV ROADIES"],
  ["khatron-ke-khiladi", "⚡ KHATRON KE KHILADI"],
  ["splitsvilla", "❤️ MTV SPLITSVILLA"],
  ["the-traitors", "🕵️ THE TRAITORS INDIA"],
  ["rise-and-fall", "📈 RISE AND FALL"],
  ["jhalak", "💃 JHALAK DIKHHLAA JAA"],
  ["indias-best-dancer", "💃 INDIA'S BEST DANCER"],
  ["dance-india-dance", "🕺 DANCE INDIA DANCE"],
  ["nach-baliye", "❤️ NACH BALIYE"],
  ["indian-idol", "🎤 INDIAN IDOL"],
  ["saregamapa", "🎵 SA RE GA MA PA"],
  ["indias-got-talent", "🌟 INDIA'S GOT TALENT"],
  ["mtv-hustle", "🎧 MTV HUSTLE"],
  ["masterchef", "👨‍🍳 MASTERCHEF INDIA"],
  ["shark-tank", "💼 SHARK TANK INDIA"],
  ["survivor", "🏝️ SURVIVOR INDIA"],
  ["ace-of-space", "🚀 ACE OF SPACE"],
  ["lock-upp", "🔒 LOCK UPP"],
  ["bollywood", "🎬 BOLLYWOOD STARS"],
  ["tv-actors", "📺 TV ACTORS"],
  ["influencers", "📱 YOUTUBERS & INFLUENCERS"]
];

const INITIAL_PROGRESS = (roster = ROSTER) =>
  Object.fromEntries(roster.map(c => [c.id, 0]));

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
  const [competitions, setCompetitions] = useState(loadCompetitions);
  const [competitionId, setCompetitionId] = useState(
    () => loadCompetitions()[0]?.id || "bigg-boss"
  );
  const activeCompetition = competitions.find(item => item.id === competitionId) || competitions[0];
  const competitionRoster = activeCompetition?.contestants || ROSTER;
  const [competition, setCompetition] = useState(
    () => loadCompetitions()[0]?.name || "BIGG BOSS"
  );

  const [newContestantName, setNewContestantName] = useState("");
  const [newContestantPhoto, setNewContestantPhoto] = useState(null);
  const [photoUrls, setPhotoUrls] = useState({});

  useEffect(() => {
    let cancelled = false;
    const urls = [];

    async function loadPhotos() {
      const keys = [...new Set(competitions.flatMap(item =>
        (item.contestants || []).map(c => c.photoKey).filter(Boolean)
      ))];
      const loaded = {};

      for (const key of keys) {
        try {
          const blob = await getContestantPhotoBlob(key);
          if (blob) {
            loaded[key] = URL.createObjectURL(blob);
            urls.push(loaded[key]);
          }
        } catch (error) {
          console.error("Photo loading failed:", error);
        }
      }

      if (!cancelled) setPhotoUrls(loaded);
      else urls.forEach(URL.revokeObjectURL);
    }

    loadPhotos();
    return () => {
      cancelled = true;
      urls.forEach(URL.revokeObjectURL);
    };
  }, [competitions]);

  function contestantPhoto(c) {
    if (!c) return "";
    return (c.photoKey && photoUrls[c.photoKey]) || c.photo || "";
  }

  async function addOwnContestant(event) {
    event.preventDefault();
    const name = newContestantName.trim();

    if (!name || !newContestantPhoto || !activeCompetition) {
      alert("Enter a name and choose a photo.");
      return;
    }
    if (!newContestantPhoto.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    try {
      const id = "custom_contestant_" + crypto.randomUUID();
      const photoKey = "photo_" + id;
      await saveContestantPhoto(photoKey, newContestantPhoto);
      const contestant = { id, name, photoKey };

      setCompetitions(items => items.map(item =>
        item.id === competitionId
          ? { ...item, contestants: [...(item.contestants || []), contestant] }
          : item
      ));
      setSelected(id);
      setNewContestantName("");
      setNewContestantPhoto(null);
      event.target.reset();
    } catch (error) {
      console.error(error);
      alert("Photo save failed. Try a smaller photo.");
    }
  }

  async function removeOwnContestant(c) {
    if (!window.confirm("Delete " + c.name + "?")) return;
    try {
      if (c.photoKey) await deleteContestantPhoto(c.photoKey);
      const remaining = competitionRoster.filter(item => item.id !== c.id);
      setCompetitions(items => items.map(item =>
        item.id === competitionId
          ? { ...item, contestants: remaining }
          : item
      ));
      if (selected === c.id) setSelected(remaining[0]?.id || "");
      setProgress(INITIAL_PROGRESS(remaining));
      setWinner(null);
      setPhase("joining");
    } catch (error) {
      console.error(error);
      alert("Could not delete contestant.");
    }
  }


  useEffect(() => {
    saveCompetitions(competitions);
  }, [competitions]);

  const [screen, setScreen] = useState("games");
  const [activeTab, setActiveTab] = useState("home");
  const [selectedGame, setSelectedGame] = useState("race");
  const [activeWheel, setActiveWheel] = useState(competitionRoster);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelWinner, setWheelWinner] = useState(null);
  const [wheelRound, setWheelRound] = useState(1);
  const [wheelCountdown, setWheelCountdown] = useState(null);
  const [eliminatedContestant, setEliminatedContestant] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [dartContestants, setDartContestants] = useState(competitionRoster);
  const [dartRound, setDartRound] = useState(1);
  const [dartOpeningId, setDartOpeningId] = useState(null);
  const [dartEliminated, setDartEliminated] = useState(null);
  const [dartWinner, setDartWinner] = useState(null);

  // Bomb Pass Battle states
  const [bombContestants, setBombContestants] = useState(competitionRoster);
  const [bombIndex, setBombIndex] = useState(0);
  const [bombTime, setBombTime] = useState(10);
  const [bombRound, setBombRound] = useState(1);
  const [bombPhase, setBombPhase] = useState("intro");
  const [bombFacesVisible, setBombFacesVisible] = useState(true);
  const [bombEliminated, setBombEliminated] = useState(null);
  const [bombWinner, setBombWinner] = useState(null);
  const bombIndexRef = useRef(0);
  const bombContestantsRef = useRef(competitionRoster);

  // Tug of War Battle states
  const [tugPhase, setTugPhase] = useState("select");
  const [tugSelected, setTugSelected] = useState(null);
  const [tugOpponents, setTugOpponents] = useState([]);
  const [tugOpponentIndex, setTugOpponentIndex] = useState(0);
  const [tugSeconds, setTugSeconds] = useState(10);
  const [tugPlayerPower, setTugPlayerPower] = useState(0);
  const [tugCpuPower, setTugCpuPower] = useState(0);
  const [tugResult, setTugResult] = useState("");
  const tugPlayerPowerRef = useRef(0);
  const tugCpuPowerRef = useRef(0);
  const [selected, setSelected] = useState("qazi");
  const [progress, setProgress] = useState(() => INITIAL_PROGRESS(competitionRoster));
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
  const [isUnlocked, setIsUnlocked] = useState(import.meta.env.DEV);
  const [checkingUnlock, setCheckingUnlock] = useState(true);
  const [paymentPhone, setPaymentPhone] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [pendingOrderId, setPendingOrderId] = useState("");
  const bootStarted = useRef(false);
  const audioContextRef = useRef(null);

  function activateCompetition(item) {
    if (!item) return;
    setCompetitionId(item.id);
    setCompetition(item.name);
    setSelected(item.contestants[0]?.id || "");
    setProgress(INITIAL_PROGRESS(item.contestants));
    setWinner(null);
    setSeconds(0);
    setVotes(0);
    setJoiningSeconds(10);
    setCountdown(5);
    setTarget(null);
    setPhase("joining");
    setActiveWheel(item.contestants);
    setWheelRotation(0);
    setWheelSpinning(false);
    setWheelWinner(null);
    setWheelRound(1);
    setEliminatedContestant(null);
    setDartContestants(shuffleContestants(item.contestants));
    setDartRound(1);
    setDartOpeningId(null);
    setDartEliminated(null);
    setDartWinner(null);
    const shuffledBomb = shuffleContestants(item.contestants);
    bombContestantsRef.current = shuffledBomb;
    bombIndexRef.current = 0;
    setBombContestants(shuffledBomb);
    setBombIndex(0);
    setBombRound(1);
    setBombPhase("intro");
    setBombFacesVisible(true);
    setBombEliminated(null);
    setBombWinner(null);
    resetTugWar();
  }

  const selectedContestant = competitionRoster.find(c => c.id === selected);
  const rivals = competitionRoster.filter(c => c.id !== selected);
  const joinedCount = Math.min(Math.max(0, competitionRoster.length - 1), Math.ceil((10 - joiningSeconds) / 2));

  const createRace = useCallback(() => {
    if (!selected) {
      alert("Please select your favourite contestant!");
      return;
    }

    setProgress(INITIAL_PROGRESS(competitionRoster));
    setWinner(null);
    setSeconds(0);
    setVotes(0);
    setJoiningSeconds(10);
    setCountdown(5);
    setTarget(null);
    setPhase("joining");
    setEventText("WAITING FOR OTHER PLAYERS...");
    setScreen("arena");
  }, [selected, competitionRoster]);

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
        setPaymentMessage("PAYMENT VERIFIED! PREMIUM GAMES UNLOCKED.");

        window.history.replaceState(
          {},
          document.title,
          window.location.pathname + window.location.hash
        );

        setScreen("games");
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
  }, []);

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
    createRace();
  }

  function handleSelectGame(game) {
    setSelectedGame(game);

    if (game === "hardrace") {
      setScreen("hardrace");
      return;
    }

    if (game === "race") {
      setScreen("dashboard");
      return;
    }

    if (isUnlocked) {
      if (game === "wheel") {
        resetWheel();
        setScreen("wheel");
      } else if (game === "dartboard") {
        resetDartboard();
        setScreen("dartboard");
      } else if (game === "bombpass") {
        resetBombPass();
        setScreen("bombpass");
      } else if (game === "tugwar") {
        resetTugWar();
        setScreen("tugwar");
      } else if (game === "boxing") {
        setScreen("boxing");
      } else if (game === "maze") {
        setScreen("maze");
      } else if (game === "prison") {
        setScreen("prison");
      } else if (game === "obstacle") {
        setScreen("obstacle");
      } else if (game === "lava") {
        setScreen("lava");
      } else if (game === "ludo") {
        setScreen("ludo");
      } else if (game === "fighterarena") {
        setScreen("fighterarena");
      }
      return;
    }

    setPaymentError("");
    setPaymentMessage("");
    setScreen("payment");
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
        setPaymentMessage("PREMIUM GAMES ARE ALREADY UNLOCKED!");
        setScreen("games");
        return;
      }

      if (!result.payment_session_id) {
        throw new Error("Payment session was not received.");
      }

      const cashfree = window.Cashfree({ mode: "production" });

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

  // Bomb Pass: show contestant faces for two seconds.
  useEffect(() => {
    if (screen !== "bombpass" || bombPhase !== "intro") return;

    const timer = setTimeout(() => {
      setBombFacesVisible(false);

      // Shuffle contestants only after their faces are hidden.
      const shuffled = shuffleContestants(bombContestantsRef.current);
      bombContestantsRef.current = shuffled;
      setBombContestants(shuffled);

      setBombTime(10);
      setBombPhase("running");
    }, 2000);

    return () => clearTimeout(timer);
  }, [screen, bombPhase, bombRound]);

  // Bomb Pass: independent ten-second round timer.
  useEffect(() => {
    if (screen !== "bombpass" || bombPhase !== "running") return;

    const timer = setInterval(() => {
      setBombTime(value => {
        if (value <= 1) {
          const holder = bombContestantsRef.current[bombIndexRef.current];
          if (holder) setBombEliminated(holder);
          setBombPhase("reveal");
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [screen, bombPhase]);

  // Reveal elimination, shuffle survivors, and start the next round.
  useEffect(() => {
    if (screen !== "bombpass" || bombPhase !== "reveal" || !bombEliminated) return;

    const timer = setTimeout(() => {
      const remaining = shuffleContestants(
        bombContestantsRef.current.filter(c => c.id !== bombEliminated.id)
      );

      bombContestantsRef.current = remaining;
      setBombContestants(remaining);
      setBombEliminated(null);

      if (remaining.length === 1) {
        setBombWinner(remaining[0]);
        setBombPhase("winner");
        return;
      }

      const firstIndex = Math.floor(Math.random() * remaining.length);
      bombIndexRef.current = firstIndex;
      setBombIndex(firstIndex);
      setBombRound(round => round + 1);
      setBombFacesVisible(true);
      setBombTime(10);
      setBombPhase("intro");
    }, 2200);

    return () => clearTimeout(timer);
  }, [screen, bombPhase, bombEliminated]);

  // Tug of War: computer pulls and timer decides the result.
  useEffect(() => {
    if (screen !== "tugwar" || tugPhase !== "battle") return;

    const timer = setInterval(() => {
      const difficulty = tugOpponentIndex + 4;
      const cpuGain = Math.floor(Math.random() * 3) + difficulty;
      tugCpuPowerRef.current += cpuGain;
      setTugCpuPower(tugCpuPowerRef.current);

      setTugSeconds(seconds => {
        if (seconds <= 1) {
          setTugResult(
            tugPlayerPowerRef.current > tugCpuPowerRef.current ? "WIN" : "LOSE"
          );
          setTugPhase("result");
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [screen, tugPhase, tugOpponentIndex]);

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

        competitionRoster.forEach(contestant => {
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
  }, [phase, winner, selected, competitionRoster]);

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

  function playWheelTone(frequency, duration = 0.12, type = "sine") {
    if (!soundEnabled) return;

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }

      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") ctx.resume();

      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + duration);
    } catch (error) {
      console.log("Wheel sound unavailable:", error);
    }
  }

  function resetWheel() {
    setActiveWheel(competitionRoster);
    setWheelRotation(0);
    setWheelSpinning(false);
    setWheelWinner(null);
    setWheelRound(1);
    setWheelCountdown(null);
    setEliminatedContestant(null);
  }

  function spinWheel() {
    if (wheelSpinning || wheelWinner || activeWheel.length <= 1) return;

    const chosenIndex = Math.floor(Math.random() * activeWheel.length);
    const segment = 360 / activeWheel.length;
    const centerAngle = chosenIndex * segment + segment / 2;
    const currentAngle = ((wheelRotation % 360) + 360) % 360;
    const extraRotation = (360 - centerAngle - currentAngle + 360) % 360;
    const nextRotation = wheelRotation + 360 * 5 + extraRotation;
    const eliminated = activeWheel[chosenIndex];

    setWheelSpinning(true);
    setEliminatedContestant(null);
    setWheelCountdown(3);
    playWheelTone(660, 0.18, "square");

    let count = 3;

    const countdownTimer = setInterval(() => {
      count -= 1;

      if (count > 0) {
        setWheelCountdown(count);
        playWheelTone(count === 2 ? 550 : 440, 0.18, "square");
      } else {
        clearInterval(countdownTimer);
        setWheelCountdown("GO!");
        playWheelTone(880, 0.3, "sawtooth");

        setTimeout(() => {
          setWheelCountdown(null);
          setWheelRotation(nextRotation);

          const tickTimer = setInterval(() => {
            playWheelTone(750 + Math.random() * 350, 0.045, "square");
          }, 130);

          setTimeout(() => {
            clearInterval(tickTimer);
            setEliminatedContestant(eliminated);
            setWheelCountdown(null);

            playWheelTone(150, 0.55, "sawtooth");

            setActiveWheel(old => {
              const remaining = old.filter(c => c.id !== eliminated.id);

              if (remaining.length === 1) {
                setWheelWinner(remaining[0]);
                setTimeout(() => {
                  playWheelTone(523, 0.35);
                  setTimeout(() => playWheelTone(659, 0.35), 250);
                  setTimeout(() => playWheelTone(784, 0.65), 500);
                }, 250);
              }

              return remaining;
            });

            setWheelRound(round => round + 1);
            setWheelSpinning(false);
          }, 2600);
        }, 400);
      }
    }, 850);
  }

  function resetBombPass() {
    const shuffled = shuffleContestants(competitionRoster);
    const firstIndex = 0;

    bombContestantsRef.current = shuffled;
    bombIndexRef.current = firstIndex;

    setBombContestants(shuffled);
    setBombIndex(firstIndex);
    setBombTime(10);
    setBombRound(1);
    setBombPhase("intro");
    setBombFacesVisible(true);
    setBombEliminated(null);
    setBombWinner(null);
  }

  function passBomb() {
    if (bombPhase !== "running" || bombContestants.length < 2) return;

    const nextIndex = (bombIndexRef.current + 1) % bombContestants.length;
    bombIndexRef.current = nextIndex;
    setBombIndex(nextIndex);
  }

  function resetTugWar() {
    setTugPhase("select");
    setTugSelected(null);
    setTugOpponents([]);
    setTugOpponentIndex(0);
    setTugSeconds(10);
    setTugPlayerPower(0);
    setTugCpuPower(0);
    tugPlayerPowerRef.current = 0;
    tugCpuPowerRef.current = 0;
    setTugResult("");
  }

  function startTugWar(person) {
    const opponents = shuffleContestants(
      competitionRoster.filter(c => c.id !== person.id)
    );
    setTugSelected(person);
    setTugOpponents(opponents);
    setTugOpponentIndex(0);
    setTugSeconds(10);
    setTugPlayerPower(0);
    setTugCpuPower(0);
    tugPlayerPowerRef.current = 0;
    tugCpuPowerRef.current = 0;
    setTugResult("");
    setTugPhase("battle");
  }

  function pullRope() {
    if (tugPhase !== "battle") return;
    tugPlayerPowerRef.current += 2;
    setTugPlayerPower(tugPlayerPowerRef.current);
  }

  function nextTugBattle() {
    if (tugOpponentIndex >= tugOpponents.length - 1) {
      setTugPhase("champion");
      return;
    }

    setTugOpponentIndex(index => index + 1);
    setTugSeconds(10);
    setTugPlayerPower(0);
    setTugCpuPower(0);
    tugPlayerPowerRef.current = 0;
    tugCpuPowerRef.current = 0;
    setTugResult("");
    setTugPhase("battle");
  }

  function resetDartboard() {
    setDartContestants(shuffleContestants(competitionRoster));
    setDartRound(1);
    setDartOpeningId(null);
    setDartEliminated(null);
    setDartWinner(null);
  }

  function openMysteryBox(person) {
    if (dartOpeningId || dartWinner) return;
    if (!dartContestants.some(c => c.id === person.id)) return;

    setDartOpeningId(person.id);
    setDartEliminated(person);

    setTimeout(() => {
      const remaining = shuffleContestants(dartContestants.filter(c => c.id !== person.id));

      setDartContestants(remaining);
      setDartOpeningId(null);
      setDartRound(round => round + 1);

      if (remaining.length === 1) {
        setDartWinner(remaining[0]);
      } else {
        setDartEliminated(null);
      }
    }, 1800);
  }


  function backToDashboard() {
    setPhase("finished");
    setWinner(null);
    setTarget(null);
    setScreen("games");
  }

  function playAgain() {
    setProgress(INITIAL_PROGRESS(competitionRoster));
    setWinner(null);
    setSeconds(0);
    setVotes(0);
    setJoiningSeconds(10);
    setCountdown(5);
    setTarget(null);
    setPhase("joining");
    setEventText("WAITING FOR OTHER PLAYERS...");
  }

  const sortedContestants = [...competitionRoster].sort(
    (a, b) => (progress[b.id] || 0) - (progress[a.id] || 0)
  );

  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  const wheelColors = ["#173d65", "#a87520", "#174d54", "#713c35", "#514078", "#315b36"];
  const wheelGradient = `conic-gradient(${activeWheel.map((c, i) => {
    const start = i * 360 / activeWheel.length;
    const end = (i + 1) * 360 / activeWheel.length;
    return `${wheelColors[i % wheelColors.length]} ${start}deg ${end}deg`;
  }).join(",")})`;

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

      {screen === "games" ? (
        <main className="container games-screen">
          <section className={`premium-unlock-banner ${isUnlocked ? "unlocked" : ""}`}>
            <div className="premium-unlock-top">
              <span>👑 {isUnlocked ? "PREMIUM UNLOCKED" : "ONE-TIME PREMIUM UNLOCK"}</span>
              <strong>{isUnlocked ? "UNLOCKED" : "ONLY ₹5"}</strong>
            </div>
            <h2>{isUnlocked ? "ALL PREMIUM GAMES UNLOCKED!" : "PAY ₹5 ONCE — UNLOCK ALL PREMIUM GAMES"}</h2>
            <p>{isUnlocked ? "Enjoy all premium games on this browser/device." : "One-time payment for all premium games. No monthly or recurring charges."}</p>
          </section>

          {activeTab === "home" && (
          <>
          <section className="hero">
            <div className="hero-label">
              <Trophy size={15} /> CHOOSE YOUR GAME
            </div>
            <h1>SELECT YOUR<br /><span>BATTLE ARENA</span></h1>
            <p>Choose your favourite way to become the ultimate champion!</p>
            <div className="hero-trophy"><Gamepad2 size={90} /></div>
          </section>

          <section className="game-menu-grid">
            <button className="game-option free" onClick={() => handleSelectGame("race")}>
              <div className="game-option-icon"><Flag size={34} /></div>
              <span className="game-tag">FREE</span>
              <h2>MAIN RACE</h2>
              <p>Race against all contestants and choose your champion.</p>
              <strong>PLAY FOR FREE <Play size={16} /></strong>
            </button>

            <button className="game-option free" onClick={() => handleSelectGame("hardrace")}>
              <div className="game-option-icon"><Zap size={34} /></div>
              <span className="game-tag">FREE</span>
              <h2>60-SECOND HARD MODE</h2>
              <p>Choose your runner, tap to boost speed and win in 60 seconds!</p>
              <strong>PLAY FOR FREE <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("wheel")}>
              <div className="game-option-icon"><Zap size={34} /></div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>LUCKY WHEEL</h2>
              <p>Spin the wheel and battle for the winning position.</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("dartboard")}>
              <div className="game-option-icon"><Target size={34} /></div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>{selectedGame === "dartboard" ? "MYSTERY BOX BATTLE" : "PREMIUM BATTLE"}</h2>
              <p>Hit the target and compete to become the champion.</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>
            <button className="game-option premium" onClick={() => handleSelectGame("bombpass")}>
              <div className="game-option-icon"><Bomb size={34} /></div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>BOMB PASS BATTLE</h2>
              <p>Pass the ticking bomb before time runs out!</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("tugwar")}>
              <div className="game-option-icon"><Users size={34} /></div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>TUG OF WAR</h2>
              <p>Pull the rope and defeat five computer opponents!</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("boxing")}>
              <div className="game-option-icon">🥊</div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>BOXING BATTLE</h2>
              <p>Fight a computer-controlled opponent in the boxing ring!</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("fighterarena")}>
              <div className="game-option-icon"><Swords size={34} /></div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>FIGHTER ARENA</h2>
              <p>Choose Bigg Boss contestants or original fighters and battle!</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("ludo")}>
              <div className="game-option-icon">🎲</div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>LUDO BATTLE</h2>
              <p>Choose your champion and defeat three computer opponents!</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("maze")}>
              <div className="game-option-icon">🧩</div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>MAZE ESCAPE</h2>
              <p>Navigate the maze, beat the clock and find your escape!</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("prison")}>
              <div className="game-option-icon">🔒</div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>PRISON ESCAPE</h2>
              <p>Collect keys, avoid prison guards and break out!</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("obstacle")}>
              <div className="game-option-icon">🏃</div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>OBSTACLE CHALLENGE</h2>
              <p>Run, jump and dodge swinging hammers to reach the finish!</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>

            <button className="game-option premium" onClick={() => handleSelectGame("lava")}>
              <div className="game-option-icon">🌋</div>
              <span className="game-tag">{isUnlocked ? "PREMIUM UNLOCKED" : "₹5 UNLOCK"}</span>
              <h2>LAVA FLOOR SURVIVAL</h2>
              <p>Jump across collapsing platforms and escape the rising lava!</p>
              <strong>{isUnlocked ? "PLAY NOW" : "UNLOCK PREMIUM"} <Play size={16} /></strong>
            </button>
          </section>
          </>
          )}

          {activeTab === "competition" && (
          <section className="competition-arena-panel">
            <div className="competition-arena-heading">
              <h2>🏆 ALL INDIA COMPETITION ARENA</h2>
              <p>Choose a competition or create your own arena.</p>
            </div>

            <div className="competition-preset-grid">
              {COMPETITION_PRESETS.map(([id, name]) => {
                const active = competitionId === id;
                return (
                  <button
                    type="button"
                    key={id}
                    className={active ? "competition-preset active" : "competition-preset"}
                    onClick={() => {
                      let item = competitions.find(c => c.id === id);

                      if (!item) {
                        item = {
                          id,
                          name: name.replace(/^\S+\s/, ""),
                          contestants: id === "roadies"
                            ? ROADIES_ROSTER.map(c => ({ ...c }))
                            : ROSTER.map(c => ({ ...c }))
                        };
                        setCompetitions(items => [...items, item]);
                      } else if (
                        id === "roadies" &&
                        !item.contestants?.some(c => c.id === "roadies-karishma")
                      ) {
                        item = { ...item, contestants: ROADIES_ROSTER.map(c => ({ ...c })) };
                        setCompetitions(items => items.map(c => c.id === id ? item : c));
                      }

                      activateCompetition(item);
                    }}
                  >
                    {name}
                    {active && <CheckCircle2 size={16} />}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="competition-create-main"
              onClick={() => {
                const name = prompt("Enter your competition name:");
                if (!name?.trim()) return;

                const id = "custom_" + crypto.randomUUID();
                const item = {
                  id,
                  name: name.trim(),
                  contestants: ROSTER.map(c => ({ ...c }))
                };

                setCompetitions(items => [...items, item]);
                setCompetitionId(id);
                setCompetition(item.name);
                setSelected(item.contestants[0]?.id || "");
              }}
            >
              + CREATE YOUR OWN COMPETITION
            </button>
          </section>
          )}

          {activeTab === "contestant" && (
          <details className="contestant-manager" open>
            <summary>👤 MANAGE CONTESTANTS <span>ADD PHOTOS • DELETE PLAYERS</span></summary>
                      <div style={{ marginTop: 20, padding: 16, border: "1px solid #39445a", borderRadius: 14, background: "#101827" }}>
              <h3 style={{ color: "#efc45d" }}>👤 ADD YOUR OWN CONTESTANT</h3>
              <p style={{ color: "#aab5c7", fontSize: 13 }}>
                Add a name and photo to {activeCompetition?.name}. Saved on this device.
              </p>
              <form onSubmit={addOwnContestant} style={{ display: "grid", gap: 10 }}>
                <input
                  value={newContestantName}
                  onChange={e => setNewContestantName(e.target.value)}
                  placeholder="Contestant name"
                  maxLength={50}
                  required
                />
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={e => setNewContestantPhoto(e.target.files?.[0] || null)}
                />
                <button className="competition-create-main" type="submit">
                  + ADD CONTESTANT
                </button>
              </form>
              <h4 style={{ color: "white" }}>
                {competitionRoster.length} contestants in {activeCompetition?.name}
              </h4>
              <div style={{ display: "grid", gap: 8 }}>
                {competitionRoster.map(c => (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: 8, background: "#192438", borderRadius: 9 }}>
                    <img src={contestantPhoto(c)} alt={c.name} style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 8 }} />
                    <span style={{ flex: 1, color: "white" }}>{c.name}</span>
                    <button type="button" onClick={() => removeOwnContestant(c)} style={{ color: "#ff9b9b", background: "#351b25", border: "1px solid #a94a50", borderRadius: 7, padding: 7 }}>
                      DELETE
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </details>
          )}

          {activeTab === "profile" && (
            <section className="panel profile-panel">
              <div className="section-title">
                <Smartphone />
                <div>
                  <h3>MY PROFILE</h3>
                  <small>YOUR DEVICE & PREMIUM STATUS</small>
                </div>
              </div>
              <div className="profile-status">
                <strong>PREMIUM STATUS</strong>
                <span>{checkingUnlock ? "CHECKING..." : isUnlocked ? "UNLOCKED" : "NOT UNLOCKED"}</span>
              </div>
              <p>₹5 one-time payment unlocks unlimited premium games on this browser/device.</p>
              <div className="profile-device">
                <strong>DEVICE ID</strong>
                <small>{deviceId || "Loading device ID..."}</small>
              </div>
            </section>
          )}

          {activeTab === "home" && (
            <>
              <p className="games-unlock-note">
                One-time ₹5 payment unlocks all premium games on this browser.
              </p>
              <footer>RACE TO WIN © 2026 • PLAY TO BECOME CHAMPION</footer>
            </>
          )}

          <nav className="app-bottom-nav">
            <button className={activeTab === "home" ? "active" : ""} onClick={() => setActiveTab("home")}>
              <Gamepad2 size={20} /><span>Home</span>
            </button>
            <button className={activeTab === "competition" ? "active" : ""} onClick={() => setActiveTab("competition")}>
              <Trophy size={20} /><span>Competition</span>
            </button>
            <button className={activeTab === "contestant" ? "active" : ""} onClick={() => setActiveTab("contestant")}>
              <Users size={20} /><span>Contestant</span>
            </button>
            <button className={activeTab === "profile" ? "active" : ""} onClick={() => setActiveTab("profile")}>
              <Smartphone size={20} /><span>Profile</span>
            </button>
          </nav>
        </main>

      ) : screen === "dashboard" ? (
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
              onChange={e => {
                const name = e.target.value;
                setCompetition(name);
                setCompetitions(items =>
                  items.map(item =>
                    item.id === competitionId ? { ...item, name } : item
                  )
                );
              }}
              placeholder="Enter competition name"
            />

            <label>SELECT SAVED COMPETITION</label>
            <select
              value={competitionId}
              onChange={e => {
                const id = e.target.value;
                const item = competitions.find(c => c.id === id);
                if (item) {
                  activateCompetition(item);
                }
              }}
            >
              {competitions.map(item => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>

            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                const name = prompt("Enter new competition name:");
                if (!name?.trim()) return;
                const item = {
                  id: "competition_" + Date.now(),
                  name: name.trim(),
                  contestants: [...competitionRoster]
                };
                setCompetitions(items => [...items, item]);
                setCompetitionId(item.id);
                setCompetition(item.name);
                setSelected(item.contestants[0]?.id || "");
              }}
            >
              + CREATE NEW COMPETITION
            </button>
          </section>

          <section className="panel">
            <div className="section-title">
              <Users />
              <div>
                <h3>CONTESTANT GALLERY</h3>
                <small>{competitionRoster.length} CONTESTANTS • SELECT ONE CHAMPION</small>
              </div>
            </div>

            <div className="select-grid">
              {competitionRoster.map((c, i) => (
                <button
                  key={c.id}
                  className={selected === c.id ? "select-card active" : "select-card"}
                  onClick={() => setSelected(c.id)}
                >
                  <img src={contestantPhoto(c)} alt={c.name} />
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
            {checkingUnlock ? "CHECKING ACCESS..." : "CREATE RACE ARENA"}
          </button>

          <footer>RACE TO WIN © 2026 • PLAY TO BECOME CHAMPION</footer>
        </main>

      ) : screen === "payment" ? (
        <main className="container payment-screen">
          <button
            className="back-btn payment-back"
            onClick={() => {
              setScreen("games");
              setPaymentError("");
              setPaymentMessage("");
            }}
          >
            <ArrowLeft /> BACK TO DASHBOARD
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
              SECURE LIVE PAYMENT: ₹5 one-time payment unlocks unlimited races on this browser/device.
            </p>
          </section>
        </main>

      ) : screen === "wheel" ? (
        <main className="container wheel-screen">
          <button className="back-btn" onClick={() => {
            setWheelSpinning(false);
            setScreen("games");
          }}>
            <ArrowLeft /> BACK TO DASHBOARD
          </button>

          <section className="arena-title">
            <div className="hero-label"><Zap size={15} /> PREMIUM BATTLE</div>
            <h1>LUCKY WHEEL</h1>
            <h2>ROUND {Math.min(wheelRound, 6)} • ELIMINATION BATTLE</h2>
            <Trophy className="arena-trophy" size={55} />
          </section>

          {wheelWinner ? (
            <section className="wheel-winner panel">
              <div className="wheel-champion-glow">🏆</div>
              <p>ULTIMATE CHAMPION</p>
              <h1>{wheelWinner.name}</h1>
              <img src={contestantPhoto(wheelWinner)} alt={wheelWinner.name} />
              <h2>THE LAST ONE STANDING!</h2>
              <button className="create-btn" onClick={resetWheel}>
                <Play /> PLAY AGAIN
              </button>
              <button className="back-btn" onClick={() => setScreen("games")}>
                <ArrowLeft /> BACK TO DASHBOARD
              </button>
            </section>
          ) : (
            <>
              <section className="wheel-panel panel">
                <div className="wheel-status">
                  <strong>{activeWheel.length} CONTESTANTS REMAINING</strong>
                  <span>SPIN {wheelRound}</span>
                </div>

                <button
                  className="wheel-sound-btn"
                  onClick={() => setSoundEnabled(value => !value)}
                >
                  {soundEnabled ? "🔊 SOUND ON" : "🔇 SOUND OFF"}
                </button>

                {wheelCountdown !== null && (
                  <div className="wheel-countdown">{wheelCountdown}</div>
                )}
                <div className="wheel-stage">
                  <div className="wheel-pointer" />
                  <div className="wheel-disc" style={{
                    background: wheelGradient,
                    transform: `rotate(${wheelRotation}deg)`
                  }}>
                    {activeWheel.map((c, i) => {
                      const angle = i * 360 / activeWheel.length + 180 / activeWheel.length;
                      return (
                        <div className="wheel-contestant" key={c.id} style={{
                          transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-112px) rotate(${-angle}deg)`
                        }}>
                          <img src={contestantPhoto(c)} alt={c.name} />
                          <span>{c.name}</span>
                        </div>
                      );
                    })}
                    <div className="wheel-center"><Trophy size={27} /></div>
                  </div>
                </div>
                <button className="wheel-spin-btn" onClick={spinWheel} disabled={wheelSpinning}>
                  {wheelSpinning ? "SPINNING..." : "SPIN THE WHEEL"}
                </button>
                {eliminatedContestant && (
                  <div className="wheel-eliminated">
                    <span>ELIMINATED!</span>
                    <img src={contestantPhoto(eliminatedContestant)} alt={eliminatedContestant.name} />
                    <h2>{eliminatedContestant.name}</h2>
                    <p>YOUR JOURNEY ENDS HERE</p>
                  </div>
                )}

                <p className="wheel-instruction">
                  One contestant will be eliminated in every spin.
                </p>
              </section>

              <section className="panel wheel-roster">
                <h3>CONTESTANTS IN THE BATTLE</h3>
                <div className="wheel-roster-grid">
                  {activeWheel.map(c => (
                    <div className="wheel-roster-item" key={c.id}>
                      <img src={contestantPhoto(c)} alt={c.name} />
                      <strong>{c.name}</strong>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </main>

      ) : screen === "dartboard" ? (
        <main className="container mystery-screen">
          <button className="back-btn" onClick={() => setScreen("games")}>
            <ArrowLeft /> BACK TO DASHBOARD
          </button>

          <section className="arena-title">
            <div className="hero-label">🎁 MYSTERY BOX BATTLE</div>
            <h1>MYSTERY BOX</h1>
            <h2>ROUND {Math.min(dartRound, 6)} • PICK A BOX TO ELIMINATE</h2>
            <Trophy className="arena-trophy" size={55} />
          </section>

          {dartWinner ? (
            <section className="dart-winner panel">
              <div className="wheel-champion-glow">🏆</div>
              <p>ULTIMATE MYSTERY BOX CHAMPION</p>
              <h1>{dartWinner.name}</h1>
              <img src={contestantPhoto(dartWinner)} alt={dartWinner.name} />
              <h2>LAST ONE STANDING!</h2>
              <button className="create-btn" onClick={resetDartboard}>
                <Play /> PLAY AGAIN
              </button>
              <button className="back-btn" onClick={() => setScreen("games")}>
                <ArrowLeft /> BACK TO DASHBOARD
              </button>
            </section>
          ) : (
            <>
              <section className="mystery-panel panel">
                <div className="wheel-status">
                  <strong>{dartContestants.length} CONTESTANTS REMAINING</strong>
                  <span>ROUND {dartRound}</span>
                </div>

                <h3 className="mystery-instruction">
                  {dartOpeningId
                    ? "BOX OPENING... REVEALING ELIMINATION!"
                    : "TAP ANY MYSTERY BOX TO OPEN IT!"}
                </h3>

                <div className="mystery-box-grid">
                  {dartContestants.map(person => (
                    <button
                      type="button"
                      className={`mystery-box ${dartOpeningId === person.id ? "mystery-box-open" : ""}`}
                      key={person.id}
                      onClick={() => openMysteryBox(person)}
                      disabled={Boolean(dartOpeningId)}
                    >
                      {dartOpeningId === person.id ? (
                        <>
                          <img src={contestantPhoto(person)} alt={person.name} />
                          <strong>{person.name}</strong>
                          <span className="mystery-eliminated-label">ELIMINATED!</span>
                        </>
                      ) : (
                        <>
                          <span className="mystery-gift">🎁</span>
                          <strong>MYSTERY BOX</strong>
                          <small>TAP TO OPEN</small>
                        </>
                      )}
                    </button>
                  ))}
                </div>

                {dartEliminated && (
                  <div className="wheel-eliminated mystery-result">
                    <span>BOX OPENED • ELIMINATED!</span>
                    <img src={contestantPhoto(dartEliminated)} alt={dartEliminated.name} />
                    <h2>{dartEliminated.name}</h2>
                    <p>YOUR JOURNEY ENDS HERE</p>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      ) : screen === "bombpass" ? (
        <main className="container bomb-screen">
          <button className="back-btn" onClick={() => setScreen("games")}>
            <ArrowLeft /> BACK TO GAMES
          </button>

          <section className="arena-title">
            <div className="hero-label">💣 PREMIUM ELIMINATION GAME</div>
            <h1>BOMB PASS</h1>
            <h2>ROUND {bombRound} • {bombContestants.length} CONTESTANTS LEFT</h2>
            <Bomb className="arena-trophy" size={55} />
          </section>

          {bombWinner ? (
            <section className="panel bomb-winner">
              <div className="wheel-champion-glow">🏆</div>
              <p>ULTIMATE BOMB PASS CHAMPION</p>
              <h1>{bombWinner.name}</h1>
              <img src={contestantPhoto(bombWinner)} alt={bombWinner.name} />
              <h2>LAST ONE STANDING!</h2>
              <button className="create-btn" onClick={resetBombPass}>
                <Play /> PLAY AGAIN
              </button>
              <button className="back-btn" onClick={() => setScreen("games")}>
                <ArrowLeft /> BACK TO GAMES
              </button>
            </section>
          ) : (
            <section className="panel bomb-arena">
              <div className="bomb-timer">
                <span>{bombPhase === "intro" ? "GET READY" : bombPhase === "reveal" ? "BOOM!" : "TIME LEFT"}</span>
                <strong>{bombPhase === "intro" ? "2" : bombTime}</strong>
              </div>

              <p className="bomb-instruction">
                {bombPhase === "intro"
                  ? "MEMORIZE THE CONTESTANTS! FACES WILL HIDE IN 2 SECONDS."
                  : bombPhase === "running"
                    ? "PASS THE BOMB QUICKLY!"
                    : "THE BOMB EXPLODED!"}
              </p>

              <div className="bomb-circle">
                {bombContestants.map((person, index) => {
                  const angle = (index / bombContestants.length) * Math.PI * 2 - Math.PI / 2;
                  const x = 50 + 39 * Math.cos(angle);
                  const y = 50 + 39 * Math.sin(angle);
                  const holding = index === bombIndex;

                  return (
                    <div
                      key={person.id}
                      className={`bomb-player ${holding && bombPhase === "running" ? "bomb-holder" : ""} ${bombEliminated?.id === person.id ? "bomb-out" : ""}`}
                      style={{ left: `${x}%`, top: `${y}%` }}
                    >
                      {bombFacesVisible || bombPhase === "reveal" ? (
                        <img src={contestantPhoto(person)} alt={person.name} />
                      ) : (
                        <div className="bomb-hidden-face">?</div>
                      )}
                      {holding && bombPhase === "running" && <span className="bomb-icon">💣</span>}
                    </div>
                  );
                })}
                <div className="bomb-circle-center">💣<small>BOMB</small></div>
              </div>

              {bombEliminated && (
                <div className="bomb-elimination">
                  <img src={contestantPhoto(bombEliminated)} alt={bombEliminated.name} />
                  <h2>{bombEliminated.name} ELIMINATED!</h2>
                </div>
              )}

              <button
                className="bomb-pass-button"
                onClick={passBomb}
                disabled={bombPhase !== "running"}
              >
                <Bomb size={23} /> PASS THE BOMB
              </button>
              <p className="bomb-help">
                {bombPhase === "intro"
                  ? "Remember everyone's position!"
                  : "Each tap passes the bomb to the next contestant."}
              </p>
            </section>
          )}
        </main>

      ) : screen === "tugwar" ? (
        <main className="container tug-screen">
          <button className="back-btn" onClick={() => setScreen("games")}>
            <ArrowLeft /> BACK TO GAMES
          </button>

          <section className="arena-title">
            <div className="hero-label">💪 PREMIUM STRENGTH BATTLE</div>
            <h1>TUG OF WAR</h1>
            <h2>PLAYER VS COMPUTER</h2>
          </section>

          {tugPhase === "select" ? (
            <section className="panel tug-panel">
              <h2>SELECT YOUR CONTESTANT</h2>
              <p>Choose one contestant to fight all five computer opponents.</p>
              <div className="tug-select-grid">
                {competitionRoster.map(person => (
                  <button
                    className="tug-select-card"
                    key={person.id}
                    onClick={() => startTugWar(person)}
                  >
                    <img src={contestantPhoto(person)} alt={person.name} />
                    <strong>{person.name}</strong>
                    <span>SELECT</span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <>
              <section className="panel tug-panel">
                {tugPhase === "champion" ? (
                  <div className="tug-finish">
                    <div className="wheel-champion-glow">🏆</div>
                    <h2>ULTIMATE TUG OF WAR CHAMPION</h2>
                    <img src={contestantPhoto(tugSelected)} alt={tugSelected?.name} />
                    <h1>{tugSelected?.name}</h1>
                    <p>ALL FIVE COMPUTER OPPONENTS DEFEATED!</p>
                    <button className="create-btn" onClick={resetTugWar}>
                      <Play /> PLAY AGAIN
                    </button>
                  </div>
                ) : tugPhase === "gameover" ? (
                  <div className="tug-finish">
                    <h2>GAME OVER!</h2>
                    <img src={contestantPhoto(tugSelected)} alt={tugSelected?.name} />
                    <h1>{tugSelected?.name}</h1>
                    <p>THE COMPUTER WON THIS BATTLE.</p>
                    <button className="create-btn" onClick={resetTugWar}>
                      <Play /> TRY AGAIN
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="tug-round-label">
                      BATTLE {tugOpponentIndex + 1} OF 5
                    </div>

                    <div className="tug-players">
                      <div className="tug-player">
                        <img src={contestantPhoto(tugSelected)} alt={tugSelected?.name} />
                        <strong>{tugSelected?.name}</strong>
                        <span>YOU</span>
                      </div>
                      <div className="tug-vs">VS</div>
                      <div className="tug-player">
                        <img
                          src={contestantPhoto(tugOpponents[tugOpponentIndex])}
                          alt={tugOpponents[tugOpponentIndex]?.name}
                        />
                        <strong>{tugOpponents[tugOpponentIndex]?.name}</strong>
                        <span>COMPUTER</span>
                      </div>
                    </div>

                    <div className="tug-rope">
                      <span>🧍</span>
                      <div className="tug-rope-line">
                        <div
                          className="tug-rope-progress"
                          style={{
                            width: `${Math.min(100, Math.abs(tugPlayerPower - tugCpuPower) * 2 + 8)}%`,
                            marginLeft: tugPlayerPower >= tugCpuPower ? "0" : "auto"
                          }}
                        />
                      </div>
                      <span>🧍</span>
                    </div>

                    <div className="tug-timer">
                      <span>TIME LEFT</span>
                      <strong>{tugSeconds}s</strong>
                    </div>

                    <div className="tug-score">
                      <div>
                        <span>YOUR POWER</span>
                        <strong>{tugPlayerPower}</strong>
                      </div>
                      <div>
                        <span>COMPUTER POWER</span>
                        <strong>{tugCpuPower}</strong>
                      </div>
                    </div>

                    {tugPhase === "battle" ? (
                      <button className="tug-pull-button" onClick={pullRope}>
                        💪 PULL THE ROPE!
                      </button>
                    ) : (
                      <div className={`tug-result ${tugResult === "WIN" ? "tug-win" : "tug-lose"}`}>
                        <h2>{tugResult === "WIN" ? "YOU WON THIS BATTLE!" : "COMPUTER WINS!"}</h2>
                        <p>
                          {tugResult === "WIN"
                            ? "Get ready for the next opponent!"
                            : "Your Tug of War journey has ended."}
                        </p>
                        {tugResult === "WIN" ? (
                          <button className="create-btn" onClick={nextTugBattle}>
                            {tugOpponentIndex === 4 ? "CLAIM CHAMPION TROPHY" : "NEXT OPPONENT"}
                            <Play />
                          </button>
                        ) : (
                          <button className="create-btn" onClick={resetTugWar}>
                            <Play /> PLAY AGAIN
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </section>
            </>
          )}
        </main>

      ) : screen === "hardrace" ? (
        <HardRace
          roster={competitionRoster}
          contestantPhoto={contestantPhoto}
          onBack={() => setScreen("games")}
        />

      ) : screen === "boxing" ? (
        <BoxingBattle
          roster={competitionRoster}
          contestantPhoto={contestantPhoto}
          onBack={() => setScreen("games")}
        />

      ) : screen === "fighterarena" ? (
        <FighterArena
          roster={competitionRoster}
          contestantPhoto={contestantPhoto}
          onBack={() => setScreen("games")}
        />

      ) : screen === "lava" ? (
        <LavaFloorSurvival
          roster={competitionRoster}
          contestantPhoto={contestantPhoto}
          onBack={() => setScreen("games")}
        />

      ) : screen === "ludo" ? (
        <LudoBattle
          roster={competitionRoster}
          contestantPhoto={contestantPhoto}
          onBack={() => setScreen("games")}
        />

      ) : screen === "maze" ? (
        <MazeEscape
          roster={competitionRoster}
          contestantPhoto={contestantPhoto}
          onBack={() => setScreen("games")}
        />
      ) : screen === "prison" ? (
        <PrisonEscape
          roster={competitionRoster}
          contestantPhoto={contestantPhoto}
          onBack={() => setScreen("games")}
        />
      ) : screen === "obstacle" ? (
        <ObstacleChallenge
          roster={competitionRoster}
          contestantPhoto={contestantPhoto}
          onBack={() => setScreen("games")}
        />
      ) : screen === "premium" ? (
        <main className="container">
          <button className="back-btn" onClick={() => setScreen("games")}>
            <ArrowLeft /> BACK TO DASHBOARD
          </button>
          <section className="panel">
            <h2>PREMIUM BATTLE</h2>
          </section>
        </main>

      ) : (
        <main className="container arena">
          <button className="back-btn" onClick={backToDashboard}>
            <ArrowLeft /> BACK TO GAME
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
                  <img src={contestantPhoto(selectedContestant)} alt={selectedContestant.name} />
                  <strong>{selectedContestant.name}</strong>
                  <small><CheckCircle2 size={12} /> YOU</small>
                </div>

                {rivals.map((c, i) => (
                  <div className={`joining-player ${i < joinedCount ? "joined" : ""}`} key={c.id}>
                    {i < joinedCount ? (
                      <>
                        <img src={contestantPhoto(c)} alt={c.name} />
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
                <div style={{ width: `${(joinedCount / Math.max(1, competitionRoster.length - 1)) * 100}%` }} />
              </div>
              <p className="joining-note">Finding opponents for your race...</p>
            </section>
          )}

          {phase === "countdown" && (
            <section className="countdown-panel">
              <div className="joining-live"><Wifi size={17} /> ALL {competitionRoster.length} RACERS READY</div>
              <p>RACE STARTING IN</p>
              <div className="big-countdown">{countdown}</div>
              <h2>GET READY!</h2>
              <div className="countdown-players">
                {competitionRoster.map(c => (
                  <img key={c.id} src={contestantPhoto(c)} alt={c.name} />
                ))}
              </div>
            </section>
          )}

          {(phase === "racing" || phase === "finished") && (
            <>
              <section className="race-status">
                <div><Timer /><strong>{minutes}:{secs}</strong><small>RACE TIME</small></div>
                <div><Zap /><strong>{votes}</strong><small>YOUR TAPS</small></div>
                <div><Users /><strong>{competitionRoster.length}</strong><small>RACERS</small></div>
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
                      <img src={contestantPhoto(c)} alt={c.name} />
                      <strong>{c.name}</strong>
                      {c.id === selected && <Crown size={17} color="#efc45d" />}
                    </div>

                    <div className="track">
                      <div className="track-line" />
                      <div
                        className="racer"
                        style={{ left: `${Math.min(progress[c.id] || 0, 91)}%` }}
                      >
                        <img src={contestantPhoto(c)} alt={c.name} />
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
              <img src={contestantPhoto(winner)} alt={winner.name} />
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
