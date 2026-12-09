"use strict";

// Keep the diagram in the topic's reading flow when its selected path changes height.
const mapFrame = document.querySelector(".runtime-map iframe");
let mapObserver;

function fitArchitectureMap() {
  const diagram = mapFrame.contentDocument?.querySelector("main");
  if (!diagram || !window.ResizeObserver) return;
  mapObserver?.disconnect();
  mapObserver = new ResizeObserver(() => {
    const height = Math.ceil(diagram.getBoundingClientRect().height);
    if (height > 0) mapFrame.style.height = height + "px";
  });
  mapObserver.observe(diagram);
}

mapFrame.addEventListener("load", fitArchitectureMap);
fitArchitectureMap();
