(function () {
    "use strict";

    class HotspotInfoCard {
      constructor() {
        this.isOpen = false;
        this.onClose = null;
        this.container = document.createElement("div");
        Object.assign(this.container.style, {
          position: "fixed",
          inset: "0",
          background: "rgba(0, 0, 0, 0.6)",
          backdropFilter: "blur(4px)",
          WebkitBackdropFilter: "blur(4px)",
          display: "none",
          alignItems: "center",
          justifyContent: "center",
          zIndex: "2000",
          opacity: "0",
          transition: "opacity 0.25s ease",
          cursor: "pointer",
        });

        this.card = document.createElement("div");
        Object.assign(this.card.style, {
          position: "relative",
          background: "rgba(20, 20, 20, 0.95)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderRadius: "16px",
          border: "2px solid #FF4400",
          padding: "24px",
          maxWidth: "min(420px, calc(100vw - 48px))",
          width: "100%",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
          cursor: "default",
          transform: "scale(0.9)",
          transition: "transform 0.25s ease",
        });

        const closeBtn = document.createElement("button");
        closeBtn.innerHTML = "×";
        closeBtn.setAttribute("aria-label", "Close");
        Object.assign(closeBtn.style, {
          position: "absolute",
          top: "12px",
          right: "12px",
          width: "32px",
          height: "32px",
          border: "none",
          background: "rgba(255, 255, 255, 0.1)",
          color: "white",
          fontSize: "28px",
          lineHeight: "1",
          borderRadius: "50%",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontWeight: "300",
        });
        closeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.close();
        });

        this.titleEl = document.createElement("h2");
        Object.assign(this.titleEl.style, {
          margin: "0 0 12px 0",
          fontSize: "22px",
          fontWeight: "700",
          color: "white",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          lineHeight: "1.3",
          paddingRight: "32px",
        });

        this.bodyEl = document.createElement("p");
        Object.assign(this.bodyEl.style, {
          margin: "0",
          fontSize: "15px",
          fontWeight: "400",
          color: "rgba(255, 255, 255, 0.85)",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          lineHeight: "1.5",
        });

        this.card.appendChild(closeBtn);
        this.card.appendChild(this.titleEl);
        this.card.appendChild(this.bodyEl);
        this.container.appendChild(this.card);
        document.body.appendChild(this.container);

        this.container.addEventListener("click", (e) => {
          if (e.target === this.container) this.close();
        });
        this.card.addEventListener("click", (e) => e.stopPropagation());
      }

      show(info) {
        if (this.isOpen) return;
        this.isOpen = true;
        this.titleEl.textContent = info.title;
        this.bodyEl.textContent = info.body;
        this.container.style.display = "flex";
        void this.container.offsetHeight;
        requestAnimationFrame(() => {
          this.container.style.opacity = "1";
          this.card.style.transform = "scale(1)";
        });
      }

      close() {
        if (!this.isOpen) return;
        this.isOpen = false;
        this.container.style.opacity = "0";
        this.card.style.transform = "scale(0.9)";
        setTimeout(() => {
          this.container.style.display = "none";
        }, 250);
        if (this.onClose) this.onClose();
      }

      isCardOpen() {
        return this.isOpen;
      }
    }

    window.HotspotInfoCard = HotspotInfoCard;
})();
