const services = {
  accounting: {
    tabId: "tab-accounting",
    title: "Gestión contable y tributaria",
    summary: "Acompañamiento para organizar, revisar y mantener al día la información contable y las obligaciones tributarias de la empresa.",
    image: "assets/images/contable-01.png",
    imageAlt: "Documentos contables, libros de registro y calculadora durante un proceso de revisión",
    items: ["Contaduría pública", "Asistencia contable", "Asistencia tributaria", "Preparación y revisión de información"]
  },
  audit: {
    tabId: "tab-audit",
    title: "Revisión, auditoría y control",
    summary: "Revisión independiente para evaluar la información, fortalecer los controles y respaldar decisiones empresariales.",
    image: "assets/images/auditoria.png",
    imageAlt: "Expedientes y documentos contables durante un proceso de auditoría y revisión",
    items: ["Revisoría fiscal", "Auditoría", "Control interno", "Revisión de información contable y financiera"]
  },
  outsourcing: {
    tabId: "tab-outsourcing",
    title: "Outsourcing y gestión financiera",
    summary: "Apoyo especializado para reforzar la operación contable y financiera cuando el equipo interno necesita capacidad adicional.",
    image: "assets/images/finanzas.png",
    imageAlt: "Estación de trabajo con documentos, agenda y herramientas para seguimiento financiero y operativo",
    items: ["Outsourcing contable y financiero", "Apoyo a equipos internos", "Análisis financiero", "Gestión de reportes y entregables"]
  }
};

const serviceTabs = document.querySelectorAll(".services-tab");
const servicePanel = document.querySelector("#services-panel");
const serviceImage = document.querySelector("#services-panel-image");
const serviceTitle = document.querySelector("#services-panel-title");
const serviceSummary = document.querySelector("#services-panel-summary");
const serviceList = document.querySelector("#services-panel-list");

function showService(serviceKey) {
  const service = services[serviceKey];
  if (!service || !servicePanel) return;

  serviceTabs.forEach((tab) => {
    const isSelected = tab.dataset.service === serviceKey;
    tab.classList.toggle("is-active", isSelected);
    tab.setAttribute("aria-selected", String(isSelected));
    tab.setAttribute("tabindex", isSelected ? "0" : "-1");
  });

  servicePanel.classList.add("is-changing");
  window.setTimeout(() => {
    serviceTitle.textContent = service.title;
    serviceSummary.textContent = service.summary;
    serviceImage.src = service.image;
    serviceImage.alt = service.imageAlt;
    servicePanel.setAttribute("aria-labelledby", service.tabId);
    serviceList.replaceChildren(...service.items.map((item) => {
      const listItem = document.createElement("li");
      listItem.textContent = item;
      return listItem;
    }));
    servicePanel.classList.remove("is-changing");
  }, 160);
}

serviceTabs.forEach((tab) => {
  tab.addEventListener("click", () => showService(tab.dataset.service));
});

serviceTabs.forEach((tab, index) => {
  tab.addEventListener("keydown", (event) => {
    const lastIndex = serviceTabs.length - 1;
    let nextIndex = index;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex =
          index === lastIndex
            ? 0
            : index + 1;
        break;

      case "ArrowLeft":
      case "ArrowUp":
        nextIndex =
          index === 0
            ? lastIndex
            : index - 1;
        break;

      case "Home":
        nextIndex = 0;
        break;

      case "End":
        nextIndex = lastIndex;
        break;

      default:
        return;
    }

    event.preventDefault();

    const nextTab = serviceTabs[nextIndex];

    nextTab.focus();
    showService(nextTab.dataset.service);
  });
});

