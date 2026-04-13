(function () {
    "use strict";

    class ARCameraOverlayUI {
      constructor() {
        this.onClose = null;
        this.onShutter = null;
        this.root = document.createElement("div");
        Object.assign(this.root.style, {
          position: "fixed",
          inset: "0",
          zIndex: "5000",
          display: "none",
          pointerEvents: "auto",
          background: "transparent",
        });

        const mk = (src, alt, w, h) => {
          const btn = document.createElement("button");
          Object.assign(btn.style, {
            border: "0",
            background: "transparent",
            padding: "0",
            margin: "0",
            cursor: "pointer",
            display: "grid",
            placeItems: "center",
            outline: "none",
            WebkitTapHighlightColor: "transparent",
            touchAction: "manipulation",
            transition: "transform 0.12s ease",
          });
          const img = document.createElement("img");
          img.src = src;
          img.alt = alt;
          Object.assign(img.style, {
            width: w,
            height: h,
            objectFit: "contain",
            pointerEvents: "none",
            userSelect: "none",
            WebkitUserDrag: "none",
          });
          btn.appendChild(img);
          return { btn, img };
        };

        const close = mk(window.ICON("exit.png"), "Close", "30px", "30px");
        Object.assign(close.btn.style, { position: "absolute", top: "25px", left: "25px" });
        close.btn.addEventListener("click", (e) => {
          e.preventDefault();
          if (this.onClose) this.onClose();
        });

        const shutter = mk(window.ICON("camera_shot.png"), "Shutter", "90px", "90px");
        Object.assign(shutter.btn.style, {
          position: "absolute",
          left: "50%",
          bottom: "40px",
          transform: "translateX(-50%)",
        });
        shutter.btn.addEventListener("click", (e) => {
          e.preventDefault();
          if (this.onShutter) this.onShutter();
        });

        this.root.appendChild(close.btn);
        this.root.appendChild(shutter.btn);
        document.body.appendChild(this.root);
      }

      show() {
        this.root.style.display = "block";
      }
      hide() {
        this.root.style.display = "none";
      }
    }

    class ARPhotoSaveModalUI {
      constructor() {
        this.objectUrl = null;
        this.fileName = "ar-photo.png";
        this.blob = null;
        this.root = document.createElement("div");
        Object.assign(this.root.style, {
          position: "fixed",
          inset: "0",
          zIndex: "7000",
          display: "none",
          flexDirection: "column",
          background: "#000",
          pointerEvents: "auto",
        });

        const imageWrap = document.createElement("div");
        Object.assign(imageWrap.style, {
          position: "absolute",
          inset: "0",
          overflow: "hidden",
          background: "#000",
        });
        this.img = document.createElement("img");
        Object.assign(this.img.style, {
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
        });
        imageWrap.appendChild(this.img);

        const topFade = document.createElement("div");
        Object.assign(topFade.style, {
          position: "absolute",
          top: "0",
          left: "0",
          right: "0",
          height: "120px",
          background: "linear-gradient(to bottom, rgba(0,0,0,0.72) 0%, transparent 100%)",
          pointerEvents: "none",
        });
        const bottomFade = document.createElement("div");
        Object.assign(bottomFade.style, {
          position: "absolute",
          bottom: "0",
          left: "0",
          right: "0",
          height: "260px",
          background: "linear-gradient(to top, rgba(0,0,0,0.88) 60%, transparent 100%)",
          pointerEvents: "none",
        });

        const header = document.createElement("div");
        Object.assign(header.style, {
          position: "absolute",
          top: "0",
          left: "0",
          right: "0",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "72px",
          paddingTop: "env(safe-area-inset-top, 12px)",
        });
        const title = document.createElement("span");
        title.textContent = "Preview";
        Object.assign(title.style, {
          color: "white",
          fontSize: "17px",
          fontWeight: "600",
          fontFamily: "system-ui, -apple-system, sans-serif",
          letterSpacing: "0.2px",
        });

        const closeBtn = document.createElement("button");
        Object.assign(closeBtn.style, {
          position: "absolute",
          left: "16px",
          top: "50%",
          transform: "translateY(-50%)",
          width: "32px",
          height: "32px",
          border: "none",
          borderRadius: "0",
          background: "transparent",
          padding: "0",
          cursor: "pointer",
          display: "grid",
          placeItems: "center",
          WebkitTapHighlightColor: "transparent",
          touchAction: "manipulation",
        });
        const closeImg = document.createElement("img");
        closeImg.src = window.ICON("exit.png");
        closeImg.alt = "Close";
        Object.assign(closeImg.style, {
          width: "28px",
          height: "28px",
          objectFit: "contain",
          pointerEvents: "none",
        });
        closeBtn.appendChild(closeImg);
        closeBtn.addEventListener("click", (e) => {
          e.preventDefault();
          this.hide();
        });

        header.appendChild(closeBtn);
        header.appendChild(title);

        const btnStrip = document.createElement("div");
        Object.assign(btnStrip.style, {
          position: "absolute",
          bottom: "0",
          left: "0",
          right: "0",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "10px",
          paddingBottom: "max(32px, env(safe-area-inset-bottom, 32px))",
          paddingLeft: "24px",
          paddingRight: "24px",
        });

        const downloadBtn = this._pngBtn(window.ICON("download.png"), "Download", "min(70vw, 260px)");
        downloadBtn.addEventListener("click", (e) => {
          e.preventDefault();
          this.download();
        });
        const shareBtn = this._pngBtn(window.ICON("share.png"), "Share", "min(70vw, 260px)");
        shareBtn.addEventListener("click", async (e) => {
          e.preventDefault();
          await this.share();
        });
        if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
          shareBtn.style.display = "none";
        }

        btnStrip.appendChild(downloadBtn);
        btnStrip.appendChild(shareBtn);

        this.root.appendChild(imageWrap);
        this.root.appendChild(topFade);
        this.root.appendChild(bottomFade);
        this.root.appendChild(header);
        this.root.appendChild(btnStrip);
        document.body.appendChild(this.root);
      }

      _pngBtn(src, alt, width) {
        const btn = document.createElement("button");
        Object.assign(btn.style, {
          display: "block",
          width: width,
          background: "transparent",
          border: "none",
          padding: "0",
          cursor: "pointer",
          WebkitTapHighlightColor: "transparent",
          touchAction: "manipulation",
          transition: "transform 0.12s ease, opacity 0.12s ease",
        });
        const img = document.createElement("img");
        img.src = src;
        img.alt = alt;
        Object.assign(img.style, {
          width: "100%",
          height: "auto",
          display: "block",
          pointerEvents: "none",
        });
        btn.appendChild(img);
        const press = () => {
          btn.style.opacity = "0.75";
          btn.style.transform = "scale(0.97)";
        };
        const release = () => {
          btn.style.opacity = "1";
          btn.style.transform = "";
        };
        btn.addEventListener("touchstart", press, { passive: true });
        btn.addEventListener("touchend", release);
        btn.addEventListener("touchcancel", release);
        btn.addEventListener("mousedown", press);
        btn.addEventListener("mouseup", release);
        btn.addEventListener("mouseleave", release);
        return btn;
      }

      showFromBlob(blob, fileName) {
        this.cleanup();
        this.blob = blob;
        this.fileName = fileName || "ar-photo.png";
        this.objectUrl = URL.createObjectURL(blob);
        this.img.src = this.objectUrl;
        this.root.style.display = "flex";
      }

      hide() {
        this.root.style.display = "none";
        this.cleanup();
      }

      cleanup() {
        if (this.objectUrl) {
          URL.revokeObjectURL(this.objectUrl);
          this.objectUrl = null;
        }
        this.blob = null;
        this.img.removeAttribute("src");
      }

      download() {
        if (!this.objectUrl) return;
        const a = document.createElement("a");
        a.href = this.objectUrl;
        a.download = this.fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }

      async share() {
        if (!this.blob) return;
        const file = new File([this.blob], this.fileName, { type: this.blob.type || "image/png" });
        try {
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: "AR Photo", files: [file] });
            return;
          }
          this.download();
        } catch (err) {
          if (err && err.name === "AbortError") return;
          this.download();
        }
      }
    }

    class ARUIManager {
      constructor() {
        this.getModelScale = null;
        this.setModelScale = null;
        this.onAction1 = null;
        this.onAction2 = null;
        this.onAction3 = null;
        this.onReset = null;
        this.onTakeoff = null;
        this.onCameraClose = null;
        this.onCameraOpen = null;
        this.onCameraShutter = null;

        this.activeIndex = 0;
        this.isPlaced = false;
        this.isCameraMode = false;
        this.isAirplaneLaunched = false;
        this.captureCanvas = null;
        this.sliderDragging = false;
        this.sliderTrackRect = null;
        this.sliderRafId = null;
        this.sliderLastScale = null;
        this.sliderMin = 0.03;
        this.sliderMax = 0.2;
        this.sliderDefault = 0.08;
        this.sliderSnapThreshold = 0.02;
        this.TRACK_H = 200;
        this.KNOB_SIZE = 36;
        this.toastTimer = null;

        this.placeBaseTransform = "translateX(-50%)";
        this.navButtonBaseTransform = "translate(-50%, -50%)";

        this.navIconPairs = [
          { off: window.ICON("binocular_button_off.png"), on: window.ICON("binocular_button_on.png") },
          { off: window.ICON("plane_button_off.png"), on: window.ICON("plane_button_on.png") },
          { off: window.ICON("square_button_off.png"), on: window.ICON("square_button_on.png") },
        ];

        this.container = document.createElement("div");
        Object.assign(this.container.style, {
          position: "fixed",
          inset: "0",
          pointerEvents: "none",
          zIndex: "999",
          display: "none",
        });

        this.toastEl = document.createElement("div");
        Object.assign(this.toastEl.style, {
          position: "fixed",
          left: "50%",
          top: "16px",
          transform: "translateX(-50%) translateY(-6px)",
          padding: "10px 14px",
          borderRadius: "999px",
          background: "rgba(0,0,0,0.75)",
          color: "white",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          fontSize: "14px",
          lineHeight: "1",
          letterSpacing: "0.2px",
          pointerEvents: "none",
          zIndex: "2000",
          opacity: "0",
          transition: "opacity 0.18s ease, transform 0.18s ease",
          whiteSpace: "nowrap",
          maxWidth: "calc(100vw - 24px)",
          overflow: "hidden",
          textOverflow: "ellipsis",
        });

        this.nav = document.createElement("div");
        Object.assign(this.nav.style, {
          position: "fixed",
          left: "50%",
          bottom: "22px",
          transform: this.placeBaseTransform,
          pointerEvents: "auto",
          backgroundImage: 'url("' + window.ICON("bottom_nav_background.png") + '")',
          backgroundRepeat: "no-repeat",
          backgroundSize: "contain",
          backgroundPosition: "center",
          width: "min(85vw, 330px)",
          height: "min(26vw, 100px)",
          display: "none",
        });

        const b1 = this._navBtn(0);
        const b2 = this._navBtn(1);
        const b3 = this._navBtn(2);
        this.navImgs = [b1.img, b2.img, b3.img];
        this._positionNavBtn(b1.btn, "22.5%", "50%");
        this._positionNavBtn(b2.btn, "50%", "50%");
        this._positionNavBtn(b3.btn, "77.5%", "50%");
        b1.btn.addEventListener("click", (e) => {
          e.preventDefault();
          this.setActive(0);
          this.setPlaneMode(false);
          if (this.onAction1) this.onAction1();
        });
        b2.btn.addEventListener("click", (e) => {
          e.preventDefault();
          this.setActive(1);
          this.setPlaneMode(true);
          if (this.onAction2) this.onAction2();
        });
        b3.btn.addEventListener("click", (e) => {
          e.preventDefault();
          this.setActive(2);
          this.setPlaneMode(false);
          if (this.onAction3) this.onAction3();
        });
        this.nav.appendChild(b1.btn);
        this.nav.appendChild(b2.btn);
        this.nav.appendChild(b3.btn);

        const reset = this._imgBtn(window.ICON("refresh_button.png"), "Reset", { width: "42px", height: "42px" });
        this.resetBtn = reset.btn;
        const resetGlass = document.createElement("div");
        Object.assign(resetGlass.style, {
          position: "absolute",
          inset: "0",
          borderRadius: "50%",
          background: "rgba(255,255,255,0.18)",
          backdropFilter: "blur(16px) saturate(1.4)",
          WebkitBackdropFilter: "blur(16px) saturate(1.4)",
          border: "1px solid rgba(255,255,255,0.45)",
          zIndex: "-1",
        });
        this.resetBtn.style.position = "relative";
        this.resetBtn.appendChild(resetGlass);
        Object.assign(this.resetBtn.style, {
          position: "fixed",
          top: "30px",
          right: "30px",
          pointerEvents: "auto",
          zIndex: "1000",
          display: "none",
          visibility: "hidden",
          borderRadius: "50%",
        });
        this.resetBtn.addEventListener("click", (e) => {
          e.preventDefault();
          if (this.isCameraMode) this.setCameraMode(false);
          this.setPlaced(false);
          if (this.onReset) this.onReset();
        });

        const cam = this._imgBtn(window.ICON("camera_off.png"), "Camera", { width: "64px", height: "64px" });
        this.cameraBtn = cam.btn;
        this.cameraImg = cam.img;
        const cameraGlass = document.createElement("div");
        Object.assign(cameraGlass.style, {
          position: "absolute",
          inset: "0",
          borderRadius: "50%",
          background: "rgba(255,255,255,0.18)",
          backdropFilter: "blur(16px) saturate(1.4)",
          WebkitBackdropFilter: "blur(16px) saturate(1.4)",
          border: "1px solid rgba(255,255,255,0.45)",
          zIndex: "-1",
        });
        this.cameraBtn.style.position = "relative";
        this.cameraBtn.appendChild(cameraGlass);
        Object.assign(this.cameraBtn.style, {
          position: "fixed",
          right: "22px",
          bottom: "160px",
          pointerEvents: "auto",
          zIndex: "1000",
          display: "none",
          visibility: "hidden",
          borderRadius: "50%",
          overflow: "visible",
        });
        this.cameraBtn.addEventListener("click", (e) => {
          e.preventDefault();
          this.setCameraMode(true);
        });

        this.sliderOuter = document.createElement("div");
        Object.assign(this.sliderOuter.style, {
          position: "fixed",
          left: "30px",
          top: "50%",
          transform: "translateY(calc(-50% + 50px))",
          pointerEvents: "none",
          zIndex: "1000",
          display: "none",
          flexDirection: "column",
          alignItems: "center",
          gap: "8px",
          visibility: "hidden",
        });

        const sliderLabelTop = document.createElement("div");
        sliderLabelTop.textContent = "+";
        Object.assign(sliderLabelTop.style, {
          color: "white",
          fontSize: "22px",
          fontWeight: "300",
          lineHeight: "1",
          fontFamily: "system-ui, -apple-system, sans-serif",
          textAlign: "center",
          pointerEvents: "none",
          userSelect: "none",
          textShadow: "0 1px 4px rgba(0,0,0,0.8)",
        });

        this.sliderWrapper = document.createElement("div");
        Object.assign(this.sliderWrapper.style, {
          position: "relative",
          width: this.KNOB_SIZE + "px",
          height: this.TRACK_H + "px",
          pointerEvents: "auto",
          touchAction: "none",
          cursor: "ns-resize",
        });

        this.sliderTrack = document.createElement("div");
        Object.assign(this.sliderTrack.style, {
          position: "absolute",
          left: "50%",
          top: "0",
          transform: "translateX(-50%)",
          width: "4px",
          height: "100%",
          borderRadius: "2px",
          background: "rgba(255,255,255,0.55)",
          backdropFilter: "blur(2px)",
          pointerEvents: "auto",
          touchAction: "none",
          cursor: "ns-resize",
        });

        this.sliderKnob = document.createElement("img");
        this.sliderKnob.src = window.ICON("slider_knob_center.png");
        this.sliderKnobOff = window.ICON("slider_knob_off.png");
        this.sliderKnobCenter = window.ICON("slider_knob_center.png");
        this.sliderKnob.alt = "";
        this.sliderKnob.draggable = false;
        Object.assign(this.sliderKnob.style, {
          position: "absolute",
          left: "50%",
          top: "100px",
          transform: "translate(-50%, -50%)",
          width: this.KNOB_SIZE + "px",
          height: this.KNOB_SIZE + "px",
          objectFit: "contain",
          display: "block",
          pointerEvents: "auto",
          touchAction: "none",
          cursor: "ns-resize",
          WebkitUserDrag: "none",
          transition: "top 0.07s ease",
          zIndex: "1",
        });

        const sliderLabelBot = document.createElement("div");
        sliderLabelBot.textContent = "−";
        Object.assign(sliderLabelBot.style, {
          color: "white",
          fontSize: "22px",
          fontWeight: "300",
          lineHeight: "1",
          fontFamily: "system-ui, -apple-system, sans-serif",
          textAlign: "center",
          pointerEvents: "none",
          userSelect: "none",
          textShadow: "0 1px 4px rgba(0,0,0,0.8)",
        });

        this._bindSlider();
        this.sliderWrapper.appendChild(this.sliderTrack);
        this.sliderWrapper.appendChild(this.sliderKnob);
        this.sliderOuter.appendChild(sliderLabelTop);
        this.sliderOuter.appendChild(this.sliderWrapper);
        this.sliderOuter.appendChild(sliderLabelBot);

        const takeoff = this._imgBtn(window.ICON("plane_take_off.png"), "Take Off", { width: "64px", height: "64px" });
        this.takeoffBtn = takeoff.btn;
        this.takeoffImg = takeoff.img;
        this.takeoffPng = window.ICON("plane_take_off.png");
        this.bringBackPng = window.ICON("plane_bring_back.png");
        const takeoffGlass = document.createElement("div");
        Object.assign(takeoffGlass.style, {
          position: "absolute",
          inset: "0",
          borderRadius: "50%",
          background: "rgba(255,255,255,0.18)",
          backdropFilter: "blur(16px) saturate(1.4)",
          WebkitBackdropFilter: "blur(16px) saturate(1.4)",
          border: "1px solid rgba(255,255,255,0.45)",
          zIndex: "-1",
        });
        this.takeoffBtn.style.position = "relative";
        this.takeoffBtn.style.borderRadius = "50%";
        this.takeoffBtn.appendChild(takeoffGlass);
        Object.assign(this.takeoffBtn.style, {
          position: "fixed",
          left: "22px",
          bottom: "160px",
          pointerEvents: "none",
          zIndex: "1000",
          display: "none",
          visibility: "hidden",
        });
        this.takeoffBtn.addEventListener("click", (e) => {
          e.preventDefault();
          this.isAirplaneLaunched = !this.isAirplaneLaunched;
          this.takeoffImg.src = this.isAirplaneLaunched ? this.bringBackPng : this.takeoffPng;
          if (this.onTakeoff) this.onTakeoff();
        });

        this.container.appendChild(this.toastEl);
        this.container.appendChild(this.nav);
        this.container.appendChild(this.resetBtn);
        this.container.appendChild(this.cameraBtn);
        this.container.appendChild(this.sliderOuter);
        this.container.appendChild(this.takeoffBtn);
        document.body.appendChild(this.container);

        this.cameraOverlay = new ARCameraOverlayUI();
        this.photoModal = new ARPhotoSaveModalUI();

        const self = this;
        this.cameraOverlay.onClose = function () {
          self.toast("Closed camera");
          self.setCameraMode(false);
          if (self.onCameraClose) self.onCameraClose();
        };
        this.cameraOverlay.onShutter = async function () {
          try {
            self.toast("Saving photo...");
            if (!self.captureCanvas) {
              const ok = self.autoSetCaptureCanvas();
              if (!ok) throw new Error("No capture canvas available");
            }
            await new Promise((r) => requestAnimationFrame(() => r()));
            await new Promise((r) => requestAnimationFrame(() => r()));
            const blob = await window.capturePngBlobFromCanvas(self.captureCanvas);
            self.photoModal.showFromBlob(blob, "ar-photo-" + Date.now() + ".png");
            self.toast("Photo ready");
            if (self.onCameraShutter) self.onCameraShutter();
          } catch (err) {
            self.toast((err && err.message) || "Failed to capture photo", 1600);
          }
        };

        this.updateSliderKnob(this.sliderDefault);
        this.applyActiveStyles();
        this.setPlaced(false);
      }

      _navBtn(index) {
        const pair = this.navIconPairs[index];
        const btn = document.createElement("button");
        Object.assign(btn.style, {
          position: "absolute",
          border: "0",
          background: "transparent",
          padding: "0",
          margin: "0",
          cursor: "pointer",
          width: "83px",
          height: "83px",
          display: "grid",
          placeItems: "center",
          outline: "none",
          WebkitTapHighlightColor: "transparent",
          touchAction: "manipulation",
          transition: "transform 0.12s ease",
          transform: this.navButtonBaseTransform,
        });
        const img = document.createElement("img");
        img.src = pair.off;
        img.alt = "nav button";
        Object.assign(img.style, {
          width: "100%",
          height: "100%",
          objectFit: "contain",
          display: "block",
          pointerEvents: "none",
          userSelect: "none",
          WebkitUserDrag: "none",
        });
        btn.appendChild(img);
        btn.addEventListener("touchstart", () => {
          btn.style.transform = this.navButtonBaseTransform + " scale(0.96)";
        });
        btn.addEventListener("touchend", () => {
          btn.style.transform = this.navButtonBaseTransform + " scale(1)";
        });
        btn.addEventListener("touchcancel", () => {
          btn.style.transform = this.navButtonBaseTransform + " scale(1)";
        });
        return { btn, img };
      }

      _positionNavBtn(btn, left, top) {
        btn.style.left = left;
        btn.style.top = top;
        btn.style.transform = this.navButtonBaseTransform;
      }

      _imgBtn(src, alt, size) {
        const btn = document.createElement("button");
        Object.assign(btn.style, {
          border: "0",
          background: "transparent",
          padding: "0",
          margin: "0",
          cursor: "pointer",
          display: "grid",
          placeItems: "center",
          outline: "none",
          WebkitTapHighlightColor: "transparent",
          touchAction: "manipulation",
          transition: "transform 0.12s ease",
        });
        const img = document.createElement("img");
        img.src = src;
        img.alt = alt;
        Object.assign(img.style, {
          width: size.width,
          height: size.height,
          objectFit: "contain",
          display: "block",
          pointerEvents: "none",
          userSelect: "none",
          WebkitUserDrag: "none",
        });
        const press = () => {
          const c = btn.style.transform || "";
          if (c.includes("scale(")) return;
          btn.style.transform = (c + " scale(0.98)").trim();
        };
        const release = () => {
          btn.style.transform = (btn.style.transform || "").replace(/\s*scale\([^)]+\)\s*/g, "").trim();
        };
        btn.addEventListener("touchstart", press, { passive: true });
        btn.addEventListener("touchend", release);
        btn.addEventListener("touchcancel", release);
        btn.addEventListener("mousedown", press);
        btn.addEventListener("mouseup", release);
        btn.addEventListener("mouseleave", release);
        btn.appendChild(img);
        return { btn, img };
      }

      scaleToT(scale) {
        const clamped = Math.min(Math.max(scale, this.sliderMin), this.sliderMax);
        return 1 - (clamped - this.sliderMin) / (this.sliderMax - this.sliderMin);
      }

      tToScale(t) {
        return this.sliderMin + (1 - t) * (this.sliderMax - this.sliderMin);
      }

      tToKnobTop(t) {
        return t * this.TRACK_H;
      }

      updateSliderKnob(scale, writeSnappedToModel) {
        const isCenter = Math.abs(scale - this.sliderDefault) < this.sliderSnapThreshold;
        const snapped = isCenter ? this.sliderDefault : scale;
        const t = this.scaleToT(snapped);
        const topPx = this.tToKnobTop(t);
        this.sliderKnob.style.top = topPx + "px";
        this.sliderKnob.style.transform = "translate(-50%, -50%)";
        this.sliderKnob.src = isCenter ? this.sliderKnobCenter : this.sliderKnobOff;
        if (isCenter && writeSnappedToModel && snapped !== this.sliderLastScale && this.setModelScale) {
          this.sliderLastScale = snapped;
          this.setModelScale(snapped);
        }
      }

      _bindSlider() {
        const onDown = (e) => {
          e.preventDefault();
          this.sliderDragging = true;
          this.sliderTrackRect = this.sliderWrapper.getBoundingClientRect();
          this.sliderKnob.style.transition = "none";
          this.onSliderMove(e.clientY);
        };
        this.sliderTrack.addEventListener("mousedown", onDown);
        this.sliderKnob.addEventListener("mousedown", onDown);
        window.addEventListener("mousemove", (e) => {
          if (!this.sliderDragging) return;
          this.onSliderMove(e.clientY);
        });
        window.addEventListener("mouseup", () => {
          if (!this.sliderDragging) return;
          this.sliderDragging = false;
          this.sliderKnob.style.transition = "top 0.07s ease";
        });

        const onTouchStart = (e) => {
          if (e.touches.length !== 1) return;
          e.preventDefault();
          this.sliderDragging = true;
          this.sliderTrackRect = this.sliderWrapper.getBoundingClientRect();
          this.sliderKnob.style.transition = "none";
          this.onSliderMove(e.touches[0].clientY);
        };
        this.sliderTrack.addEventListener("touchstart", onTouchStart, { passive: false });
        this.sliderKnob.addEventListener("touchstart", onTouchStart, { passive: false });
        window.addEventListener(
          "touchmove",
          (e) => {
            if (!this.sliderDragging || e.touches.length !== 1) return;
            e.preventDefault();
            this.onSliderMove(e.touches[0].clientY);
          },
          { passive: false }
        );
        const onTouchEnd = () => {
          if (!this.sliderDragging) return;
          this.sliderDragging = false;
          this.sliderKnob.style.transition = "top 0.07s ease";
        };
        window.addEventListener("touchend", onTouchEnd);
        window.addEventListener("touchcancel", onTouchEnd);
      }

      onSliderMove(clientY) {
        if (!this.sliderTrackRect) return;
        const t = Math.min(
          Math.max((clientY - this.sliderTrackRect.top) / this.sliderTrackRect.height, 0),
          1
        );
        const scale = this.tToScale(t);
        this.updateSliderKnob(scale, true);
        this.sliderLastScale = scale;
        const isCenter = Math.abs(scale - this.sliderDefault) < this.sliderSnapThreshold;
        if (!isCenter && this.setModelScale) this.setModelScale(scale);
      }

      startSliderSyncLoop() {
        if (this.sliderRafId !== null) return;
        const tick = () => {
          if (!this.sliderDragging && this.getModelScale) {
            const s = this.getModelScale();
            if (s != null && s !== this.sliderLastScale) {
              this.sliderLastScale = s;
              this.updateSliderKnob(s);
            }
          }
          this.sliderRafId = requestAnimationFrame(tick);
        };
        this.sliderRafId = requestAnimationFrame(tick);
      }

      stopSliderSyncLoop() {
        if (this.sliderRafId !== null) {
          cancelAnimationFrame(this.sliderRafId);
          this.sliderRafId = null;
        }
      }

      setCaptureCanvas(canvas) {
        this.captureCanvas = canvas;
      }

      autoSetCaptureCanvas() {
        const canvases = Array.from(document.querySelectorAll("canvas"));
        if (canvases.length === 0) {
          this.toast("No canvas found", 1600);
          return false;
        }
        const scored = canvases
          .map((c, idx) => {
            const rect = c.getBoundingClientRect();
            const cssArea = rect.width * rect.height;
            const pxArea = (c.width || 0) * (c.height || 0);
            const visible = cssArea > 0 ? 1 : 0;
            const score = visible * (pxArea + cssArea);
            return { c, idx, rect, score };
          })
          .sort((a, b) => b.score - a.score);
        const best = scored[0];
        this.setCaptureCanvas(best.c);
        this.toast("Canvas #" + best.idx + " selected for capture", 1200);
        return true;
      }

      toast(message, ms) {
        ms = ms || 900;
        this.toastEl.textContent = message;
        this.toastEl.style.opacity = "1";
        this.toastEl.style.transform = "translateX(-50%) translateY(0)";
        if (this.toastTimer) window.clearTimeout(this.toastTimer);
        this.toastTimer = window.setTimeout(() => {
          this.toastEl.style.opacity = "0";
          this.toastEl.style.transform = "translateX(-50%) translateY(-6px)";
          this.toastTimer = null;
        }, ms);
      }

      setActive(index) {
        this.activeIndex = index;
        this.applyActiveStyles();
      }

      applyActiveStyles() {
        this.navImgs.forEach((imgEl, i) => {
          const pair = this.navIconPairs[i];
          imgEl.src = i === this.activeIndex ? pair.on : pair.off;
        });
      }

      setPlaneMode(isPlane) {
        if (!this.isPlaced || this.isCameraMode) return;
        if (isPlane) {
          this.sliderOuter.style.display = "none";
          this.sliderOuter.style.visibility = "hidden";
          this.stopSliderSyncLoop();
          this.takeoffBtn.style.display = "flex";
          this.takeoffBtn.style.visibility = "visible";
          this.takeoffBtn.style.pointerEvents = "auto";
        } else {
          this.takeoffBtn.style.display = "none";
          this.takeoffBtn.style.visibility = "hidden";
          this.takeoffBtn.style.pointerEvents = "none";
          this.isAirplaneLaunched = false;
          this.takeoffImg.src = this.takeoffPng;
          this.sliderOuter.style.display = "flex";
          this.sliderOuter.style.visibility = "visible";
          this.startSliderSyncLoop();
        }
      }

      setCameraMode(isOn) {
        this.isCameraMode = isOn;
        if (isOn) {
          this.nav.style.display = "none";
          this.resetBtn.style.display = "none";
          this.resetBtn.style.visibility = "hidden";
          this.resetBtn.style.pointerEvents = "none";
          this.cameraBtn.style.display = "none";
          this.cameraBtn.style.visibility = "hidden";
          this.cameraBtn.style.pointerEvents = "none";
          this.sliderOuter.style.display = "none";
          this.sliderOuter.style.visibility = "hidden";
          this.stopSliderSyncLoop();
          this.takeoffBtn.style.display = "none";
          this.takeoffBtn.style.visibility = "hidden";
          this.takeoffBtn.style.pointerEvents = "none";
          this.cameraOverlay.show();
          if (this.onCameraOpen) this.onCameraOpen();
        } else {
          this.cameraOverlay.hide();
          if (this.isPlaced) {
            this.nav.style.display = "block";
            this.resetBtn.style.display = "block";
            this.resetBtn.style.visibility = "visible";
            this.resetBtn.style.pointerEvents = "auto";
            this.cameraBtn.style.display = "block";
            this.cameraBtn.style.visibility = "visible";
            this.cameraBtn.style.pointerEvents = "auto";
            if (this.activeIndex === 1) {
              this.takeoffBtn.style.display = "flex";
              this.takeoffBtn.style.visibility = "visible";
              this.takeoffBtn.style.pointerEvents = "auto";
            } else {
              this.sliderOuter.style.display = "flex";
              this.sliderOuter.style.visibility = "visible";
              this.startSliderSyncLoop();
            }
          }
        }
      }

      setPlaced(isPlaced) {
        const wasPlaced = this.isPlaced;
        this.isPlaced = isPlaced;
        if (isPlaced) {
          if (!this.isCameraMode) {
            this.nav.style.display = "block";
            this.resetBtn.style.display = "block";
            this.resetBtn.style.visibility = "visible";
            this.resetBtn.style.pointerEvents = "auto";
            this.cameraBtn.style.display = "block";
            this.cameraBtn.style.visibility = "visible";
            this.cameraBtn.style.pointerEvents = "auto";
            this.sliderOuter.style.display = "flex";
            this.sliderOuter.style.visibility = "visible";
            if (!wasPlaced) {
              this.sliderLastScale = this.sliderDefault;
              if (this.setModelScale) this.setModelScale(this.sliderDefault);
              this.updateSliderKnob(this.sliderDefault);
            }
            this.startSliderSyncLoop();
          }
        } else {
          if (this.isCameraMode) this.setCameraMode(false);
          this.nav.style.display = "none";
          this.resetBtn.style.display = "none";
          this.resetBtn.style.visibility = "hidden";
          this.resetBtn.style.pointerEvents = "none";
          this.cameraBtn.style.display = "none";
          this.cameraBtn.style.visibility = "hidden";
          this.cameraBtn.style.pointerEvents = "none";
          this.sliderOuter.style.display = "none";
          this.sliderOuter.style.visibility = "hidden";
          this.takeoffBtn.style.display = "none";
          this.takeoffBtn.style.visibility = "hidden";
          this.takeoffBtn.style.pointerEvents = "none";
          this.isAirplaneLaunched = false;
          this.takeoffImg.src = this.takeoffPng;
          this.activeIndex = 0;
          this.applyActiveStyles();
          this.stopSliderSyncLoop();
        }
      }

      show() {
        this.container.style.display = "block";
      }
    }

    window.ARCameraOverlayUI = ARCameraOverlayUI;
    window.ARPhotoSaveModalUI = ARPhotoSaveModalUI;
    window.ARUIManager = ARUIManager;
})();
