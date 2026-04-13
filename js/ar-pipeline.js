(function () {
    "use strict";

    var THREE = window.THREE;
    if (!THREE) {
      console.error("Three.js (window.THREE) missing. Check three.min.js script in <head>.");
    }

    var MINDAR_IMAGE_THREE =
      "https://cdn.jsdelivr.net/npm/mind-ar@1.2.2/dist/mindar-image-three.prod.js/+esm";
    var GLTF_LOADER_ESM =
      "https://cdn.jsdelivr.net/npm/three@0.153.0/examples/jsm/loaders/GLTFLoader.js/+esm";

    var preloadLibsPromise = null;

    function preloadLibs() {
      if (
        window.MINDAR &&
        window.MINDAR.IMAGE &&
        window.MINDAR.IMAGE.MindARThree &&
        window.__GLTFLoader
      ) {
        return Promise.resolve();
      }
      if (preloadLibsPromise) {
        return preloadLibsPromise;
      }
      preloadLibsPromise = import(MINDAR_IMAGE_THREE)
        .then(function (m) {
          window.MINDAR = window.MINDAR || {};
          window.MINDAR.IMAGE = window.MINDAR.IMAGE || {};
          window.MINDAR.IMAGE.MindARThree = m.MindARThree;
        })
        .then(function () {
          return import(GLTF_LOADER_ESM);
        })
        .then(function (m) {
          window.__GLTFLoader = m.GLTFLoader;
        })
        .catch(function (err) {
          preloadLibsPromise = null;
          throw err;
        });
      return preloadLibsPromise;
    }

    preloadLibs();

    function ICON(name) {
      return "./icons/" + name;
    }

    async function capturePngBlobFromCanvas(canvas) {
      const video = mindarThree && mindarThree.video;

      if (!video) {
        return new Promise((resolve) => {
          canvas.toBlob((b) => resolve(b), "image/png");
        });
      }

      const composite = document.createElement("canvas");
      composite.width = canvas.width;
      composite.height = canvas.height;
      const ctx = composite.getContext("2d");

      ctx.drawImage(video, 0, 0, composite.width, composite.height);
      ctx.drawImage(canvas, 0, 0);

      return new Promise((resolve) => {
        composite.toBlob((b) => resolve(b), "image/png");
      });
    }

    window.ICON = ICON;
    window.capturePngBlobFromCanvas = capturePngBlobFromCanvas;

    const hotspot2Info = {
      title: "Production Wing",
      body: "The production wing houses our advanced manufacturing equipment. This area operates 24/7 with automated processes and quality control systems.",
    };

    let mindarThree = null;
    let anchor = null;
    let placementRoot = null;
    let buildingModel = null;
    let planeModel = null;
    let hotspotsGroup = null;
    let billboardGroup = null;
    let pinMesh = null;
    let hitMesh = null;
    let raycaster = new THREE.Raycaster();
    let pointerNdc = new THREE.Vector2();

    let pinch = {
      active: false,
      dist0: 0,
      scale0: 1,
      minScale: 0.01,
      maxScale: 0.15,
      sensitivity: 1,
    };

    function attachPinch(canvas) {
      canvas.style.touchAction = "none";
      const dist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      canvas.addEventListener(
        "touchstart",
        (ev) => {
          if (ev.touches.length === 2) {
            ev.preventDefault();
            pinch.active = true;
            pinch.dist0 = dist(ev.touches[0], ev.touches[1]);
            pinch.scale0 = placementRoot ? placementRoot.scale.x : 1;
          }
        },
        { passive: false }
      );
      canvas.addEventListener(
        "touchmove",
        (ev) => {
          if (pinch.active && ev.touches.length === 2) {
            ev.preventDefault();
            const d = dist(ev.touches[0], ev.touches[1]);
            const factor = d / pinch.dist0;
            const newScale = THREE.MathUtils.clamp(
              pinch.scale0 * factor * pinch.sensitivity,
              pinch.minScale,
              pinch.maxScale
            );
            if (placementRoot) placementRoot.scale.setScalar(newScale);
          }
        },
        { passive: false }
      );
      const endPinch = (ev) => {
        if (ev.touches.length < 2) pinch.active = false;
      };
      canvas.addEventListener("touchend", endPinch, { passive: true });
      canvas.addEventListener("touchcancel", endPinch, { passive: true });
    }

    function loadGLB(loader, url) {
      return new Promise((resolve, reject) => {
        loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
      });
    }

    let ui = null;
    let infoCard = null;
    let planeLiftBaseZ = 0;
    let planeLiftTarget = 0;
    let arStarted = false;
    let scanBannerEl = null;

    function showTargetScanBanner() {
      if (scanBannerEl) scanBannerEl.classList.add("visible");
    }

    function hideTargetScanBanner() {
      if (scanBannerEl) scanBannerEl.classList.remove("visible");
    }

    function updateHotspotVisibility() {
      if (!hotspotsGroup) return;
      hotspotsGroup.visible =
        ui && ui.isPlaced && ui.activeIndex === 0 && !ui.isCameraMode && (!infoCard || !infoCard.isCardOpen());
    }

    function onCanvasPointerDown(ev) {
      if (!mindarThree || !ui) return;
      if (!ui.isPlaced || ui.activeIndex !== 0 || ui.isCameraMode) return;
      if (infoCard && infoCard.isCardOpen()) return;

      const canvas = mindarThree.renderer.domElement;
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, mindarThree.camera);

      const hits = raycaster.intersectObjects([pinMesh, hitMesh].filter(Boolean), true);
      if (hits.length > 0) {
        infoCard.show(hotspot2Info);
        hotspotsGroup.visible = false;
      }
    }

    async function launchFullScalePlane() {
      try {
        if (mindarThree) await mindarThree.stop();

        if (!window.__GLTFLoader) {
          await preloadLibs();
        }
        const GLTFLoaderCtor = window.__GLTFLoader;
        if (!GLTFLoaderCtor) {
          throw new Error("GLTFLoader not available");
        }

        const overlay = document.createElement("div");
        overlay.id = "plane-fullscale-overlay";
        Object.assign(overlay.style, {
          position: "fixed",
          inset: "0",
          zIndex: "8000",
          background: "transparent",
          display: "block",
        });
        document.body.appendChild(overlay);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.domElement.style.position = "fixed";
        renderer.domElement.style.inset = "0";
        renderer.domElement.style.zIndex = "8001";
        overlay.appendChild(renderer.domElement);

        let videoStream = null;
        const video = document.createElement("video");
        video.setAttribute("autoplay", "");
        video.setAttribute("muted", "");
        video.setAttribute("playsinline", "");
        Object.assign(video.style, {
          position: "fixed",
          inset: "0",
          zIndex: "8000",
          width: "100vw",
          height: "100vh",
          objectFit: "cover",
        });
        overlay.appendChild(video);
        try {
          videoStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: "environment",
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
          });
          video.srcObject = videoStream;
        } catch (e) {
          console.warn("Camera unavailable", e);
        }

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
          60,
          window.innerWidth / window.innerHeight,
          0.01,
          1000
        );
        camera.position.set(0, 1.6, 0);

        scene.add(new THREE.AmbientLight(0xffffff, 0.8));
        const dir = new THREE.DirectionalLight(0xffffff, 1.0);
        dir.position.set(2, 5, 3);
        scene.add(dir);

        const loader = new GLTFLoaderCtor();
        let planeMesh = null;
        let isPlaced = false;
        let planeIsLaunched = false;
        let fsPlaneLiftTarget = 0;
        let planeBaseY = 0;

        loader.load(
          "./plane.glb",
          function (gltf) {
            planeMesh = gltf.scene;
            planeMesh.scale.setScalar(1.0);
            planeMesh.visible = false;
            scene.add(planeMesh);
          },
          undefined,
          function (err) {
            console.error("Full-scale plane GLB load error:", err);
          }
        );

        const scanBanner = document.createElement("div");
        scanBanner.textContent = "Tap Place to position the plane";
        Object.assign(scanBanner.style, {
          position: "fixed",
          top: "max(80px, calc(env(safe-area-inset-top, 0px) + 70px))",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: "8200",
          background: "rgba(255,255,255,0.88)",
          color: "#1a1a1a",
          padding: "10px 18px",
          borderRadius: "999px",
          fontSize: "14px",
          fontWeight: "500",
          fontFamily: "system-ui,-apple-system,sans-serif",
          pointerEvents: "none",
          whiteSpace: "nowrap",
          boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
        });
        overlay.appendChild(scanBanner);

        const closeBtn = document.createElement("button");
        closeBtn.innerHTML = "×";
        Object.assign(closeBtn.style, {
          position: "fixed",
          top: "max(20px, env(safe-area-inset-top, 20px))",
          left: "20px",
          zIndex: "8200",
          width: "44px",
          height: "44px",
          background: "rgba(255,255,255,0.18)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          border: "1px solid rgba(255,255,255,0.45)",
          borderRadius: "50%",
          color: "white",
          fontSize: "24px",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui,-apple-system,sans-serif",
        });
        overlay.appendChild(closeBtn);

        const resetBtn = document.createElement("button");
        const resetImg = document.createElement("img");
        resetImg.src = "./icons/refresh_button.png";
        Object.assign(resetImg.style, { width: "42px", height: "42px", pointerEvents: "none" });
        resetBtn.appendChild(resetImg);
        Object.assign(resetBtn.style, {
          position: "fixed",
          top: "max(30px, env(safe-area-inset-top, 30px))",
          right: "30px",
          zIndex: "8200",
          background: "rgba(255,255,255,0.18)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          border: "1px solid rgba(255,255,255,0.45)",
          borderRadius: "50%",
          cursor: "pointer",
          display: "none",
          width: "56px",
          height: "56px",
          alignItems: "center",
          justifyContent: "center",
        });
        overlay.appendChild(resetBtn);

        const placeBtn = document.createElement("button");
        const placeBtnImg = document.createElement("img");
        placeBtnImg.src = "./icons/place_button.png";
        Object.assign(placeBtnImg.style, { width: "250px", height: "auto", pointerEvents: "none" });
        placeBtn.appendChild(placeBtnImg);
        Object.assign(placeBtn.style, {
          position: "fixed",
          bottom: "max(40px, env(safe-area-inset-bottom, 40px))",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: "8200",
          background: "transparent",
          border: "none",
          cursor: "pointer",
        });
        overlay.appendChild(placeBtn);

        const takeoffBtn = document.createElement("button");
        const takeoffImg = document.createElement("img");
        takeoffImg.src = "./icons/plane_take_off.png";
        Object.assign(takeoffImg.style, { width: "64px", height: "64px", pointerEvents: "none" });
        takeoffBtn.appendChild(takeoffImg);
        Object.assign(takeoffBtn.style, {
          position: "fixed",
          left: "22px",
          bottom: "max(160px, calc(env(safe-area-inset-bottom, 0px) + 160px))",
          zIndex: "8200",
          background: "rgba(255,255,255,0.18)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          border: "1px solid rgba(255,255,255,0.45)",
          borderRadius: "50%",
          cursor: "pointer",
          display: "none",
          width: "72px",
          height: "72px",
          alignItems: "center",
          justifyContent: "center",
        });
        overlay.appendChild(takeoffBtn);

        let planePinch = { active: false, dist0: 0, scale0: 1 };
        const pdist = function (t1, t2) {
          return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        };
        renderer.domElement.addEventListener(
          "touchstart",
          function (ev) {
            if (ev.touches.length === 2 && planeMesh) {
              planePinch.active = true;
              planePinch.dist0 = pdist(ev.touches[0], ev.touches[1]);
              planePinch.scale0 = planeMesh.scale.x;
            }
          },
          { passive: true }
        );
        renderer.domElement.addEventListener(
          "touchmove",
          function (ev) {
            if (planePinch.active && ev.touches.length === 2 && planeMesh) {
              const factor = pdist(ev.touches[0], ev.touches[1]) / planePinch.dist0;
              const s = THREE.MathUtils.clamp(planePinch.scale0 * factor, 0.1, 3.0);
              planeMesh.scale.setScalar(s);
            }
          },
          { passive: true }
        );
        renderer.domElement.addEventListener("touchend", function () {
          planePinch.active = false;
        });

        placeBtn.addEventListener("click", function () {
          if (!planeMesh) return;
          planeMesh.position.set(0, -1.5, -15);
          planeMesh.rotation.set(0, 0, 0);
          planeMesh.visible = true;
          planeBaseY = planeMesh.position.y;
          isPlaced = true;
          placeBtn.style.display = "none";
          scanBanner.style.display = "none";
          takeoffBtn.style.display = "flex";
          resetBtn.style.display = "flex";
        });

        takeoffBtn.addEventListener("click", function () {
          planeIsLaunched = !planeIsLaunched;
          takeoffImg.src = planeIsLaunched ? "./icons/plane_bring_back.png" : "./icons/plane_take_off.png";
          fsPlaneLiftTarget = planeIsLaunched ? 8 : 0;
        });

        resetBtn.addEventListener("click", function () {
          if (planeMesh) planeMesh.visible = false;
          isPlaced = false;
          planeIsLaunched = false;
          fsPlaneLiftTarget = 0;
          takeoffImg.src = "./icons/plane_take_off.png";
          placeBtn.style.display = "block";
          scanBanner.style.display = "block";
          takeoffBtn.style.display = "none";
          resetBtn.style.display = "none";
        });

        const onResize = function () {
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, window.innerHeight);
        };
        window.addEventListener("resize", onResize);

        closeBtn.addEventListener("click", async function () {
          window.removeEventListener("resize", onResize);
          renderer.setAnimationLoop(null);
          renderer.dispose();
          if (videoStream) videoStream.getTracks().forEach(function (t) { t.stop(); });
          overlay.remove();
          if (mindarThree) await mindarThree.start();
          if (ui) {
            ui.setActive(0);
            ui.setPlaneMode(false);
          }
        });

        renderer.setAnimationLoop(function () {
          if (planeMesh && isPlaced) {
            const targetY = planeBaseY + fsPlaneLiftTarget;
            planeMesh.position.y = THREE.MathUtils.lerp(planeMesh.position.y, targetY, 0.05);
          }
          renderer.render(scene, camera);
        });
      } catch (err) {
        console.error(err);
        if (mindarThree) await mindarThree.start().catch(function () {});
        if (ui) {
          ui.setActive(0);
          ui.setPlaneMode(false);
        }
        alert(
          "Could not open full-scale plane: " + (err && err.message ? err.message : String(err))
        );
      }
    }

    async function startARPipeline() {
      if (arStarted) return;
      arStarted = true;
      pinMesh = null;
      hitMesh = null;
      try {
        await preloadLibs();
        var MindARThree = window.MINDAR.IMAGE.MindARThree;
        var GLTFLoaderCtor = window.__GLTFLoader;
        const container = document.getElementById("ar-container");
        const loader = new GLTFLoaderCtor();

        mindarThree = new MindARThree({
          container,
          imageTargetSrc: "./targets.mind",
          uiLoading: "no",
          uiScanning: "no",
          uiError: "yes",
          filterMinCF: 0.001,
          filterBeta: 0.01,
          warmupTolerance: 5,
          missTolerance: 5,
          cameraDeviceId: undefined,
          facing: "environment",
          rendererSettings: { preserveDrawingBuffer: true },
        });

        (function patchMindARHighResVideo(m) {
          var origStartVideo = m._startVideo.bind(m);
          m._startVideo = function () {
            var self = this;
            return new Promise(function (resolve, reject) {
              if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                self.ui.showCompatibility();
                reject();
                return;
              }
              self.video = document.createElement("video");
              self.video.setAttribute("autoplay", "");
              self.video.setAttribute("muted", "");
              self.video.setAttribute("playsinline", "");
              self.video.style.position = "absolute";
              self.video.style.top = "0px";
              self.video.style.left = "0px";
              self.video.style.zIndex = "-2";
              self.container.appendChild(self.video);
              var videoConstraints = {
                width: { ideal: 1920 },
                height: { ideal: 1080 },
              };
              if (self.shouldFaceUser) {
                if (self.userDeviceId) {
                  videoConstraints.deviceId = { exact: self.userDeviceId };
                } else {
                  videoConstraints.facingMode = "user";
                }
              } else if (self.environmentDeviceId) {
                videoConstraints.deviceId = { exact: self.environmentDeviceId };
              } else {
                videoConstraints.facingMode = "environment";
              }
              navigator.mediaDevices
                .getUserMedia({ audio: false, video: videoConstraints })
                .then(function (stream) {
                  self.video.addEventListener("loadedmetadata", function () {
                    self.video.setAttribute("width", self.video.videoWidth);
                    self.video.setAttribute("height", self.video.videoHeight);
                    resolve();
                  });
                  self.video.srcObject = stream;
                })
                .catch(function (err) {
                  console.log("getUserMedia error (hi-res fallback)", err);
                  if (self.video && self.video.parentNode) {
                    self.video.parentNode.removeChild(self.video);
                  }
                  self.video = undefined;
                  origStartVideo().then(resolve).catch(reject);
                });
            });
          };
        })(mindarThree);

        const { renderer, scene, camera } = mindarThree;
        anchor = mindarThree.addAnchor(0);

        const ambient = new THREE.AmbientLight(0xffffff, 1.0);
        const dir = new THREE.DirectionalLight(0xffffff, 1.0);
        dir.position.set(0, 0, 5);
        scene.add(ambient, dir);

        placementRoot = new THREE.Group();
        anchor.group.add(placementRoot);

        const [building, plane] = await Promise.all([
          loadGLB(loader, "./building.glb"),
          loadGLB(loader, "./plane.glb"),
        ]);

        // Building
        building.position.set(3, 3, 0);
        building.rotation.set(Math.PI / 2, 0, 0);
        building.scale.setScalar(0.05);
        building.visible = true;
        placementRoot.add(building);

        // Plane
        plane.position.set(3, 3, 0);
        plane.rotation.set(Math.PI / 2, 0, 0);
        plane.scale.setScalar(0.05);
        plane.visible = false;
        placementRoot.add(plane);
        planeLiftBaseZ = 0;
        planeLiftTarget = 0;
        placementRoot.scale.setScalar(0.05);

        buildingModel = building;
        planeModel = plane;

        hotspotsGroup = new THREE.Group();
        placementRoot.add(hotspotsGroup);
        hotspotsGroup.visible = true;

        // Billboard sits directly above building center
        billboardGroup = new THREE.Group();
        billboardGroup.position.set(3, 3, 0.5);
        hotspotsGroup.add(billboardGroup);

        // Load pin texture
        const pinTex = await new THREE.TextureLoader().loadAsync(ICON("location_pin.png"));
        if ("colorSpace" in pinTex && THREE.SRGBColorSpace) pinTex.colorSpace = THREE.SRGBColorSpace;

        // Visible pin — faces up flat so it's visible from above
        const pinMat = new THREE.MeshBasicMaterial({
          map: pinTex,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        pinMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), pinMat);
        pinMesh.rotation.set(-Math.PI / 2, 0, 0);
        pinMesh.renderOrder = 999;
        billboardGroup.add(pinMesh);

        // Invisible hit mesh — same position, larger area for easier tapping
        const hitMat = new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthTest: false,
          side: THREE.DoubleSide,
        });
        hitMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), hitMat);
        hitMesh.rotation.set(-Math.PI / 2, 0, 0);
        hitMesh.renderOrder = 998;
        billboardGroup.add(hitMesh);

        attachPinch(renderer.domElement);
        renderer.domElement.addEventListener("pointerdown", onCanvasPointerDown);

        function autoPickCanvasWithRetries(tries, delayMs) {
          tries = tries || 12;
          delayMs = delayMs || 150;
          let remaining = tries;
          const attempt = () => {
            const ok = ui.autoSetCaptureCanvas();
            if (ok) return;
            remaining -= 1;
            if (remaining <= 0) return;
            setTimeout(attempt, delayMs);
          };
          setTimeout(attempt, delayMs);
        }

        infoCard = new window.HotspotInfoCard();
        infoCard.onClose = () => updateHotspotVisibility();

        ui = new window.ARUIManager();
        window.__arUI = ui;
        ui.getModelScale = () => placementRoot.scale.x;
        ui.setModelScale = (v) => placementRoot.scale.setScalar(v);
        ui.sliderMin = 0.01;
        ui.sliderMax = 0.15;
        ui.sliderDefault = 0.05;
        ui.updateSliderKnob(0.05, true);

        ui.onReset = () => {
          placementRoot.position.set(0, 0, 0);
          placementRoot.rotation.set(0, 0, 0);
          placementRoot.scale.setScalar(ui.sliderDefault);
          building.position.set(3, 3, 0);
          building.rotation.set(Math.PI / 2, 0, 0);
          building.visible = true;
          plane.visible = false;
          plane.position.set(3, 3, planeLiftBaseZ);
          plane.rotation.set(Math.PI / 2, 0, 0);
          planeLiftTarget = 0;
          ui.isAirplaneLaunched = false;
          ui.takeoffImg.src = ui.takeoffPng;
          if (billboardGroup) billboardGroup.position.set(3, 3, 0.5);
          ui.updateSliderKnob(ui.sliderDefault, true);
          ui.setPlaced(false);
          showTargetScanBanner();
          updateHotspotVisibility();
        };

        ui.onAction1 = () => {
          building.visible = true;
          plane.visible = false;
          updateHotspotVisibility();
        };
        ui.onAction2 = () => {
          launchFullScalePlane();
        };
        ui.onAction3 = () => {
          if (window.showHotspotPanel) {
            window.showHotspotPanel(() => {
              updateHotspotVisibility();
            });
          }
        };

        ui.onTakeoff = () => {
          planeLiftTarget = ui.isAirplaneLaunched ? 1 : 0;
        };

        ui.onCameraOpen = () => updateHotspotVisibility();
        ui.onCameraClose = () => {
          updateHotspotVisibility();
        };

        scanBannerEl = document.createElement("div");
        scanBannerEl.className = "ar-target-scan-banner";
        scanBannerEl.textContent = "Point camera at target image 📷";
        document.body.appendChild(scanBannerEl);

        anchor.onTargetFound = function () {
          hideTargetScanBanner();
          ui.setPlaced(true);
          autoPickCanvasWithRetries(8, 200);
          updateHotspotVisibility();
        };

        anchor.onTargetLost = function () {
          showTargetScanBanner();
          ui.setPlaced(false);
          updateHotspotVisibility();
        };

        ui.show();

        showTargetScanBanner();

        await mindarThree.start();
        if (mindarThree.video) {
          mindarThree.video.style.filter = "none";
          mindarThree.video.style.webkitFilter = "none";
        }

        document.body.classList.add("ar-launched");

        const launchBtn = document.getElementById("launchButton");
        if (launchBtn) launchBtn.disabled = false;

        renderer.setAnimationLoop(() => {
          if (planeModel) {
            const targetZ = planeLiftBaseZ - planeLiftTarget * 6;
            planeModel.position.z = THREE.MathUtils.lerp(planeModel.position.z, targetZ, 0.08);
          }

          renderer.render(scene, camera);
          if (mindarThree.cssRenderer) {
            mindarThree.cssRenderer.render(mindarThree.cssScene, camera);
          }
        });
      } catch (err) {
        arStarted = false;
        throw err;
      }
    }

    const loading = document.getElementById("splashLoading");
    const buttons = document.getElementById("splashButtons");
    const btnFactory = document.getElementById("btnFactory");
    const splashTagline = document.querySelector(".splash-tagline");
    const splashTaglineDefaultHTML = splashTagline ? splashTagline.innerHTML : "";

    function onReady() {
      if (loading) {
        loading.classList.add("ready");
      }
      setTimeout(function () {
        if (buttons) {
          buttons.classList.remove("loading");
          buttons.classList.add("visible");
        }
      }, 500);
    }

    btnFactory.addEventListener(
      "touchstart",
      function () {
        btnFactory.style.transform = "scale(0.96)";
        btnFactory.style.opacity = "0.85";
      },
      { passive: true }
    );
    btnFactory.addEventListener("touchend", function () {
      btnFactory.style.transform = "";
      btnFactory.style.opacity = "";
    });
    btnFactory.addEventListener("touchcancel", function () {
      btnFactory.style.transform = "";
      btnFactory.style.opacity = "";
    });
    btnFactory.addEventListener("mousedown", function () {
      btnFactory.style.transform = "scale(0.96)";
      btnFactory.style.opacity = "0.85";
    });
    btnFactory.addEventListener("mouseup", function () {
      btnFactory.style.transform = "";
      btnFactory.style.opacity = "";
    });

    function setFactoryLoading(on) {
      if (on) {
        btnFactory.style.opacity = "0.5";
        btnFactory.style.pointerEvents = "none";
      } else {
        btnFactory.style.opacity = "";
        btnFactory.style.pointerEvents = "";
      }
    }

    btnFactory.addEventListener("click", function () {
      setFactoryLoading(true);
      var splashButtonsEl = document.getElementById("splashButtons");
      if (splashButtonsEl) {
        splashButtonsEl.style.visibility = "hidden";
      }
      if (splashTagline) {
        splashTagline.textContent = "Loading AR Experience...";
      }
      if (loading) {
        loading.classList.remove("ready");
      }
      startARPipeline()
        .catch(function (err) {
          console.error(err);
          if (splashButtonsEl) {
            splashButtonsEl.style.visibility = "";
          }
          if (splashTagline) {
            splashTagline.innerHTML = splashTaglineDefaultHTML;
          }
          if (loading) {
            loading.classList.add("ready");
          }
          alert("Could not start AR: " + (err && err.message ? err.message : String(err)));
          arStarted = false;
        })
        .finally(function () {
          setFactoryLoading(false);
        });
    });

    const splash = document.querySelector(".splash");
    if (splash) {
      splash.addEventListener("animationend", function () {
        var ld = document.getElementById("splashLoading");
        if (ld && typeof ld._stopJetZeroSplashChrome === "function") {
          ld._stopJetZeroSplashChrome();
        }
        splash.remove();
      });
    }

    preloadLibs()
      .then(function () {
        onReady();
      })
      .catch(function (err) {
        console.error(err);
        alert("Could not load AR libraries: " + (err && err.message ? err.message : String(err)));
      });
})();