const hero = document.querySelector(".hero");
const heroImage = hero?.querySelector(".hero__background");
const heroCanvas = hero?.querySelector(".hero__flowmap");
const supportsHeroPointer =
  window.matchMedia("(pointer: fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function createHeroFlowmap() {
  if (!hero || !heroImage || !heroCanvas || !supportsHeroPointer) return null;

  const gl = heroCanvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance"
  });
  if (!gl) return null;

  const vertexSource = `
    attribute vec2 position;
    varying vec2 vUv;
    void main() {
      vUv = position * 0.5 + 0.5;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  const fragmentSource = `
  precision mediump float;

  #define TRAIL_LENGTH 10

  varying vec2 vUv;

  uniform sampler2D image;
  uniform vec2 resolution;
  uniform vec2 imageSize;
  uniform vec2 trail[TRAIL_LENGTH];
  uniform vec2 velocity[TRAIL_LENGTH];
  uniform float energy[TRAIL_LENGTH];

  vec2 coverUv(vec2 uv) {
    float canvasRatio = resolution.x / resolution.y;
    float imageRatio = imageSize.x / imageSize.y;

    vec2 scale = vec2(1.0);

    if (canvasRatio > imageRatio) {
      scale.y = imageRatio / canvasRatio;
    } else {
      scale.x = canvasRatio / imageRatio;
    }

    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 uv = vUv;
    vec2 displacement = vec2(0.0);

    float aspect = resolution.x / resolution.y;
    float blueWake = 0.0;
    float orangeCore = 0.0;

    for (int i = 0; i < TRAIL_LENGTH; i++) {
      vec2 delta = uv - trail[i];

      delta.x *= aspect;

      float influence =
        exp(-dot(delta, delta) * 58.0) *
        energy[i];

      vec2 direction = velocity[i];
      vec2 curl = vec2(-direction.y, direction.x);

      displacement +=
        (direction * 0.72 + curl * 0.28) *
        influence;

      float speed = smoothstep(
        0.018,
        0.28,
        length(direction)
      );

      blueWake +=
        influence *
        speed *
        (1.0 - float(i) * 0.055);

      if (i == 0) {
        float core =
          exp(-dot(delta, delta) * 175.0);

        orangeCore =
          core *
          speed *
          energy[i];
      }
    }

    vec2 sampleUv = coverUv(
      clamp(
        uv - displacement * 0.031,
        0.001,
        0.999
      )
    );

    vec3 color = texture2D(
      image,
      sampleUv
    ).rgb;

    blueWake = clamp(
      blueWake,
      0.0,
      1.0
    );

    orangeCore = clamp(
      orangeCore,
      0.0,
      1.0
    );

    color +=
      vec3(0.12, 0.39, 0.62) *
      blueWake *
      0.19;

    color +=
      vec3(0.95, 0.34, 0.06) *
      orangeCore *
      0.11;

    gl_FragColor = vec4(color, 1.0);
  }
