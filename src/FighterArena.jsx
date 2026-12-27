import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Swords, RotateCcw, Trophy } from "lucide-react";
import "./FighterArena.css";



const WIDTH = 960;
const HEIGHT = 540;

function fighter(x, facing, color, accent) {
  return {
    x, y: 0, vx: 0, vy: 0, facing, hp: 100,
    color, accent, action: "idle", actionTime: 0,
    attack: "", cooldown: 0, flash: 0, block: false,
    jump: false, crouch: false, wins: 0,
  };
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function drawFighter(ctx, f, time) {
  const x = f.x;
  const floor = 435 - f.y;
  const moving = Math.abs(f.vx) > 0.4;
  const bob = f.action === "hit" ? 5 : moving ? Math.sin(time * 0.018) * 4 : Math.sin(time * 0.004) * 2;
  const crouch = f.crouch ? 15 : 0;
  const punch = f.attack === "punch" && f.actionTime > 0;
  const kick = f.attack === "kick" && f.actionTime > 0;
  const guard = f.block;
  const flip = f.facing;

  ctx.save();
  ctx.translate(x, floor + bob);
  const scale = f.scale || 1.7;
  ctx.scale(flip * scale, scale);

  // Ground shadow
  ctx.fillStyle = "rgba(0,0,0,.42)";
  ctx.beginPath();
  ctx.ellipse(0, 3, 48, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#171923";
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(-10, -52 + crouch);
  ctx.lineTo(-19, -22);
  ctx.lineTo(-27 + (moving ? Math.sin(time * .02) * 8 : 0), -5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, -52 + crouch);
  ctx.lineTo(23, -23);
  ctx.lineTo(30, -5);
  ctx.stroke();

  ctx.strokeStyle = f.color;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-10, -51 + crouch);
  ctx.lineTo(-19, -23);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, -51 + crouch);
  ctx.lineTo(23, -23);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = "#111827";
  rounded(ctx, -40, -10, 27, 11, 5);
  rounded(ctx, 17, -10, 29, 11, 5);

  // Body
  ctx.fillStyle = f.color;
  ctx.beginPath();
  ctx.moveTo(-19, -112 + crouch);
  ctx.quadraticCurveTo(-26, -96 + crouch, -19, -52 + crouch);
  ctx.lineTo(20, -52 + crouch);
  ctx.quadraticCurveTo(27, -95 + crouch, 18, -112 + crouch);
  ctx.closePath();
  ctx.fill();

  // Chest highlight
  ctx.strokeStyle = "rgba(255,255,255,.22)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, -104 + crouch);
  ctx.lineTo(-5, -72 + crouch);
  ctx.stroke();

  // Belt
  ctx.fillStyle = f.accent;
  ctx.fillRect(-19, -61 + crouch, 39, 7);
  ctx.fillRect(4, -59 + crouch, 5, 22);

  // Neck and contestant portrait
  ctx.fillStyle = "#a86f4e";
  ctx.fillRect(-7, -124 + crouch, 15, 17);

  if (f.faceImage && f.faceImage.complete && f.faceImage.naturalWidth > 0) {
    ctx.save();

    const img = f.faceImage;
    const targetRatio = 46 / 52;
    const sourceRatio = img.naturalWidth / img.naturalHeight;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;

    if (sourceRatio > targetRatio) {
      sw = img.naturalHeight * targetRatio;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / targetRatio;
      sy = (img.naturalHeight - sh) / 2;
    }

    ctx.beginPath();
    ctx.ellipse(1, -140 + crouch, 23, 26, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, sx, sy, sw, sh, -22, -166 + crouch, 46, 52);
    ctx.restore();

    ctx.strokeStyle = f.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(1, -140 + crouch, 23, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = f.flash > 0 ? "#fff" : "#c58d68";
    ctx.beginPath();
    ctx.ellipse(1, -139 + crouch, 16, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#171923";
    ctx.beginPath();
    ctx.arc(0, -145 + crouch, 16, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = f.accent;
    ctx.fillRect(-15, -147 + crouch, 30, 5);

    ctx.fillStyle = "#171923";
    ctx.fillRect(7, -140 + crouch, 3, 3);
  }

  // Rear arm
  ctx.strokeStyle = "#a86f4e";
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-15, -105 + crouch);
  ctx.lineTo(-31, -81 + crouch);
  ctx.lineTo(-24, -70 + crouch);
  ctx.stroke();

  // Front arm and attack movement
  const armEnd = punch ? 68 : guard ? 2 : 30;
  const armY = punch ? -105 : guard ? -126 : -78;
  ctx.strokeStyle = f.color;
  ctx.lineWidth = 19;
  ctx.beginPath();
  ctx.moveTo(15, -105 + crouch);
  ctx.lineTo(armEnd * .45, -104 + crouch);
  ctx.lineTo(armEnd, armY + crouch);
  ctx.stroke();

  ctx.strokeStyle = "#c58d68";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(armEnd - 2, armY + crouch);
  ctx.lineTo(armEnd + 9, armY + crouch);
  ctx.stroke();

  // Kick animation
  if (kick) {
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(10, -54 + crouch);
    ctx.lineTo(37, -46);
    ctx.lineTo(83, -68);
    ctx.stroke();
    ctx.fillStyle = "#111827";
    rounded(ctx, 76, -76, 22, 14, 5);
  }

  // Blocking forearm
  if (guard) {
    ctx.strokeStyle = "#c58d68";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(14, -110 + crouch);
    ctx.lineTo(25, -137 + crouch);
    ctx.stroke();
  }

  ctx.restore();
}

function drawArena(ctx) {
  const wall = ctx.createLinearGradient(0, 0, 0, 370);
  wall.addColorStop(0, "#111827");
  wall.addColorStop(.55, "#342a35");
  wall.addColorStop(1, "#171923");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Gold luxury wall panels
  for (let i = 0; i < 7; i++) {
    const x = 28 + i * 150;
    ctx.fillStyle = "rgba(218,174,91,.10)";
    ctx.fillRect(x, 48, 112, 260);
    ctx.strokeStyle = "rgba(231,190,112,.65)";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 48, 112, 260);
  }

  // Bigg Boss feature screen
  ctx.fillStyle = "#080b12";
  rounded(ctx, 350, 65, 260, 145, 12);
  ctx.strokeStyle = "#d4a653";
  ctx.lineWidth = 4;
  ctx.strokeRect(350, 65, 260, 145);

  const screenGlow = ctx.createRadialGradient(480, 130, 5, 480, 130, 150);
  screenGlow.addColorStop(0, "rgba(65,130,190,.5)");
  screenGlow.addColorStop(1, "rgba(15,25,45,.1)");
  ctx.fillStyle = screenGlow;
  ctx.fillRect(355, 70, 250, 135);

  // Decorative arena emblem — no branding or text
  ctx.strokeStyle = "rgba(245,209,140,.9)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(480, 132, 34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "rgba(245,209,140,.95)";
  ctx.beginPath();
  ctx.moveTo(480, 105);
  ctx.lineTo(501, 132);
  ctx.lineTo(480, 159);
  ctx.lineTo(459, 132);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#172033";
  ctx.beginPath();
  ctx.arc(480, 132, 9, 0, Math.PI * 2);
  ctx.fill();

  // Ceiling spotlights
  for (let i = 0; i < 7; i++) {
    const x = 75 + i * 135;
    const glow = ctx.createRadialGradient(x, 25, 2, x, 130, 105);
    glow.addColorStop(0, "rgba(255,218,150,.25)");
    glow.addColorStop(1, "rgba(255,218,150,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 105, 0, 210, 250);
    ctx.fillStyle = "#ffe0a0";
    rounded(ctx, x - 20, 17, 40, 6, 3);
  }

  // Living room sofas
  function sofa(x, y, flip = false) {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);

    ctx.fillStyle = "#171b28";
    rounded(ctx, -100, -58, 200, 78, 16);
    ctx.fillStyle = "#76502f";
    rounded(ctx, -94, -64, 188, 52, 13);
    ctx.fillStyle = "#b88b50";
    rounded(ctx, -88, -60, 176, 12, 6);
    ctx.fillStyle = "#282d3b";
    rounded(ctx, -87, -42, 174, 48, 12);
    ctx.fillStyle = "#d4a653";
    ctx.fillRect(-94, 16, 12, 17);
    ctx.fillRect(82, 16, 12, 17);
    ctx.restore();
  }

  sofa(135, 315);
  sofa(825, 315, true);

  // Polished luxury floor
  const floor = ctx.createLinearGradient(0, 340, 0, HEIGHT);
  floor.addColorStop(0, "#49352f");
  floor.addColorStop(.45, "#241c20");
  floor.addColorStop(1, "#090c13");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 340, WIDTH, 200);

  ctx.strokeStyle = "rgba(226,184,105,.19)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 100, 340);
    ctx.lineTo(480 + (i - 6) * 150, 540);
    ctx.stroke();
  }

  const spotlight = ctx.createRadialGradient(480, 350, 15, 480, 350, 420);
  spotlight.addColorStop(0, "rgba(255,214,145,.15)");
  spotlight.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = spotlight;
  ctx.fillRect(0, 180, WIDTH, 360);
  ctx.textAlign = "start";
}

