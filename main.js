const defaultProjects = [
  {
    title: "Promise in Darkness",
    platform: "YouTube",
    videoId: "yLoRhRTUZW4",
    url: "https://youtu.be/yLoRhRTUZW4",
    categories: ["short-films"],
    description: "Short film shared on YouTube.",
    layout: "project-card-wide",
  },
  {
    title: "Promise in Darkness — Trailer",
    platform: "YouTube",
    videoId: "UITqn7H5wos",
    url: "https://youtu.be/UITqn7H5wos",
    categories: ["short-films"],
    description: "Trailer for Promise in Darkness.",
    layout: "project-card-tall",
  },
  {
    title: "LEVEL UP",
    platform: "YouTube",
    videoId: "23x664YGM1k",
    url: "https://youtu.be/23x664YGM1k",
    categories: ["short-films"],
    description: "A motivational short film about a boy who changes his life alone.",
    layout: "project-card-offset",
  },
  {
    title: "Invisible Views",
    platform: "YouTube",
    videoId: "FmISZpCKsKs",
    url: "https://youtu.be/FmISZpCKsKs",
    categories: ["short-films"],
    description: "The untold story of an introvert creator, where online fame meets real-life silence.",
    layout: "project-card-wide project-card-low",
  },
  {
    title: "New Faces, New Vibes",
    platform: "Instagram",
    shortcode: "DdL56F6zxC9",
    url: "https://www.instagram.com/reel/DdL56F6zxC9/",
    categories: ["content-creation"],
    description: "New faces. New vibes. New beginnings. Welcome to the college life.",
    layout: "project-card-offset project-card-left",
  },
  {
    title: "Orientation Day Edit",
    platform: "Instagram",
    shortcode: "DcDVU1lPVeT",
    url: "https://www.instagram.com/reel/DcDVU1lPVeT/",
    categories: ["editing", "content-creation"],
    description: "An edit of Orientation Day.",
    layout: "project-card-wide",
  },
  {
    title: "Soori — Transition Edit",
    platform: "Instagram",
    shortcode: "DcndY-VhnHm",
    url: "https://www.instagram.com/reel/DcndY-VhnHm/",
    categories: ["editing", "content-creation"],
    description: "A Soori transition edit, moving from comedy to mass vibes.",
    layout: "project-card-tall project-card-right",
  },
  {
    title: "From Pitch to Podium",
    platform: "Instagram",
    shortcode: "DP839XkkzaW",
    url: "https://www.instagram.com/reel/DP839XkkzaW/",
    categories: ["content-creation"],
    description: "A reel about St. Martin’s NDLI Team and its recognition.",
    layout: "project-card-wide project-card-low",
  },
  {
    title: "Quiet Water",
    platform: "Photography",
    format: "Landscape photograph",
    image: "assets/quiet-water.jpg",
    alt: "A calm lake below tree-covered hills",
    url: "assets/quiet-water.jpg",
    categories: ["photography"],
    description: "A quiet lake framed by forested hills and a wide, open sky.",
    layout: "project-card-wide",
  },
  {
    title: "Last Light",
    platform: "Photography",
    format: "Landscape photograph",
    image: "assets/last-light.jpg",
    alt: "Orange sunset behind distant trees and power lines",
    url: "assets/last-light.jpg",
    categories: ["photography"],
    description: "The last warm light of day settles over a distant tree line.",
    layout: "project-card-offset project-card-left",
  },
  {
    title: "The Crossing",
    platform: "Photography",
    format: "Landscape photograph",
    image: "assets/crossing.jpg",
    alt: "A wooden walkway reaching into still water at dusk",
    url: "assets/crossing.jpg",
    categories: ["photography"],
    description: "A long wooden walkway leads toward the water in the fading light.",
    layout: "project-card-tall project-card-right",
  },
];

const projects = window.siteProjects || defaultProjects;

const categoryLabels = {
  editing: "Editing",
  cinematography: "Cinematography",
  photography: "Photography",
  "short-films": "Short Films",
  "content-creation": "Content Creation",
};

