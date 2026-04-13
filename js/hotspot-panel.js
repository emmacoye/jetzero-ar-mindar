(function () {
  "use strict";

  const HOTSPOTS = [
    {
      id: 1,
      title: "Production Wing",
      subtitle: "Advanced Manufacturing",
      description:
        "The production wing houses our advanced manufacturing equipment. This area operates 24/7 with automated processes and quality control systems.",
      stats: [
        { label: "Operation", value: "24/7" },
        { label: "Area", value: "120,000 sq ft" },
        { label: "Automation", value: "95%" },
      ],
      image: null,
      color: "#FF4400",
    },
    {
      id: 2,
      title: "Final Assembly",
      subtitle: "Z4 Integration Hub",
      description:
        "Where all major components come together. The final assembly line integrates the blended wing body structure with propulsion systems and avionics.",
      stats: [
        { label: "Capacity", value: "20/month" },
        { label: "Workers", value: "2,400+" },
        { label: "Target", value: "Late 2030s" },
      ],
      image: null,
      color: "#FF4400",
    },
    {
      id: 3,
      title: "Testing & QA",
      subtitle: "Quality Assurance Center",
      description:
        "State-of-the-art testing facilities ensure every component meets the highest aerospace standards before installation. Uses AI-driven inspection systems.",
      stats: [
        { label: "Standards", value: "FAA/EASA" },
        { label: "AI Inspection", value: "100%" },
        { label: "Pass Rate", value: "99.9%" },
      ],
      image: null,
      color: "#FF4400",
    },
    {
      id: 4,
      title: "R&D Center",
      subtitle: "Innovation Lab",
      description:
        "The research and development center drives continuous innovation in materials, aerodynamics, and sustainable aviation fuel compatibility.",
      stats: [
        { label: "Engineers", value: "500+" },
        { label: "Patents", value: "120+" },
        { label: "Partners", value: "Siemens, DoD" },
      ],
      image: null,
      color: "#FF4400",
    },
    {
      id: 5,
      title: "Workforce Hub",
      subtitle: "Training & Development",
      description:
        "A dedicated facility for training the next generation of aerospace workers. Partners with NC universities and technical colleges for workforce development.",
      stats: [
        { label: "Jobs Created", value: "14,500+" },
        { label: "Partners", value: "NC Universities" },
        { label: "Programs", value: "12 active" },
      ],
      image: null,
      color: "#FF4400",
    },
  ];

  function createPlaceholderImage(title, color) {
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 300;
    const ctx = canvas.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 600, 300);
    grad.addColorStop(0, "#1a1a1a");
    grad.addColorStop(1, "#2e2e2e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 600, 300);

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 600, 4);

    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < 600; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 300);
      ctx.stroke();
    }
    for (let y = 0; y < 300; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(600, y);
      ctx.stroke();
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(220, 80, 160, 140);
    ctx.strokeRect(240, 140, 40, 80);
    ctx.strokeRect(320, 140, 40, 80);
    ctx.beginPath();
    ctx.moveTo(200, 80);
    ctx.lineTo(300, 40);
    ctx.lineTo(400, 80);
    ctx.strokeStyle = "rgba(255,68,0,0.5)";
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, 300, 260);

    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.font = "13px system-ui, -apple-system, sans-serif";
    ctx.fillText("Render Coming Soon", 300, 285);

    return canvas.toDataURL();
  }

  function showHotspotPanel(onClose) {
    const overlay = document.createElement("div");
    overlay.id = "hotspot-panel-overlay";
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      zIndex: "6000",
      background: "rgba(0,0,0,0.92)",
      backdropFilter: "blur(12px)",
      WebkitBackdropFilter: "blur(12px)",
      display: "flex",
      flexDirection: "column",
      opacity: "0",
      transition: "opacity 0.25s ease",
    });

    const header = document.createElement("div");
    Object.assign(header.style, {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "max(20px, env(safe-area-inset-top, 20px)) 20px 16px 20px",
      borderBottom: "1px solid rgba(255,255,255,0.08)",
      flexShrink: "0",
    });

    const headerLeft = document.createElement("div");
    const headerTitle = document.createElement("h2");
    headerTitle.textContent = "Factory Highlights";
    Object.assign(headerTitle.style, {
      margin: "0",
      color: "white",
      fontSize: "20px",
      fontWeight: "700",
      fontFamily: "system-ui,-apple-system,sans-serif",
    });
    const headerSub = document.createElement("p");
    headerSub.textContent = "Tap a section to learn more";
    Object.assign(headerSub.style, {
      margin: "4px 0 0",
      color: "rgba(255,255,255,0.4)",
      fontSize: "13px",
      fontFamily: "system-ui,-apple-system,sans-serif",
    });
    headerLeft.appendChild(headerTitle);
    headerLeft.appendChild(headerSub);

    const closeBtn = document.createElement("button");
    closeBtn.innerHTML = "×";
    Object.assign(closeBtn.style, {
      width: "36px",
      height: "36px",
      borderRadius: "50%",
      background: "rgba(255,255,255,0.1)",
      border: "1px solid rgba(255,255,255,0.2)",
      color: "white",
      fontSize: "22px",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "system-ui,-apple-system,sans-serif",
      flexShrink: "0",
    });
    closeBtn.addEventListener("click", function () {
      if (window.__arUI) {
        window.__arUI.setActive(0);
        window.__arUI.setPlaneMode(false);
      }
      if (onClose) onClose();
      overlay.style.opacity = "0";
      setTimeout(function () {
        overlay.remove();
      }, 250);
    });

    header.appendChild(headerLeft);
    header.appendChild(closeBtn);
    overlay.appendChild(header);

    const list = document.createElement("div");
    Object.assign(list.style, {
      flex: "1",
      overflowY: "auto",
      padding: "12px 16px",
      paddingBottom: "max(24px, env(safe-area-inset-bottom, 24px))",
      WebkitOverflowScrolling: "touch",
    });

    HOTSPOTS.forEach(function (hotspot) {
      const card = document.createElement("div");
      Object.assign(card.style, {
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: "14px",
        marginBottom: "12px",
        overflow: "hidden",
        cursor: "pointer",
        transition: "background 0.15s ease, transform 0.15s ease",
        WebkitTapHighlightColor: "transparent",
      });

      const cardInner = document.createElement("div");
      Object.assign(cardInner.style, {
        display: "flex",
        alignItems: "center",
        padding: "16px",
        gap: "14px",
      });

      const badge = document.createElement("div");
      badge.textContent = String(hotspot.id);
      Object.assign(badge.style, {
        width: "40px",
        height: "40px",
        borderRadius: "50%",
        background: "rgba(255,68,0,0.15)",
        border: "1.5px solid #FF4400",
        color: "#FF4400",
        fontSize: "16px",
        fontWeight: "700",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: "0",
        fontFamily: "system-ui,-apple-system,sans-serif",
      });

      const textWrap = document.createElement("div");
      textWrap.style.flex = "1";
      const cardTitle = document.createElement("div");
      cardTitle.textContent = hotspot.title;
      Object.assign(cardTitle.style, {
        color: "white",
        fontSize: "16px",
        fontWeight: "600",
        fontFamily: "system-ui,-apple-system,sans-serif",
        marginBottom: "3px",
      });
      const cardSub = document.createElement("div");
      cardSub.textContent = hotspot.subtitle;
      Object.assign(cardSub.style, {
        color: "rgba(255,255,255,0.45)",
        fontSize: "13px",
        fontFamily: "system-ui,-apple-system,sans-serif",
      });
      textWrap.appendChild(cardTitle);
      textWrap.appendChild(cardSub);

      const arrow = document.createElement("div");
      arrow.textContent = "›";
      Object.assign(arrow.style, {
        color: "rgba(255,255,255,0.3)",
        fontSize: "24px",
        fontFamily: "system-ui,-apple-system,sans-serif",
        flexShrink: "0",
      });

      const accentBar = document.createElement("div");
      Object.assign(accentBar.style, {
        height: "2px",
        background: "#FF4400",
        width: "0%",
        transition: "width 0.3s ease",
      });

      cardInner.appendChild(badge);
      cardInner.appendChild(textWrap);
      cardInner.appendChild(arrow);
      card.appendChild(cardInner);
      card.appendChild(accentBar);

      card.addEventListener(
        "touchstart",
        function () {
          card.style.background = "rgba(255,68,0,0.08)";
          accentBar.style.width = "100%";
        },
        { passive: true }
      );
      card.addEventListener("touchend", function () {
        card.style.background = "rgba(255,255,255,0.05)";
        accentBar.style.width = "0%";
      });
      card.addEventListener("mouseenter", function () {
        card.style.background = "rgba(255,68,0,0.08)";
        accentBar.style.width = "100%";
      });
      card.addEventListener("mouseleave", function () {
        card.style.background = "rgba(255,255,255,0.05)";
        accentBar.style.width = "0%";
      });

      card.addEventListener("click", function () {
        showHotspotDetail(hotspot);
      });

      list.appendChild(card);
    });

    overlay.appendChild(list);
    document.body.appendChild(overlay);

    requestAnimationFrame(function () {
      overlay.style.opacity = "1";
    });
  }

  function showHotspotDetail(hotspot) {
    const detail = document.createElement("div");
    Object.assign(detail.style, {
      position: "fixed",
      inset: "0",
      zIndex: "6100",
      background: "#0d0d0d",
      display: "flex",
      flexDirection: "column",
      transform: "translateX(100%)",
      transition: "transform 0.3s ease",
      overflowY: "auto",
      WebkitOverflowScrolling: "touch",
    });

    const imgWrap = document.createElement("div");
    Object.assign(imgWrap.style, {
      width: "100%",
      position: "relative",
      flexShrink: "0",
    });
    const img = document.createElement("img");
    img.src = createPlaceholderImage(hotspot.title, hotspot.color);
    Object.assign(img.style, {
      width: "100%",
      height: "220px",
      objectFit: "cover",
      display: "block",
    });
    const imgFade = document.createElement("div");
    Object.assign(imgFade.style, {
      position: "absolute",
      bottom: "0",
      left: "0",
      right: "0",
      height: "80px",
      background: "linear-gradient(to bottom, transparent, #0d0d0d)",
    });
    imgWrap.appendChild(img);
    imgWrap.appendChild(imgFade);
    detail.appendChild(imgWrap);

    const backBtn = document.createElement("button");
    backBtn.innerHTML = "\u2039 Back";
    Object.assign(backBtn.style, {
      position: "absolute",
      top: "max(16px, env(safe-area-inset-top, 16px))",
      left: "16px",
      background: "rgba(0,0,0,0.5)",
      backdropFilter: "blur(8px)",
      WebkitBackdropFilter: "blur(8px)",
      border: "1px solid rgba(255,255,255,0.2)",
      color: "white",
      padding: "8px 16px",
      borderRadius: "20px",
      fontSize: "14px",
      cursor: "pointer",
      fontFamily: "system-ui,-apple-system,sans-serif",
      display: "flex",
      alignItems: "center",
      gap: "4px",
      zIndex: "6200",
    });
    backBtn.addEventListener("click", function () {
      detail.style.transform = "translateX(100%)";
      setTimeout(function () {
        detail.remove();
      }, 300);
    });
    detail.appendChild(backBtn);

    const content = document.createElement("div");
    Object.assign(content.style, {
      padding: "8px 20px max(32px, env(safe-area-inset-bottom, 32px)) 20px",
      flex: "1",
    });

    const tag = document.createElement("div");
    tag.textContent = hotspot.subtitle;
    Object.assign(tag.style, {
      display: "inline-block",
      background: "rgba(255,68,0,0.15)",
      border: "1px solid rgba(255,68,0,0.4)",
      color: "#FF4400",
      padding: "4px 12px",
      borderRadius: "999px",
      fontSize: "12px",
      fontWeight: "600",
      fontFamily: "system-ui,-apple-system,sans-serif",
      marginBottom: "10px",
      letterSpacing: "0.3px",
    });
    content.appendChild(tag);

    const title = document.createElement("h2");
    title.textContent = hotspot.title;
    Object.assign(title.style, {
      margin: "0 0 12px",
      color: "white",
      fontSize: "26px",
      fontWeight: "700",
      fontFamily: "system-ui,-apple-system,sans-serif",
      lineHeight: "1.2",
    });
    content.appendChild(title);

    const desc = document.createElement("p");
    desc.textContent = hotspot.description;
    Object.assign(desc.style, {
      margin: "0 0 24px",
      color: "rgba(255,255,255,0.7)",
      fontSize: "15px",
      lineHeight: "1.6",
      fontFamily: "system-ui,-apple-system,sans-serif",
    });
    content.appendChild(desc);

    const divider = document.createElement("div");
    Object.assign(divider.style, {
      height: "1px",
      background: "rgba(255,255,255,0.08)",
      marginBottom: "20px",
    });
    content.appendChild(divider);

    const statsGrid = document.createElement("div");
    Object.assign(statsGrid.style, {
      display: "grid",
      gridTemplateColumns: "repeat(3, 1fr)",
      gap: "12px",
      marginBottom: "24px",
    });
    hotspot.stats.forEach(function (stat) {
      const statBox = document.createElement("div");
      Object.assign(statBox.style, {
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: "10px",
        padding: "12px 8px",
        textAlign: "center",
      });
      const statVal = document.createElement("div");
      statVal.textContent = stat.value;
      Object.assign(statVal.style, {
        color: "#FF4400",
        fontSize: "16px",
        fontWeight: "700",
        fontFamily: "system-ui,-apple-system,sans-serif",
        marginBottom: "4px",
      });
      const statLbl = document.createElement("div");
      statLbl.textContent = stat.label;
      Object.assign(statLbl.style, {
        color: "rgba(255,255,255,0.4)",
        fontSize: "11px",
        fontFamily: "system-ui,-apple-system,sans-serif",
        textTransform: "uppercase",
        letterSpacing: "0.5px",
      });
      statBox.appendChild(statVal);
      statBox.appendChild(statLbl);
      statsGrid.appendChild(statBox);
    });
    content.appendChild(statsGrid);

    detail.appendChild(content);
    document.body.appendChild(detail);

    requestAnimationFrame(function () {
      detail.style.transform = "translateX(0)";
    });
  }

  window.showHotspotPanel = showHotspotPanel;
})();