`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertexShader = compile(gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = compile(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertexShader || !fragmentShader) return null;

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, heroImage);

  const uniforms = {
    resolution: gl.getUniformLocation(program, "resolution"),
    imageSize: gl.getUniformLocation(program, "imageSize"),
    trail: gl.getUniformLocation(program, "trail[0]"),
    velocity: gl.getUniformLocation(program, "velocity[0]"),
    energy: gl.getUniformLocation(program, "energy[0]")
  };

  const length = 10;
  const points = Array.from({ length }, () => ({ x: 0.5, y: 0.5, vx: 0, vy: 0, energy: 0 }));
  let targetX = 0.5;
  let targetY = 0.5;
  let previousX = targetX;
  let previousY = targetY;
  let targetVelocityX = 0;
  let targetVelocityY = 0;
  let active = false;
  let frame = null;
  let heroVisible = true;
  let pageVisible = !document.hidden;
  let destroyed = false;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.round(heroCanvas.clientWidth * ratio);
    const height = Math.round(heroCanvas.clientHeight * ratio);
    if (heroCanvas.width !== width || heroCanvas.height !== height) {
      heroCanvas.width = width;
      heroCanvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  function render() {
    if (
      destroyed ||
      !heroVisible ||
      !pageVisible
    ) {
      frame = null;
      return;
    }

    resize();
    const head = points[0];
    head.x += (targetX - head.x) * 0.34;
    head.y += (targetY - head.y) * 0.34;
    head.vx += (targetVelocityX - head.vx) * 0.22;
    head.vy += (targetVelocityY - head.vy) * 0.22;
    head.energy += ((active ? 1 : 0) - head.energy) * (active ? 0.18 : 0.055);

    for (let index = 1; index < length; index += 1) {
      const point = points[index];
      const leader = points[index - 1];
      point.x += (leader.x - point.x) * 0.24;
      point.y += (leader.y - point.y) * 0.24;
      point.vx += (leader.vx - point.vx) * 0.18;
      point.vy += (leader.vy - point.vy) * 0.18;
      point.energy += (leader.energy * 0.84 - point.energy) * 0.16;
    }

    targetVelocityX *= 0.86;
    targetVelocityY *= 0.86;
    gl.uniform2f(uniforms.resolution, heroCanvas.width, heroCanvas.height);
    gl.uniform2f(uniforms.imageSize, heroImage.naturalWidth, heroImage.naturalHeight);
    gl.uniform2fv(uniforms.trail, new Float32Array(points.flatMap((point) => [point.x, point.y])));
    gl.uniform2fv(uniforms.velocity, new Float32Array(points.flatMap((point) => [point.vx, point.vy])));
    gl.uniform1fv(uniforms.energy, new Float32Array(points.map((point) => point.energy)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(render);
  }

  function startRendering() {
    if (
      destroyed ||
      frame !== null ||
      !heroVisible ||
      !pageVisible
    ) {
      return;
    }

    frame = requestAnimationFrame(render);
  }

  function stopRendering() {
    if (frame === null) return;

    cancelAnimationFrame(frame);
    frame = null;
  }

  function move(event) {
    const bounds = hero.getBoundingClientRect();
    const x = Math.min(Math.max((event.clientX - bounds.left) / bounds.width, 0), 1);
    const y = 1 - Math.min(Math.max((event.clientY - bounds.top) / bounds.height, 0), 1);
    targetVelocityX = Math.max(-0.9, Math.min(0.9, (x - previousX) * 5.5));
    targetVelocityY = Math.max(-0.9, Math.min(0.9, (y - previousY) * 5.5));
    targetX = x;
    targetY = y;
    previousX = x;
    previousY = y;
    active = true;

    const normalizedX = x - 0.5;
    const normalizedY = (1 - y) - 0.5;
    hero.style.setProperty("--hero-shift-x", `${normalizedX * -14}px`);
    hero.style.setProperty("--hero-shift-y", `${normalizedY * -14}px`);
  }

  function leave() {
    active = false;
    hero.style.setProperty("--hero-shift-x", "0px");
    hero.style.setProperty("--hero-shift-y", "0px");
  }

  const heroVisibilityObserver =
  new IntersectionObserver(
    ([entry]) => {
      heroVisible = entry.isIntersecting;

      if (heroVisible) {
        startRendering();
      } else {
        active = false;
        stopRendering();
      }
    },
    {
      /*
       * Conserva el render unos 100px antes
       * de entrar o salir para evitar saltos.
       */
      rootMargin: "100px 0px",
      threshold: 0
    }
  );

  function handlePageVisibility() {
    pageVisible = !document.hidden;

    if (pageVisible && heroVisible) {
      startRendering();
    } else {
      active = false;
      stopRendering();
    }
  }

  function handleContextLost(event) {
    event.preventDefault();

    active = false;
    stopRendering();

    /*
    * Si WebGL falla, recuperamos inmediatamente
    * la fotografía original.
    */
    hero.classList.remove("has-flowmap");
  }

  hero.addEventListener(
    "pointermove",
    move
  );

  hero.addEventListener(
    "pointerleave",
    leave
  );

  window.addEventListener(
    "resize",
    resize,
    { passive: true }
  );

  document.addEventListener(
    "visibilitychange",
    handlePageVisibility
  );

  heroCanvas.addEventListener(
    "webglcontextlost",
    handleContextLost
  );

  heroVisibilityObserver.observe(hero);

  hero.classList.add("has-flowmap");

  startRendering();

  return () => {
    destroyed = true;
    active = false;

    stopRendering();
    heroVisibilityObserver.disconnect();

    hero.removeEventListener(
      "pointermove",
      move
    );

    hero.removeEventListener(
      "pointerleave",
      leave
    );

    window.removeEventListener(
      "resize",
      resize
    );

    document.removeEventListener(
      "visibilitychange",
      handlePageVisibility
    );

    heroCanvas.removeEventListener(
      "webglcontextlost",
      handleContextLost
    );

    hero.classList.remove("has-flowmap");
  };
}

if (heroImage?.complete) {
  createHeroFlowmap();
} else {
  heroImage?.addEventListener("load", createHeroFlowmap, { once: true });
}

const revealGroups = [
  {
    selector:
      ".special-processes__content, .special-processes__visual",
    step: 110
  },
  {
    selector: ".needs-section__intro",
    step: 0
  },
  {
    selector: ".needs-folder",
    step: 0
  },
  {
    selector:
      ".services-section__header, .services-tabs, .services-panel",
    step: 100
  },
  {
    selector: ".specialties-section__header",
    step: 0
  },
  {
    selector: ".specialty-book",
    step: 0
  },
  {
    selector: ".specialties-section__instruction",
    step: 0
  },
  {
    selector:
      ".experience-section__years, .experience-section__content, .experience-section__brand",
    step: 100
  },
  {
    selector: ".experience-clients__inner h3",
    step: 0
  },
  {
    selector: ".experience-client",
    step: 80
  }
];

const reduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

function initializeScrollReveals() {
  const revealElements = [];

  revealGroups.forEach(({ selector, step }) => {
    document
      .querySelectorAll(selector)
      .forEach((element, index) => {
        element.classList.add("scroll-reveal");

        element.style.setProperty(
          "--reveal-delay",
          `${index * step}ms`
        );

        revealElements.push(element);
      });
  });

  if (
    reduceMotion.matches ||
    !("IntersectionObserver" in window)
  ) {
    revealElements.forEach((element) => {
      element.classList.add("is-revealed");
    });

    return;
  }

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      const element = entry.target;

      /*
       * La entrada se activa cuando al menos
       * el 14% del elemento está visible.
       */
      if (entry.intersectionRatio >= 0.14) {
        element.classList.add("is-revealed");
        return;
      }

      /*
       * Solo reiniciamos la animación cuando
       * el elemento salió completamente.
       */
      if (entry.intersectionRatio === 0) {
        element.classList.remove("is-revealed");
      }
    });
  },
  {
    threshold: [0, 0.14],
    rootMargin: "0px 0px -8% 0px"
  }
);

  requestAnimationFrame(() => {
    revealElements.forEach((element) => {
      observer.observe(element);
    });
  });
}

initializeScrollReveals();
