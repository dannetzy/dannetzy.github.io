/**
 * Monkeytype profile embed
 * Fetches a profile from the Monkeytype API and fills the .mt-compact-card markup.
 */

const MT_ENDPOINT = "https://api.mdannefebrian.workers.dev/monkeytype";

// Which personal bests to show: [element-id suffix, mode, mode2]
const MT_BESTS = [
  ["15", "time", "15"],
  ["60", "time", "60"],
  ["10", "words", "10"],
];

/* ---------- helpers ---------- */

const $ = (id) => document.getElementById(id);

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value;
}

function setTooltip(id, value, position = 'up') {
  const el = $(id);
  if (el) {
    el.ariaLabel = value;
    el.dataset.balloonPos = position;
  }
}

const fmtDate = (ts) =>
  new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function fmtDuration(totalSeconds) {
  const s = Math.floor(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}

/** Monkeytype level formulas (xp needed for a level = 49 * (level - 1) + 100) */
const xpForLevel = (level) => 49 * (level - 1) + 100;
const totalXpToReach = (level) => 100 * (level - 1) + (49 * (level - 1) * (level - 2)) / 2;

function getLevelInfo(xp) {
  const level = Math.floor((1 / 98) * (-151 + Math.sqrt(392 * xp + 22801)) + 1);
  const current = xp - totalXpToReach(level);
  const needed = xpForLevel(level);
  return { level, current, needed, percent: (current / needed) * 100 };
}

/**
 * Best result for a mode, restricted to plain "english" tests
 * (no punctuation / numbers, normal difficulty, no lazy mode).
 */
function getBest(personalBests, mode, mode2) {
  const list = personalBests?.[mode]?.[mode2] ?? [];
  const plain = list.filter(
    (r) =>
      r.language === "english" &&
      !r.punctuation &&
      !r.numbers &&
      r.difficulty === "normal" &&
      !r.lazyMode
  );
  if (!plain.length) return null;
  return plain.reduce((a, b) => (b.wpm > a.wpm ? b : a));
}

function formatNumber(num) {
    if (num >= 1000) {
        return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    }

    return num.toString();
}

/* ---------- render ---------- */

function renderProfile(data) {
  const { typingStats, details, personalBests, allTimeLbs } = data;

  // Header
  setText("mt-username", data.name);
  setText("mt-joined", `Joined ${fmtDate(data.addedAt)}`);
  setTooltip("mt-joined", `${Math.floor((Date.now() - data.addedAt) / (1000 * 60 * 60 * 24))} days ago`)

  if (data.streak > 1) {
    const streak = document.createElement('div');
    streak.classList.add('mt-account-meta');
    streak.id = 'mt-streak';
    streak.textContent = `Current streak ${data.streak} days`;
    $('mt-joined').after(streak);
    setTooltip('mt-streak', `Longest streak: ${data.maxStreak} days`);
  }

  const openBtn = document.querySelector(".mt-open-btn");
  if (openBtn) {
    openBtn.onclick = () =>
      window.open(`https://monkeytype.com/profile/${encodeURIComponent(data.name)}`, "_blank", "noopener");
  }

  if (data.discordId && data.discordAvatar) {
    const avatar = document.querySelector(".mt-avatar");
    if (avatar) {
      avatar.src = `https://cdn.discordapp.com/avatars/${data.discordId}/${data.discordAvatar}.png?size=128`;
    }
  }

  // Level / XP
  const lvl = getLevelInfo(data.xp ?? 0);
  setText("mt-level", lvl.level);
  setTooltip("mt-level", `${formatNumber(data.xp)} total xp`)

  setText("mt-xp", `${formatNumber(lvl.current)}/${formatNumber(lvl.needed)}`);
  setTooltip("mt-xp", `${lvl.current.toLocaleString()}/${lvl.needed.toLocaleString()}`);

  const bar = $("mt-xp-progress");
  if (bar) {
    bar.style.width = `${lvl.percent.toFixed(2)}%`;
    setTooltip("mt-progress-bar", `${lvl.percent.toFixed(2)}%`);
  }

  // Bio
  setText("mt-bio", details?.bio || "-");
  setText("mt-keyboard", details?.keyboard || "-");

  // Global stats
  setText("mt-started", (typingStats?.startedTests ?? 0).toLocaleString());
  setText("mt-completed", (typingStats?.completedTests ?? 0).toLocaleString());
  setText("mt-time-typing", fmtDuration(typingStats?.timeTyping ?? 0));

  const percent = Math.round(typingStats?.completedTests/typingStats?.startedTests*100);
  const restarts = (typingStats?.startedTests/typingStats?.completedTests).toFixed(1);

  setTooltip("mt-completed", `${percent}% (${restarts} restarts per completed tests)`);

  // Personal bests + leaderboards
  for (const [key, mode, mode2] of MT_BESTS) {
    const pb = getBest(personalBests, mode, mode2);

    if (pb) {
      setText(`mt-pb-${key}-wpm`, Math.round(pb.wpm));
      setText(`mt-pb-${key}-acc`, `${Math.round(pb.acc)}%`);
      setText(`mt-pb-${key}-detail-wpm`, `${parseFloat(pb.wpm.toFixed(2))} wpm`);
      setText(`mt-pb-${key}-raw`, `${parseFloat(pb.raw.toFixed(2))} raw`);
      setText(`mt-pb-${key}-detail-acc`, `${parseFloat(pb.acc.toFixed(2))}% acc`);
      setText(`mt-pb-${key}-consistency`, `${parseFloat(pb.consistency.toFixed(2))}% con`);
      setText(`mt-pb-${key}-date`, fmtDate(pb.timestamp));
    } else {
      setText(`mt-pb-${key}-wpm`, "-");
      setText(`mt-pb-${key}-acc`, "-");
      setText(`mt-pb-${key}-detail-wpm`, "- wpm");
      setText(`mt-pb-${key}-raw`, "- raw");
      setText(`mt-pb-${key}-detail-acc`, "- acc");
      setText(`mt-pb-${key}-consistency`, "- con");
      setText(`mt-pb-${key}-date`, "-");
    }

    // Leaderboard (only exists for some time modes)
    const lb = allTimeLbs?.[mode]?.[mode2]?.english;
    if (lb?.rank && lb?.count) {
      const percent = (lb.rank / lb.count) * 100;
      setText(`mt-lb-${key}-rank`, `#${lb.rank.toLocaleString()}`);
      setText(`mt-lb-${key}-percent`, `top ${parseFloat(percent.toFixed(2))}%`);
    } else {
      setText(`mt-lb-${key}-rank`, "-");
      setText(`mt-lb-${key}-percent`, "-");
    }
  }

  document.querySelectorAll('.mt-loading').forEach((el) => {
    el.classList.remove('mt-loading');
  })
}

/* ---------- load ---------- */

async function loadMonkeytypeProfile() {
  try {
    const res = await fetch(MT_ENDPOINT);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    renderProfile(json.data);
  } catch (err) {
    console.error("Failed to load Monkeytype profile:", err);
    setText("mt-joined", "Failed to load profile");
  }
}

loadMonkeytypeProfile();