const filterButtons = [...document.querySelectorAll(".filter-button")];
const projectGrid = document.querySelector("#project-grid");
const emptyResults = document.querySelector("#empty-results");
const dialog = document.querySelector(".project-dialog");
const dialogLayout = document.querySelector(".dialog-layout");
const dialogMedia = document.querySelector("#dialog-media");
const dialogTitle = document.querySelector("#dialog-title");
const dialogKicker = document.querySelector(".dialog-kicker");
const dialogDescription = document.querySelector(".dialog-description");
const dialogSourceLink = document.querySelector(".dialog-source-link");
const projectDetailValues = [...document.querySelectorAll(".project-details dd")];
const dialogClose = document.querySelector(".dialog-close");
const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
const heroTilt = document.querySelector("[data-tilt]");
let lastProjectTrigger = null;

function makeText(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

function makeProjectCard(project, index) {
  const categoryNames = project.categories.map((category) => categoryLabels[category]);
  const contentSummary = categoryNames.includes(project.platform)
    ? categoryNames.join(" and ")
    : `${categoryNames.join(" and ")}, ${project.platform}`;
  const card = document.createElement("button");
  card.type = "button";
  card.className = `project-card ${project.layout}`;
  card.dataset.project = String(index);
  card.dataset.category = project.categories.join(" ");
  card.setAttribute("aria-label", `Open ${project.title}, ${contentSummary}`);

  const imageWrap = document.createElement("span");
  imageWrap.className = "project-image-wrap";

  if (project.platform === "YouTube") {
    const image = document.createElement("img");
    image.src = `https://i.ytimg.com/vi/${project.videoId}/hqdefault.jpg`;
    image.alt = `YouTube thumbnail for ${project.title}`;
    image.loading = "lazy";
    image.decoding = "async";
    imageWrap.append(image, makeText("span", "media-chip", "YOUTUBE"));
  } else if (project.platform === "Instagram") {
    imageWrap.classList.add("is-reel-poster", `reel-poster-${index + 1}`);
    const poster = document.createElement("span");
    poster.className = "reel-poster-art";
    poster.setAttribute("aria-hidden", "true");
    poster.append(
      makeText("span", "poster-kicker", "INSTAGRAM / REEL"),
      makeText("span", "poster-number", String(index + 1).padStart(2, "0")),
      makeText("span", "poster-title", project.title),
    );
    imageWrap.append(poster);
  } else {
    imageWrap.classList.add("is-photograph");
    const image = document.createElement("img");
    image.src = project.image;
    image.alt = project.alt;
    image.loading = "lazy";
    image.decoding = "async";
    imageWrap.append(image, makeText("span", "media-chip", "PHOTOGRAPHY"));
  }

  imageWrap.append(makeText("span", "image-veil", ""));
  imageWrap.append(makeText("span", "project-open", "↗"));

  const meta = document.createElement("span");
  meta.className = "project-meta";
  meta.append(
    makeText("span", "project-index", `${String(index + 1).padStart(2, "0")} / ${project.platform.toUpperCase()}`),
    makeText("span", "project-title", project.title),
  );

  const type = document.createElement("span");
  type.className = "project-type";
  type.append(document.createTextNode(categoryNames.join(" · ")));
  if (!categoryNames.includes(project.platform)) {
    type.append(document.createTextNode("  "));
    const divider = document.createElement("i");
    divider.textContent = "·";
    type.append(divider, document.createTextNode(` ${project.platform}`));
  }
  meta.append(type);
  card.append(imageWrap, meta);
  card.addEventListener("click", () => openProject(project, index, card));
  if (matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    card.addEventListener("pointermove", (event) => {
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      card.style.setProperty("--card-tilt-x", `${(-y * 5).toFixed(2)}deg`);
      card.style.setProperty("--card-tilt-y", `${(x * 6).toFixed(2)}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--card-tilt-x", "0deg");
      card.style.setProperty("--card-tilt-y", "0deg");
    });
  }
  return card;
}

function openProject(project, index, trigger) {
  lastProjectTrigger = trigger;
  dialogTitle.textContent = project.title;
  dialogKicker.innerHTML = `SELECTED WORK <span class="eyebrow-number">/ ${String(index + 1).padStart(2, "0")}</span>`;
  dialogDescription.textContent = project.description;
  dialogSourceLink.href = project.url;
  dialogSourceLink.innerHTML = `${project.platform === "YouTube" ? "WATCH ON YOUTUBE" : project.platform === "Instagram" ? "OPEN ON INSTAGRAM" : "VIEW FULL IMAGE"} <span aria-hidden="true">↗</span>`;
  projectDetailValues[0].textContent = project.format || (project.platform === "YouTube" ? (project.title.includes("Trailer") ? "Film trailer" : "Short film") : "Short-form reel");
  projectDetailValues[1].textContent = project.platform;

  dialogMedia.classList.toggle("is-vertical", project.platform === "Instagram");
  dialogLayout.classList.toggle("is-instagram", project.platform === "Instagram");
  dialogLayout.classList.toggle("is-photography", project.platform === "Photography");
  if (project.platform === "Photography") {
    const image = document.createElement("img");
    image.src = project.image;
    image.alt = project.alt;
    image.loading = "eager";
    image.decoding = "async";
    image.className = "dialog-photo";
    dialogMedia.replaceChildren(image);
    dialog.showModal();
    dialogClose.focus();
    return;
  }

  const frame = document.createElement("iframe");
  frame.title = `${project.title} — ${project.platform} video`;
  frame.loading = "lazy";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allowFullscreen = true;

  if (project.platform === "YouTube") {
    frame.src = `https://www.youtube-nocookie.com/embed/${project.videoId}?rel=0`;
    frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  } else {
    frame.src = `https://www.instagram.com/reel/${project.shortcode}/embed/`;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
  }

  dialogMedia.replaceChildren(frame);
  dialog.showModal();
  dialogClose.focus();
}

projects.forEach((project, index) => projectGrid.append(makeProjectCard(project, index)));
document.querySelector('[data-filter="all"] span').textContent = projects.length;
const collectionNote = document.querySelector(".collection-note");
for (const node of collectionNote.childNodes) {
  if (node.nodeType === Node.TEXT_NODE) node.textContent = node.textContent.replace(/\b11 SELECTED WORKS/, projects.length + " SELECTED WORKS");
}

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealTargets = [...document.querySelectorAll(".section-heading, .project-card, .manifesto, .about-content, .contact-main")];
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });
    revealTargets.forEach((target, index) => {
      target.classList.add("reveal-on-scroll");
      target.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 55}ms`);
      revealObserver.observe(target);
    });
  }
}

if (heroTilt && matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  heroTilt.addEventListener("pointermove", (event) => {
    const bounds = heroTilt.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    heroTilt.style.setProperty("--tilt-x", `${(-y * 5).toFixed(2)}deg`);
    heroTilt.style.setProperty("--tilt-y", `${(x * 8).toFixed(2)}deg`);
  });
  heroTilt.addEventListener("pointerleave", () => {
    heroTilt.style.setProperty("--tilt-x", "0deg");
    heroTilt.style.setProperty("--tilt-y", "-5deg");
  });
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });

    let visibleCount = 0;
    [...projectGrid.children].forEach((card) => {
      const matches = filter === "all" || card.dataset.category.split(" ").includes(filter);
      card.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    emptyResults.hidden = visibleCount !== 0;
  });
});

dialogClose.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  dialogMedia.replaceChildren();
  dialogLayout.classList.remove("is-instagram", "is-photography");
  if (lastProjectTrigger) lastProjectTrigger.focus();
});

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open menu" : "Close menu");
  siteNav.classList.toggle("is-open", !isOpen);
});

siteNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    siteNav.classList.remove("is-open");
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    siteNav.classList.remove("is-open");
  }
});

document.querySelector("#year").textContent = new Date().getFullYear();
