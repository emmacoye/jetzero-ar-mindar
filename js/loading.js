(function (global) {
  var FACTS = [
    "JetZero's blended wing body uses up to 50% less fuel than conventional aircraft",
    "The BWB design eliminates the traditional fuselage, merging wings and body into one lift surface",
    "JetZero is backed by the U.S. Air Force and Department of Defense",
    "A full-scale demonstrator aircraft is planned to fly by 2027",
    "The BWB configuration can carry more passengers with significantly lower emissions",
    "JetZero's design could reduce CO₂ emissions by nearly half compared to today's jets",
    "The blended wing body concept has been studied by NASA for decades — JetZero is making it real",
  ];

  function attachFactTicker(factEl) {
    if (!factEl) {
      return function () {};
    }
    var i = 0;
    var timer = null;
    var stopped = false;
    function show(text) {
      factEl.classList.remove("visible", "exit");
      factEl.textContent = text;
      void factEl.offsetWidth;
      factEl.classList.add("visible");
    }
    function next() {
      if (stopped) return;
      factEl.classList.remove("visible");
      factEl.classList.add("exit");
      setTimeout(function () {
        if (stopped) return;
        i = (i + 1) % FACTS.length;
        factEl.classList.remove("exit");
        show(FACTS[i]);
      }, 500);
    }
    show(FACTS[0]);
    timer = setInterval(next, 6000);
    return function stopFactTicker() {
      stopped = true;
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };
  }

  function attachPlaneSpinner(canvas) {
    if (!canvas) {
      return function () {};
    }
    var W = 48;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(W * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = W + "px";
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    var cx = W / 2;
    var cy = W / 2;
    var R = W * 0.27;
    var sw = W * 0.065;
    var gap = W * 0.16;
    var s = W * 0.012;
    var ARC = 1.65 * Math.PI;
    var DUR = 2500;
    var raf = 0;
    var stopped = false;

    function drawPlane(x, y, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(s, s);
      ctx.fillStyle = "#FF4400";
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.bezierCurveTo(6, -2, 0, -5, -3, -10);
      ctx.bezierCurveTo(-4, -13, -7, -13, -8, -11);
      ctx.bezierCurveTo(-9, -9, -7, -5, -5, -2);
      ctx.bezierCurveTo(-6, -1, -7, 0, -6, 0);
      ctx.bezierCurveTo(-7, 0, -6, 1, -5, 2);
      ctx.bezierCurveTo(-7, 5, -9, 9, -8, 11);
      ctx.bezierCurveTo(-7, 13, -4, 13, -3, 10);
      ctx.bezierCurveTo(0, 5, 6, 2, 10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function draw(ts) {
      if (stopped) return;
      var angle = ((ts % DUR) / DUR) * Math.PI * 2;
      var endAngle = angle + ARC;
      var x0 = cx + R * Math.cos(angle);
      var y0 = cy + R * Math.sin(angle);
      var x1 = cx + R * Math.cos(endAngle);
      var y1 = cy + R * Math.sin(endAngle);
      var ta = endAngle + Math.PI / 2;
      var px = x1 + Math.cos(ta) * gap;
      var py = y1 + Math.sin(ta) * gap;

      ctx.clearRect(0, 0, W, W);
      var grad = ctx.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, "rgba(255,68,0,0)");
      grad.addColorStop(0.3, "rgba(255,68,0,0.35)");
      grad.addColorStop(1, "rgba(255,68,0,1)");
      ctx.beginPath();
      ctx.arc(cx, cy, R, angle, endAngle);
      ctx.strokeStyle = grad;
      ctx.lineWidth = sw;
      ctx.lineCap = "butt";
      ctx.stroke();
      drawPlane(px, py, ta);
      raf = global.requestAnimationFrame(draw);
    }

    raf = global.requestAnimationFrame(draw);

    return function stopPlaneSpinner() {
      stopped = true;
      global.cancelAnimationFrame(raf);
    };
  }

  function initSplashLoadingChrome() {
    var factEl = document.getElementById("factText");
    var canvas = document.getElementById("splashSpinner");
    var loadingEl = document.getElementById("splashLoading");
    if (!factEl || !canvas || !loadingEl) return;
    var stopFacts = attachFactTicker(factEl);
    var stopPlane = attachPlaneSpinner(canvas);
    loadingEl._stopJetZeroSplashChrome = function () {
      stopFacts();
      stopPlane();
    };
  }

  global.JetZeroLoadingChrome = {
    FACTS: FACTS,
    attachFactTicker: attachFactTicker,
    attachPlaneSpinner: attachPlaneSpinner,
    initSplashLoadingChrome: initSplashLoadingChrome,
  };
})(window);
