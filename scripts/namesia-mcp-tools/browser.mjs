import { randomUUID } from "node:crypto";
import { mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import * as z from "zod/v4";

const sessions = new Map();

function getSession(id) {
  const session = sessions.get(id);
  if (!session) throw new Error("Session navigateur inconnue ou déjà fermée.");
  return session;
}

function getPage(session, pageId) {
  const id = pageId === undefined ? session.activePageId : pageId;
  const page = session.pages.get(id);
  if (!page || page.isClosed()) throw new Error("Onglet navigateur inconnu ou fermé.");
  session.activePageId = id;
  return { id, page };
}

function redactUrl(value) {
  const url = new URL(value);
  for (const key of url.searchParams.keys()) {
    if (/(token|secret|password|api[_-]?key|authorization|session|code)/i.test(key)) {
      url.searchParams.set(key, "[MASQUÉ]");
    }
  }
  return url.toString();
}

function redactText(value) {
  return value
    .replace(/(authorization\s*[:=]\s*bearer\s+)[^\s"'<>]+/gi, "$1[MASQUÉ]")
    .replace(/((?:token|secret|password|api[_-]?key)\s*[:=]\s*)[^\s"'<>]+/gi, "$1[MASQUÉ]");
}

function attachPage(session, page) {
  const pageId = randomUUID();
  session.pages.set(pageId, page);
  session.activePageId = pageId;

  page.on("console", (message) => {
    session.consoleEvents.push({
      pageId,
      type: message.type(),
      text: redactText(message.text()),
      location: message.location(),
      timestamp: new Date().toISOString(),
    });
  });
  page.on("pageerror", (error) => {
    session.consoleEvents.push({
      pageId,
      type: "pageerror",
      text: redactText(error.stack === undefined ? error.message : error.stack),
      timestamp: new Date().toISOString(),
    });
  });
  page.on("request", (request) => {
    session.networkEvents.push({
      pageId,
      type: "request",
      method: request.method(),
      url: redactUrl(request.url()),
      resourceType: request.resourceType(),
      timestamp: new Date().toISOString(),
    });
  });
  page.on("response", (response) => {
    session.networkEvents.push({
      pageId,
      type: "response",
      status: response.status(),
      statusText: response.statusText(),
      url: redactUrl(response.url()),
      timestamp: new Date().toISOString(),
    });
  });
  page.on("requestfailed", (request) => {
    const failure = request.failure();
    session.networkEvents.push({
      pageId,
      type: "requestfailed",
      method: request.method(),
      url: redactUrl(request.url()),
      failure: failure === null ? "Échec de requête sans détail fourni par Chromium." : failure.errorText,
      timestamp: new Date().toISOString(),
    });
  });

  return pageId;
}

export async function registerTools(server, context) {
  const { structuredTextResult, workspaceRoot } = context;

  server.registerTool("browser_open", {
    description: "Ouvre une session Chromium persistante et navigue vers une URL quelconque ; l'enregistrement vidéo est facultatif.",
    inputSchema: z.object({
      url: z.string().url(),
      headless: z.boolean().default(true),
      recordVideo: z.boolean().default(false),
    }),
  }, async ({ url, headless, recordVideo }) => {
    const browser = await chromium.launch({ headless });
    const videoDirectory = path.join(workspaceRoot, "test-results", "browser-videos");
    if (recordVideo) await mkdir(videoDirectory, { recursive: true });
    const browserContext = await browser.newContext({
      recordVideo: recordVideo ? { dir: videoDirectory, size: { width: 1280, height: 720 } } : undefined,
    });
    const sessionId = randomUUID();
    const session = {
      id: sessionId,
      browser,
      context: browserContext,
      pages: new Map(),
      activePageId: null,
      consoleEvents: [],
      networkEvents: [],
      recordVideo,
      videoDirectory,
      startedAt: new Date().toISOString(),
    };
    sessions.set(sessionId, session);
    const page = await browserContext.newPage();
    const pageId = attachPage(session, page);
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 0 });
    } catch (error) {
      await browser.close();
      sessions.delete(sessionId);
      throw error;
    }
    return structuredTextResult({
      sessionId,
      pageId,
      url: page.url(),
      title: await page.title(),
      headless,
      recordVideo,
    });
  });

  server.registerTool("browser_navigate", {
    description: "Navigue dans l'onglet actif ou désigné, sans délai maximal imposé par l'outil.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      url: z.string().url(),
      pageId: z.string().uuid().optional(),
      waitUntil: z.enum(["load", "domcontentloaded", "networkidle", "commit"]).default("domcontentloaded"),
    }),
  }, async ({ sessionId, url, pageId, waitUntil }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    await selected.page.goto(url, { waitUntil, timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, url: selected.page.url(), title: await selected.page.title() });
  });

  server.registerTool("browser_new_tab", {
    description: "Ouvre un nouvel onglet dans une session navigateur existante.",
    inputSchema: z.object({ sessionId: z.string().uuid(), url: z.string().url().optional() }),
  }, async ({ sessionId, url }) => {
    const session = getSession(sessionId);
    const page = await session.context.newPage();
    const pageId = attachPage(session, page);
    if (url !== undefined) await page.goto(url, { waitUntil: "domcontentloaded", timeout: 0 });
    return structuredTextResult({ sessionId, pageId, url: page.url(), title: await page.title() });
  });

  server.registerTool("browser_list_tabs", {
    description: "Liste les onglets ouverts dans une session navigateur.",
    inputSchema: z.object({ sessionId: z.string().uuid() }),
  }, async ({ sessionId }) => {
    const session = getSession(sessionId);
    const tabs = [];
    for (const [pageId, page] of session.pages) {
      if (!page.isClosed()) tabs.push({ pageId, url: page.url(), title: await page.title(), active: pageId === session.activePageId });
    }
    return structuredTextResult({ sessionId, tabs });
  });

  server.registerTool("browser_select_tab", {
    description: "Sélectionne l'onglet actif d'une session navigateur.",
    inputSchema: z.object({ sessionId: z.string().uuid(), pageId: z.string().uuid() }),
  }, async ({ sessionId, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    return structuredTextResult({ sessionId, pageId: selected.id, url: selected.page.url(), title: await selected.page.title() });
  });

  server.registerTool("browser_click", {
    description: "Clique sur un élément sélectionné par un sélecteur Playwright.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      selector: z.string().min(1),
      pageId: z.string().uuid().optional(),
      button: z.enum(["left", "right", "middle"]).default("left"),
      clickCount: z.number().int().positive().default(1),
    }),
  }, async ({ sessionId, selector, pageId, button, clickCount }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    await selected.page.locator(selector).click({ button, clickCount, timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, selector, clicked: true });
  });

  server.registerTool("browser_fill", {
    description: "Remplit un champ de formulaire avec une valeur texte.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      selector: z.string().min(1),
      value: z.string(),
      pageId: z.string().uuid().optional(),
    }),
  }, async ({ sessionId, selector, value, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    await selected.page.locator(selector).fill(value, { timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, selector, filled: true });
  });

  server.registerTool("browser_select", {
    description: "Sélectionne une ou plusieurs options dans un élément select.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      selector: z.string().min(1),
      value: z.union([z.string(), z.array(z.string())]),
      pageId: z.string().uuid().optional(),
    }),
  }, async ({ sessionId, selector, value, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    const values = await selected.page.locator(selector).selectOption(value, { timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, selector, selectedValues: values });
  });

  server.registerTool("browser_press", {
    description: "Envoie une touche clavier à un élément ou à la page.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      key: z.string().min(1),
      selector: z.string().optional(),
      pageId: z.string().uuid().optional(),
    }),
  }, async ({ sessionId, key, selector, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    if (selector !== undefined) await selected.page.locator(selector).press(key, { timeout: 0 });
    else await selected.page.keyboard.press(key);
    return structuredTextResult({ sessionId, pageId: selected.id, key, pressed: true });
  });

  server.registerTool("browser_hover", {
    description: "Survole un élément sélectionné par un sélecteur Playwright.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      selector: z.string().min(1),
      pageId: z.string().uuid().optional(),
    }),
  }, async ({ sessionId, selector, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    await selected.page.locator(selector).hover({ timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, selector, hovered: true });
  });

  server.registerTool("browser_wait", {
    description: "Attend un sélecteur ou un état de sélecteur sans délai maximal imposé par l'outil.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      selector: z.string().min(1),
      state: z.enum(["attached", "detached", "visible", "hidden"]).default("visible"),
      pageId: z.string().uuid().optional(),
    }),
  }, async ({ sessionId, selector, state, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    await selected.page.locator(selector).waitFor({ state, timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, selector, state, reached: true });
  });

  server.registerTool("browser_evaluate", {
    description: "Exécute un script JavaScript dans le contexte de la page et retourne sa valeur sérialisable.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      script: z.string().min(1),
      pageId: z.string().uuid().optional(),
    }),
  }, async ({ sessionId, script, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    const value = await selected.page.evaluate(script);
    return structuredTextResult({ sessionId, pageId: selected.id, value });
  });

  server.registerTool("browser_snapshot", {
    description: "Retourne le texte, l'arbre d'accessibilité et éventuellement le HTML de l'onglet.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      pageId: z.string().uuid().optional(),
      includeHtml: z.boolean().default(false),
    }),
  }, async ({ sessionId, pageId, includeHtml }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    const body = selected.page.locator("body");
    const result = {
      sessionId,
      pageId: selected.id,
      url: selected.page.url(),
      title: await selected.page.title(),
      text: await body.innerText(),
      accessibility: await body.ariaSnapshot(),
    };
    if (includeHtml) result.html = await selected.page.content();
    return structuredTextResult(result);
  });

  server.registerTool("browser_screenshot", {
    description: "Capture l'onglet actif ou désigné et enregistre le PNG dans test-results pour inspection avec read_image.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      pageId: z.string().uuid().optional(),
      fullPage: z.boolean().default(true),
    }),
  }, async ({ sessionId, pageId, fullPage }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    const directory = path.join(workspaceRoot, "test-results");
    await mkdir(directory, { recursive: true });
    const filename = `browser-${sessionId}-${Date.now()}.png`;
    const target = path.join(directory, filename);
    await selected.page.screenshot({ path: target, fullPage, timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, path: `test-results/${filename}`, captured: true });
  });

  server.registerTool("browser_console", {
    description: "Récupère les messages console et erreurs JavaScript observés dans la session.",
    inputSchema: z.object({ sessionId: z.string().uuid(), clear: z.boolean().default(false) }),
  }, async ({ sessionId, clear }) => {
    const session = getSession(sessionId);
    const events = [...session.consoleEvents];
    if (clear) session.consoleEvents.length = 0;
    return structuredTextResult({ sessionId, count: events.length, events, cleared: clear });
  });

  server.registerTool("browser_network", {
    description: "Récupère les requêtes, réponses et échecs réseau observés dans la session.",
    inputSchema: z.object({ sessionId: z.string().uuid(), clear: z.boolean().default(false) }),
  }, async ({ sessionId, clear }) => {
    const session = getSession(sessionId);
    const events = [...session.networkEvents];
    if (clear) session.networkEvents.length = 0;
    return structuredTextResult({ sessionId, count: events.length, events, cleared: clear });
  });

  server.registerTool("browser_reload", {
    description: "Recharge la page active ou désignée.",
    inputSchema: z.object({ sessionId: z.string().uuid(), pageId: z.string().uuid().optional() }),
  }, async ({ sessionId, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    await selected.page.reload({ waitUntil: "domcontentloaded", timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, url: selected.page.url(), reloaded: true });
  });

  server.registerTool("browser_back", {
    description: "Revient à la page précédente dans l'historique du navigateur.",
    inputSchema: z.object({ sessionId: z.string().uuid(), pageId: z.string().uuid().optional() }),
  }, async ({ sessionId, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    await selected.page.goBack({ waitUntil: "domcontentloaded", timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, url: selected.page.url() });
  });

  server.registerTool("browser_forward", {
    description: "Avance dans l'historique du navigateur.",
    inputSchema: z.object({ sessionId: z.string().uuid(), pageId: z.string().uuid().optional() }),
  }, async ({ sessionId, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    await selected.page.goForward({ waitUntil: "domcontentloaded", timeout: 0 });
    return structuredTextResult({ sessionId, pageId: selected.id, url: selected.page.url() });
  });

  server.registerTool("browser_set_viewport", {
    description: "Modifie la taille de viewport d'un onglet pour tester un format d'écran.",
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      pageId: z.string().uuid().optional(),
    }),
  }, async ({ sessionId, width, height, pageId }) => {
    const session = getSession(sessionId);
    const selected = getPage(session, pageId);
    await selected.page.setViewportSize({ width, height });
    return structuredTextResult({ sessionId, pageId: selected.id, width, height });
  });

  server.registerTool("browser_close", {
    description: "Ferme une session navigateur et sauvegarde les vidéos enregistrées, le cas échéant.",
    inputSchema: z.object({ sessionId: z.string().uuid() }),
  }, async ({ sessionId }) => {
    const session = getSession(sessionId);
    const pages = [...session.pages.entries()];
    await session.context.close();
    const videos = [];
    for (const [pageId, page] of pages) {
      const video = page.video();
      if (video === null) continue;
      const filename = `browser-${sessionId}-${pageId}.webm`;
      const target = path.join(session.videoDirectory, filename);
      const source = await video.path();
      await video.saveAs(target);
      if (source !== target) await unlink(source);
      videos.push({ pageId, path: path.relative(workspaceRoot, target).replaceAll(path.sep, "/") });
    }
    await session.browser.close();
    sessions.delete(sessionId);
    return structuredTextResult({ sessionId, closed: true, recordVideo: session.recordVideo, videos });
  });
}
