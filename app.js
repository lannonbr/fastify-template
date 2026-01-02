import fastify from "fastify";
import fastifyView from "@fastify/view";
import fastifyStatic from "@fastify/static";
import fastifyFormbody from "@fastify/formbody";

import { Liquid } from "liquidjs";
import esbuild from "esbuild";

import fs from "node:fs";
import path from "node:path";
import url from "node:url";
import childProcess from "node:child_process";

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const viewsPath = path.join(__dirname, "views");

const staticsPath = path.join(__dirname, "statics");
const publicPath = path.join(__dirname, "public");

async function buildClientsideAssets() {
  if (!fs.existsSync(publicPath)) {
    fs.mkdirSync(publicPath);
  }

  childProcess.execSync(
    "npx tailwindcss -i ./statics/css/style.css -o ./public/css/style.css"
  );

  // build js bundle with esbuild
  await esbuild
    .build({
      entryPoints: [path.join(staticsPath, "js", "main.js")],
      bundle: true,
      minify: true,
      outfile: path.join(publicPath, "js", "main.js"),
      platform: "browser",
      external: ["fs", "path"],
    })
    .catch((error) => {
      console.error(`Failed to build JS bundle. Error: ${error}`);
      process.exit(1);
    });
}

const routePrefix = process.env.APP_ROUTE_PREFIX ?? "";

await buildClientsideAssets();

function getRoutePath(path = "") {
  const basePath = routePrefix ? `/${routePrefix}` : "/";
  if (!path) {
    return basePath;
  }
  return routePrefix ? `/${routePrefix}/${path}` : `/${path}`;
}

const app = fastify({
  routerOptions: {
    ignoreTrailingSlash: true,
  },
});

app.register(fastifyStatic, {
  root: publicPath,
  prefix: getRoutePath(),
});

app.register(fastifyView, {
  engine: {
    liquid: new Liquid({
      root: viewsPath,
      extname: ".liquid",
    }),
  },
});

app.register(fastifyFormbody);

app.get(getRoutePath(), (req, reply) => {
  return reply.view("./views/index.liquid", {
    routePrefix,
  });
});

app.listen({ port: 3000, host: "0.0.0.0" }, (err, address) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
  console.log(`Server is running on ${address}/${routePrefix}`);
});