export default function FighterArena({ roster = [], contestantPhoto, onBack }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const portraitImagesRef = useRef({});
  const controlsRef = useRef({
    left: false, right: false, punch: false, kick: false, block: false,
  });

  const [mode, setMode] = useState("select");
  const [selectedIds, setSelectedIds] = useState(() => roster.map(c => c.id));
  const [playerId, setPlayerId] = useState(null);
  const [champion, setChampion] = useState(null);
  const [eliminated, setEliminated] = useState([]);
  const [fighterStatus, setFighterStatus] = useState([]);
  const [timeLeft, setTimeLeft] = useState(90);

  const contestants = roster.map((c, index) => ({
    ...c,
    color: ["#e8e8e8", "#dc2626", "#252b3c", "#d97706", "#2563eb", "#9333ea"][index % 6],
    accent: "#d5a441",
  }));

  const selectedContestants = contestants.filter(c => selectedIds.includes(c.id));

  const getPortrait = (person) => {
    if (!person || !contestantPhoto) return "";
    return contestantPhoto(person) || "";
  };

  const loadPortrait = (person) => {
    if (!person || portraitImagesRef.current[person.id]) return;
    const url = getPortrait(person);
    if (!url) return;
    const img = new Image();
    img.onload = () => { portraitImagesRef.current[person.id] = img; };
    img.src = url;
  };

  const portrait = (person) => getPortrait(person);

  const toggleContestant = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(current => current.filter(item => item !== id));
      if (playerId === id) setPlayerId(null);
    } else {
      setSelectedIds(current => [...current, id]);
    }
  };

  const choosePlayer = (id) => {
    setPlayerId(id);
    setSelectedIds(current =>
      current.includes(id) ? current : [...current, id]
    );
  };

  const startBattle = () => {
    if (selectedContestants.length < 2 || !playerId) return;

    portraitImagesRef.current = {};
    selectedContestants.forEach(loadPortrait);

    const fighters = selectedContestants.map((person, index) => {
      const body = fighter(
        105 + (index * (750 / Math.max(1, selectedContestants.length - 1))),
        index % 2 === 0 ? 1 : -1,
        person.color,
        person.accent
      );
      body.scale = selectedContestants.length >= 6
        ? 1.0
        : selectedContestants.length >= 4
          ? 1.2
          : 1.35;
      body.y = 0;
      return {
        person,
        body,
        alive: true,
        isPlayer: person.id === playerId,
      };
    });

    gameRef.current = {
      fighters,
      elapsed: 0,
      finished: false,
      eliminated: [],
    };

    controlsRef.current = {
      left: false, right: false, punch: false, kick: false, block: false,
    };

    setChampion(null);
    setEliminated([]);
    setTimeLeft(90);
    setFighterStatus(fighters.map(f => ({
      id: f.person.id, name: f.person.name, hp: 100, alive: true, isPlayer: f.isPlayer,
    })));
    setMode("fight");
  };

  const exitBattle = () => {
    gameRef.current = null;
    controlsRef.current = {
      left: false, right: false, punch: false, kick: false, block: false,
    };
    setChampion(null);
    setMode("select");
  };

  const setControl = (name, active, event) => {
    if (event?.preventDefault) event.preventDefault();
    controlsRef.current[name] = active;
  };

  useEffect(() => {
    if (mode !== "fight") return undefined;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return undefined;

    let frame;
    let previous = 0;
    let hudTick = 0;

    const nearestEnemy = (fighterEntry, fighters) => {
      let nearest = null;
      let best = Infinity;
      fighters.forEach(other => {
        if (!other.alive || other === fighterEntry) return;
        const gap = Math.abs(other.body.x - fighterEntry.body.x);
        if (gap < best) {
          best = gap;
          nearest = other;
        }
      });
      return nearest;
    };

    const attack = (attacker, target, kind) => {
      const body = attacker.body;
      if (!target || body.cooldown > 0 || !attacker.alive) return;

      body.attack = kind;
      body.actionTime = kind === "kick" ? 0.42 : 0.3;
      body.cooldown = kind === "kick" ? 0.75 : 0.48;

      const gap = Math.abs(body.x - target.body.x);
      const reach = kind === "kick" ? 145 : 115;

      if (gap < reach) {
        if (!target.body.block) {
          target.body.hp = Math.max(0, target.body.hp - (kind === "kick" ? 14 : 9));
          target.body.flash = 0.2;
          target.body.vx = body.facing * 95;
        } else {
          target.body.hp = Math.max(0, target.body.hp - 2);
        }
      }
    };

    const draw = (now) => {
      if (!previous) previous = now;
      const g = gameRef.current;
      if (!g || g.finished) return;

      const dt = Math.min((now - previous) / 1000, 0.04);
      previous = now;
      g.elapsed += dt;

      const fighters = g.fighters;
      const player = fighters.find(f => f.isPlayer && f.alive);
      const controls = controlsRef.current;

      fighters.forEach(entry => {
        if (!entry.alive) return;
        const b = entry.body;
        b.cooldown = Math.max(0, b.cooldown - dt);
        b.actionTime = Math.max(0, b.actionTime - dt);
        b.flash = Math.max(0, b.flash - dt);
        b.vx = 0;
        b.block = false;
        b.crouch = false;
      });

      // Human-controlled fighter.
      if (player) {
        const b = player.body;
        const target = nearestEnemy(player, fighters);

        if (target) b.facing = b.x < target.body.x ? 1 : -1;

        if (controls.left) {
          b.vx = -190;
          b.x -= 190 * dt;
        }
        if (controls.right) {
          b.vx = 190;
          b.x += 190 * dt;
        }
        b.block = controls.block;

        if (controls.punch && b.cooldown <= 0) attack(player, target, "punch");
        if (controls.kick && b.cooldown <= 0) attack(player, target, "kick");
      }

      // Every other contestant fights using AI.
      fighters.forEach(entry => {
        if (!entry.alive || entry.isPlayer) return;
        const b = entry.body;
        const target = nearestEnemy(entry, fighters);
        if (!target) return;

        const gap = Math.abs(target.body.x - b.x);
        b.facing = b.x < target.body.x ? 1 : -1;

        if (gap > 100) {
          const direction = target.body.x > b.x ? 1 : -1;
          b.vx = direction * 95;
          b.x += b.vx * dt;
        } else {
          b.block = Math.random() < 0.025;
          if (b.cooldown <= 0 && Math.random() < 0.12) {
            attack(entry, target, Math.random() < 0.68 ? "punch" : "kick");
          }
        }
      });

      // Keep fighters inside the arena and separate overlapping bodies.
      fighters.forEach(entry => {
        if (!entry.alive) return;
        entry.body.x = Math.max(55, Math.min(905, entry.body.x));
      });

      for (let i = 0; i < fighters.length; i++) {
        const a = fighters[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < fighters.length; j++) {
          const b = fighters[j];
          if (!b.alive) continue;
          const gap = Math.abs(a.body.x - b.body.x);
          if (gap < 48) {
            const push = (48 - gap) / 2;
            const direction = a.body.x <= b.body.x ? 1 : -1;
            a.body.x -= direction * push;
            b.body.x += direction * push;
          }
        }
      }

      fighters.forEach(entry => {
        if (!entry.alive) return;
        const b = entry.body;
        b.attack = b.actionTime > 0 ? b.attack : "";
        b.action = b.flash > 0 ? "hit" : "idle";

        if (b.hp <= 0) {
          entry.alive = false;
          g.eliminated.push({
            id: entry.person.id,
            name: entry.person.name,
            order: g.eliminated.length + 1,
          });
        }
      });

      drawArena(ctx);

      // Draw eliminated contestants as a subdued marker along the arena edge.
      fighters.forEach(entry => {
        if (!entry.alive) return;
        const b = entry.body;
        b.faceImage = portraitImagesRef.current[entry.person.id] || null;
        drawFighter(ctx, b, now);

        ctx.save();
        ctx.font = "bold 13px Arial";
        ctx.textAlign = "center";
        ctx.fillStyle = entry.isPlayer ? "#6bd2ff" : "#f5d38b";
        ctx.fillText(entry.isPlayer ? `YOU: ${entry.person.name}` : entry.person.name, b.x, 475);
        ctx.restore();

        if (b.flash > 0) {
          ctx.fillStyle = "rgba(255,225,130,.8)";
          ctx.beginPath();
          ctx.arc(b.x, 300, 14 + Math.random() * 8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      hudTick += dt;
      if (hudTick > 0.15) {
        hudTick = 0;
        const remaining = Math.max(0, 90 - Math.floor(g.elapsed));
        setTimeLeft(remaining);
        setEliminated([...g.eliminated]);
        setFighterStatus(fighters.map(entry => ({
          id: entry.person.id,
          name: entry.person.name,
          hp: Math.round(entry.body.hp),
          alive: entry.alive,
          isPlayer: entry.isPlayer,
        })));

        const survivors = fighters.filter(entry => entry.alive);
        if (survivors.length <= 1 || remaining <= 0) {
          g.finished = true;
          const winner = survivors.length === 1
            ? survivors[0]
            : fighters.filter(entry => entry.alive)
                .sort((a, b) => b.body.hp - a.body.hp)[0];

          if (winner) setChampion(winner.person);
          setEliminated([...g.eliminated]);
          setMode("champion");
          return;
        }
      }

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [mode]);

  return (
    <main className={`fighter-arena ${mode !== "select" ? "fighter-fullscreen" : ""}`}>
      <header className="fighter-header">
        <button className="fighter-back" onClick={mode === "select" ? onBack : exitBattle}>
          <ArrowLeft /> {mode === "select" ? "BACK" : "EXIT"}
        </button>
        <div>
          <span>ULTIMATE COMBAT</span>
          <h1>FIGHTER ARENA</h1>
        </div>
        <Swords size={25} />
      </header>

      {mode === "select" && (
        <section className="fighter-select">
          <div className="fighter-select-title">
            <span>CHOOSE YOUR FIGHTER</span>
            <h2>BATTLE ROYALE</h2>
            <p>All selected contestants enter the arena together!</p>
          </div>

          <div className="fighter-roster-grid">
            {contestants.map(person => {
              const chosen = selectedIds.includes(person.id);
              const isPlayer = playerId === person.id;
              return (
                <div
                  key={person.id}
                  className={`fighter-roster-card ${chosen ? "chosen" : ""} ${isPlayer ? "my-player" : ""}`}
                >
                  <div className="fighter-roster-photo">
                    {portrait(person)
                      ? <img src={portrait(person)} alt={person.name} />
                      : <span>🥊</span>}
                  </div>
                  <strong>{person.name}</strong>
                  <small>{isPlayer ? "⭐ YOUR PLAYER" : chosen ? "CPU FIGHTER" : "NOT SELECTED"}</small>
                  <div className="fighter-roster-actions">
                    <button type="button" onClick={() => toggleContestant(person.id)}>
                      {chosen ? "REMOVE" : "ADD"}
                    </button>
                    <button
                      type="button"
                      className={isPlayer ? "player-selected" : ""}
                      onClick={() => choosePlayer(person.id)}
                    >
                      {isPlayer ? "✓ MY PLAYER" : "MAKE MY PLAYER"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="fighter-selection-footer">
            <span>{selectedIds.length} FIGHTERS SELECTED · {playerId ? `PLAYER: ${contestants.find(c => c.id === playerId)?.name || ""}` : "CHOOSE YOUR PLAYER"}</span>
            <button
              className="fighter-start"
              disabled={selectedContestants.length < 2 || !playerId}
              onClick={startBattle}
            >
              <Swords /> START ALL-IN BATTLE
            </button>
            {selectedContestants.length < 2 && (
              <small>{!playerId ? "First choose MAKE MY PLAYER." : "Select at least 2 contestants."}</small>
            )}
          </div>
        </section>
      )}

      {mode === "fight" && (
        <section className="fighter-battle fighter-battle-royale">
          <div className="fighter-tournament-label">
            <strong>LAST FIGHTER STANDING</strong>
            <span>TIME: {timeLeft}s</span>
            <span>ALIVE: {fighterStatus.filter(f => f.alive).length}</span>
          </div>

          <div className="fighter-canvas-wrap">
            <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} />
          </div>

          <div className="fighter-status-grid">
            {fighterStatus.map(person => (
              <div className={`fighter-status-chip ${person.alive ? "" : "out"} ${person.isPlayer ? "human" : ""}`} key={person.id}>
                <strong>{person.name}{person.isPlayer ? " (YOU)" : ""}</strong>
                <span>{person.alive ? `${person.hp}% HP` : "ELIMINATED"}</span>
                <div><i style={{ width: `${person.alive ? person.hp : 0}%` }} /></div>
              </div>
            ))}
          </div>

          {eliminated.length > 0 && (
            <div className="fighter-eliminated-list">
              <strong>ELIMINATED</strong>
              {eliminated.map(person => (
                <span key={person.id}>{person.order}. {person.name}</span>
              ))}
            </div>
          )}

          <div className="fighter-controls fighter-royale-controls">
            <div className="fighter-movement">
              <button
                aria-label="Move left"
                onPointerDown={e => setControl("left", true, e)}
                onPointerUp={e => setControl("left", false, e)}
                onPointerLeave={e => setControl("left", false, e)}
                onContextMenu={e => e.preventDefault()}
              >◀</button>
              <button
                aria-label="Move right"
                onPointerDown={e => setControl("right", true, e)}
                onPointerUp={e => setControl("right", false, e)}
                onPointerLeave={e => setControl("right", false, e)}
                onContextMenu={e => e.preventDefault()}
              >▶</button>
            </div>
            <div className="fighter-attacks">
              <button className="block-control" onPointerDown={e => setControl("block", true, e)} onPointerUp={e => setControl("block", false, e)} onPointerLeave={e => setControl("block", false, e)}>
                <span>🛡</span> BLOCK
              </button>
              <button className="punch-control" onPointerDown={e => setControl("punch", true, e)} onPointerUp={e => setControl("punch", false, e)} onPointerLeave={e => setControl("punch", false, e)}>
                <span>👊</span> PUNCH
              </button>
              <button className="kick-control" onPointerDown={e => setControl("kick", true, e)} onPointerUp={e => setControl("kick", false, e)} onPointerLeave={e => setControl("kick", false, e)}>
                <span>🦶</span> KICK
              </button>
            </div>
          </div>
        </section>
      )}

      {mode === "champion" && champion && (
        <section className="fighter-champion">
          <Trophy className="fighter-trophy-icon" />
          <span>BATTLE ROYALE CHAMPION</span>
          <h2>LAST FIGHTER STANDING</h2>
          <div className="fighter-champion-photo">
            {portrait(champion)
              ? <img src={portrait(champion)} alt={champion.name} />
              : <span>🏆</span>}
          </div>
          <h1>{champion.name}</h1>
          <p>ULTIMATE ARENA WINNER</p>

          {eliminated.length > 0 && (
            <div className="fighter-final-eliminated">
              <strong>ELIMINATION RESULTS</strong>
              {eliminated.map(person => (
                <span key={person.id}>{person.order}. {person.name} — ELIMINATED</span>
              ))}
            </div>
          )}

          <button className="fighter-start" onClick={exitBattle}>
            <RotateCcw /> PLAY AGAIN
          </button>
        </section>
      )}
    </main>
  );
}
