const Game = (() => {
  // Config
  const TOTAL_ROUNDS = 5;
  const COOK_SPEED_BASE = 0.12; 
  const COOK_SPEED_VARIANCE = 0.06;

  // Scoring thresholds
  const ZONES = {
    raw:     { min: 0,  max: 30  },
    perfect: { min: 31, max: 70  },
    good:    { min: 50, max: 70  }, 
    burned:  { min: 71, max: 100 },
  };

  const POINTS = {
    raw:     0,
    good:    50,
    perfect: 100,
    burned:  10,
  };

  const RANKS = [
    { min: 0,   max: 99,  label: 'Beginner',    message: 'Keep practicing - every great chef starts somewhere.' },
    { min: 100, max: 249, label: 'Skilled',      message: 'Not bad. You have a feel for the heat. Keep refining.' },
    { min: 250, max: 399, label: 'Pro',          message: 'Strong performance. Your timing is sharp and consistent.' },
    { min: 400, max: 500, label: 'Master Chef',  message: 'Flawless. You have mastered the grill. RY Kitchen is yours.' },
  ];

  // State
  let progress = 0;
  let score = 0;
  let round = 1;
  let cookSpeed = COOK_SPEED_BASE;
  let animFrame = null;
  let isRunning = false;
  let isServed = false;

  // DOM refs
  const els = {
    cookFill:     () => document.getElementById('cookBarFill'),
    cookIndicator:() => document.getElementById('cookBarIndicator'),
    cookPercent:  () => document.getElementById('cookPercent'),
    serveBtn:     () => document.getElementById('serveBtn'),
    scoreDisplay: () => document.getElementById('scoreDisplay'),
    roundDisplay: () => document.getElementById('roundDisplay'),
    roundsLeft:   () => document.getElementById('roundsLeft'),
    lastPoints:   () => document.getElementById('lastPoints'),
    feedbackLabel:() => document.getElementById('feedbackLabel'),
    feedbackPoints:() => document.getElementById('feedbackPoints'),
    heatRing:     () => document.getElementById('heatRing'),
    steakBody:    () => document.getElementById('steakBody'),
    grill1:       () => document.getElementById('grill1'),
    grill2:       () => document.getElementById('grill2'),
    grill3:       () => document.getElementById('grill3'),
    startScreen:  () => document.getElementById('startScreen'),
    endScreen:    () => document.getElementById('endScreen'),
    endScore:     () => document.getElementById('endScore'),
    rankBadge:    () => document.getElementById('rankBadge'),
    rankMessage:  () => document.getElementById('rankMessage'),
  };

  function updateSteakVisual(p) {
    const body = els.steakBody();
    const g1 = els.grill1();
    const g2 = els.grill2();
    const g3 = els.grill3();

    let color, grillOpacity;

    if (p <= 30) {
      // Raw: pink-red
      color = `rgb(${lerp(210, 180, p / 30)}, ${lerp(120, 80, p / 30)}, ${lerp(100, 70, p / 30)})`;
      grillOpacity = 0;
    } else if (p <= 70) {
      // Perfect: rich brown
      const t = (p - 30) / 40;
      color = `rgb(${lerp(180, 100, t)}, ${lerp(80, 45, t)}, ${lerp(70, 20, t)})`;
      grillOpacity = t * 0.6;
    } else {
      // Burned: near black
      const t = (p - 70) / 30;
      color = `rgb(${lerp(100, 35, t)}, ${lerp(45, 20, t)}, ${lerp(20, 10, t)})`;
      grillOpacity = 0.6 + t * 0.3;
    }

    body.style.fill = color;
    const grillColor = `rgba(30,15,5,${grillOpacity})`;
    g1.style.stroke = grillColor;
    g2.style.stroke = grillColor;
    g3.style.stroke = grillColor;
  }

  function lerp(a, b, t) {
    return Math.round(a + (b - a) * Math.clamp(t, 0, 1));
  }

  Math.clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  function loop() {
    if (!isRunning) return;

    progress = Math.min(progress + cookSpeed, 100);

    // Update bar
    els.cookFill().style.width = progress + '%';
    els.cookIndicator().style.left = progress + '%';
    els.cookPercent().textContent = Math.floor(progress) + '%';

    // Update steak visual
    updateSteakVisual(progress);

    if (progress >= 100) {
      // Auto-burned if player never served
      finishRound();
      return;
    }

    animFrame = requestAnimationFrame(loop);
  }

  function getResult(p) {
    if (p <= 30) return 'raw';
    if (p >= 71) return 'burned';
    // Within perfect zone: 50-70 = perfect, 31-49 = good
    if (p >= 50) return 'perfect';
    return 'good';
  }

  function showFeedback(result, points) {
    const label = els.feedbackLabel();
    const pts = els.feedbackPoints();

    const labels = {
      raw:     'Too Raw!',
      good:    'Good Cook',
      perfect: 'Perfect!',
      burned:  'Burned!',
    };

    label.textContent = labels[result];
    label.className = 'feedback-label ' + (result === 'good' ? 'good' : result);

    pts.textContent = '+' + points + ' points';

    // Trigger animation
    requestAnimationFrame(() => {
      label.classList.add('show');
      pts.classList.add('show');
    });

    setTimeout(() => {
      label.classList.remove('show');
      pts.classList.remove('show');
    }, 1800);
  }

  function finishRound() {
    isRunning = false;
    isServed = true;
    cancelAnimationFrame(animFrame);

    const result = getResult(progress);
    const points = POINTS[result];

    score += points;
    els.scoreDisplay().textContent = score;
    els.lastPoints().textContent = '+' + points;

    showFeedback(result, points);
    els.serveBtn().disabled = true;
    els.heatRing().classList.remove('active');

    if (round >= TOTAL_ROUNDS) {
      setTimeout(showEndScreen, 2000);
    } else {
      setTimeout(nextRound, 2000);
    }
  }

  function nextRound() {
    round++;
    progress = 0;
    isServed = false;

    // Slightly increase speed each round
    cookSpeed = COOK_SPEED_BASE + (round - 1) * 0.015 + (Math.random() * COOK_SPEED_VARIANCE);

    els.roundDisplay().textContent = round;
    els.roundsLeft().textContent = TOTAL_ROUNDS - round + 1;
    els.serveBtn().disabled = false;
    els.heatRing().classList.add('active');

    updateSteakVisual(0);
    els.cookFill().style.width = '0%';
    els.cookIndicator().style.left = '0%';
    els.cookPercent().textContent = '0%';

    isRunning = true;
    animFrame = requestAnimationFrame(loop);
  }

  function showEndScreen() {
    const totalScore = score;
    const rank = RANKS.find(r => totalScore >= r.min && totalScore <= r.max)
                 || RANKS[RANKS.length - 1];

    els.endScore().textContent = totalScore;
    els.rankBadge().textContent = rank.label;
    els.rankMessage().textContent = rank.message;
    els.endScreen().classList.add('active');
  }

  function start() {
    score = 0;
    round = 1;
    progress = 0;
    isServed = false;
    cookSpeed = COOK_SPEED_BASE + (Math.random() * COOK_SPEED_VARIANCE);

    els.startScreen().classList.remove('active');
    els.scoreDisplay().textContent = '0';
    els.roundDisplay().textContent = '1';
    els.roundsLeft().textContent = TOTAL_ROUNDS;
    els.lastPoints().textContent = '-';
    els.serveBtn().disabled = false;
    els.heatRing().classList.add('active');

    updateSteakVisual(0);

    isRunning = true;
    animFrame = requestAnimationFrame(loop);
  }

  function serve() {
    if (!isRunning || isServed) return;
    finishRound();
  }

  function restart() {
    els.endScreen().classList.remove('active');
    cancelAnimationFrame(animFrame);
    start();
  }

  return { start, serve, restart };
})();
