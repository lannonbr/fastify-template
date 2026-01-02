let routePrefix = document
  .querySelector("meta[name='routePrefix']")
  .getAttribute("content");

if (routePrefix === "/") {
  routePrefix = "";
}
