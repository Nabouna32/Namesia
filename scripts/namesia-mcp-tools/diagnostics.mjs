import path from "node:path";
import * as z from "zod/v4";

function parseTextDiagnostics(output) {
  const diagnostics = [];
  for (const line of output.split(/\r?\n/)) {
    const tsc = line.match(/^(.*?)(?:\((\d+),(\d+)\)|:(\d+):(\d+)):\s*(error|warning)\s+(TS\d+):\s*(.*)$/i);
    if (tsc !== null) {
      const lineNumber = tsc[2] !== undefined ? tsc[2] : tsc[4];
      const columnNumber = tsc[3] !== undefined ? tsc[3] : tsc[5];
      diagnostics.push({
        file: tsc[1],
        line: Number(lineNumber),
        column: Number(columnNumber),
        severity: tsc[6].toLowerCase(),
        code: tsc[7],
        message: tsc[8],
        raw: line,
      });
      continue;
    }
    const generic = line.match(/^(.*?):(\d+):(\d+):\s*(error|warning|warn):\s*(.*)$/i);
    if (generic !== null) {
      diagnostics.push({
        file: generic[1],
        line: Number(generic[2]),
        column: Number(generic[3]),
        severity: generic[4].toLowerCase() === "warn" ? "warning" : generic[4].toLowerCase(),
        message: generic[5],
        raw: line,
      });
    }
  }
  return diagnostics;
}

function parseEslint(value) {
  const diagnostics = [];
  for (const file of value) {
    const messages = Array.isArray(file.messages) ? file.messages : [];
    for (const message of messages) {
      diagnostics.push({
        file: file.filePath,
        line: message.line === undefined ? null : message.line,
        column: message.column === undefined ? null : message.column,
        severity: message.severity === 2 ? "error" : "warning",
        code: message.ruleId,
        message: message.message,
      });
    }
  }
  return diagnostics;
}

function parseSarif(value) {
  const runs = Array.isArray(value.runs) ? value.runs : [];
  return runs.flatMap((run) => {
    const results = Array.isArray(run.results) ? run.results : [];
    return results.map((result) => {
      const locations = Array.isArray(result.locations) ? result.locations : [];
      const location = locations.length > 0 ? locations[0].physicalLocation : null;
      const artifact = location !== null && location.artifactLocation !== undefined ? location.artifactLocation : null;
      const region = location !== null && location.region !== undefined ? location.region : null;
      const message = result.message !== undefined ? result.message : {};
      return {
        file: artifact !== null && artifact.uri !== undefined ? artifact.uri : null,
        line: region !== null && region.startLine !== undefined ? region.startLine : null,
        column: region !== null && region.startColumn !== undefined ? region.startColumn : null,
        severity: result.level !== undefined ? result.level : "warning",
        code: result.ruleId !== undefined ? result.ruleId : null,
        message: message.text !== undefined ? message.text : (message.markdown !== undefined ? message.markdown : ""),
      };
    });
  });
}

function parseJunit(output) {
  const diagnostics = [];
  const testcasePattern = /<testcase\b([^>]*)>([\s\S]*?)<\/testcase>/g;
  for (const match of output.matchAll(testcasePattern)) {
    const attributes = match[1];
    const body = match[2];
    const failure = body.match(/<(failure|error)\b([^>]*)>([\s\S]*?)<\/\1>/);
    if (failure === null) continue;
    const nameMatch = attributes.match(/\bname="([^"]*)"/);
    const fileMatch = attributes.match(/\bclassname="([^"]*)"/);
    const messageMatch = failure[2].match(/\bmessage="([^"]*)"/);
    const name = nameMatch === null ? "test" : nameMatch[1];
    const file = fileMatch === null ? null : fileMatch[1];
    const message = messageMatch === null ? failure[3].trim() : messageMatch[1];
    diagnostics.push({ file, line: null, column: null, severity: failure[1], code: name, message });
  }
  return diagnostics;
}

function parsePlaywright(value) {
  const diagnostics = [];
  function visitSuite(suite) {
    const specs = Array.isArray(suite.specs) ? suite.specs : [];
    for (const spec of specs) {
      const tests = Array.isArray(spec.tests) ? spec.tests : [];
      for (const test of tests) {
        if (test.status === "expected" || test.status === "skipped") continue;
        const results = Array.isArray(test.results) ? test.results : [];
        const errors = [];
        for (const result of results) {
          if (result.error !== undefined) errors.push(result.error);
          if (Array.isArray(result.errors)) errors.push(...result.errors);
        }
        const message = errors.map((error) => error.message !== undefined ? error.message : JSON.stringify(error)).join("\n");
        diagnostics.push({
          file: spec.file !== undefined ? spec.file : suite.file,
          line: spec.line !== undefined ? spec.line : null,
          column: spec.column !== undefined ? spec.column : null,
          severity: test.status === "flaky" ? "warning" : "error",
          code: test.title,
          message: message.length > 0 ? message : `Statut Playwright inattendu : ${test.status}`,
        });
      }
    }
    const children = Array.isArray(suite.suites) ? suite.suites : [];
    for (const child of children) visitSuite(child);
  }
  const suites = Array.isArray(value.suites) ? value.suites : [];
  for (const suite of suites) visitSuite(suite);
  const topLevelErrors = Array.isArray(value.errors) ? value.errors : [];
  for (const error of topLevelErrors) {
    diagnostics.push({
      file: null,
      line: null,
      column: null,
      severity: "error",
      code: "playwright-run",
      message: error.message !== undefined ? error.message : JSON.stringify(error),
    });
  }
  return diagnostics;
}

function parseJsonDiagnostics(value, parser) {
  if (parser === "sarif") return parseSarif(value);
  if (parser === "playwright") return parsePlaywright(value);
  if (parser === "eslint") {
    const results = Array.isArray(value) ? value : (Array.isArray(value.results) ? value.results : []);
    return parseEslint(results);
  }
  if (Array.isArray(value)) {
    const isEslint = value.every((item) => item !== null && Array.isArray(item.messages));
    if (isEslint) return parseEslint(value);
    return value.map((item) => ({
      file: item.file !== undefined ? item.file : (item.filePath !== undefined ? item.filePath : null),
      line: item.line !== undefined ? item.line : (item.lineNumber !== undefined ? item.lineNumber : null),
      column: item.column !== undefined ? item.column : null,
      severity: item.severity !== undefined ? item.severity : (item.level !== undefined ? item.level : "warning"),
      code: item.code !== undefined ? item.code : (item.ruleId !== undefined ? item.ruleId : null),
      message: item.message !== undefined ? item.message : (item.text !== undefined ? item.text : JSON.stringify(item)),
    }));
  }
  if (Array.isArray(value.diagnostics)) return value.diagnostics;
  if (Array.isArray(value.runs)) return parseSarif(value);
  return [];
}

export async function registerTools(server, context) {
  const { structuredTextResult, runExecutable, resolveExistingPath, getWorkspaceRoot } = context;

  server.registerTool("run_diagnostic", {
    description: "Exécute un programme et retourne un résultat normalisé avec diagnostics structurés et journaux bruts complets.",
    inputSchema: z.object({
      executable: z.string().min(1),
      arguments: z.array(z.string()).default([]),
      workingDirectory: z.string().default("."),
      environment: z.record(z.string(), z.string()).optional(),
      timeoutMs: z.number().int().positive().optional(),
      parser: z.enum(["auto", "json", "sarif", "eslint", "junit", "playwright", "tsc", "text"]).default("auto"),
    }),
  }, async ({ executable, arguments: commandArguments, workingDirectory, environment, timeoutMs, parser }) => {
    const cwd = await resolveExistingPath(workingDirectory);
    const startedAt = Date.now();
    const result = await runExecutable(executable, commandArguments, {
      cwd,
      env: environment === undefined ? process.env : { ...process.env, ...environment },
      ...(timeoutMs === undefined ? {} : { timeoutMs }),
    });
    const durationMs = Date.now() - startedAt;
    const combinedOutput = [result.stdout, result.stderr].filter(Boolean).join("\n");
    let diagnostics = [];
    let detectedParser = parser;

    if (parser === "junit") {
      diagnostics = parseJunit(combinedOutput);
    } else if (parser === "tsc" || parser === "text") {
      diagnostics = parseTextDiagnostics(combinedOutput);
    } else if (parser === "json" || parser === "sarif" || parser === "eslint" || parser === "auto") {
      const trimmed = result.stdout.trim();
      const expectsJson = parser !== "auto";
      const looksLikeJson = trimmed.startsWith("{") || trimmed.startsWith("[");
      if (trimmed.length === 0 && expectsJson) {
        throw new Error("La commande n'a produit aucun document JSON à analyser.");
      }
      if (looksLikeJson || expectsJson) {
        const parsed = JSON.parse(trimmed);
        if (parser === "auto") {
          const eslintOutput = Array.isArray(parsed) && parsed.every((item) => item !== null && Array.isArray(item.messages));
          detectedParser = eslintOutput ? "eslint" : (Array.isArray(parsed.runs) ? "sarif" : (Array.isArray(parsed.suites) ? "playwright" : "json"));
        }
        diagnostics = parseJsonDiagnostics(parsed, detectedParser);
      } else {
        detectedParser = "text";
        diagnostics = parseTextDiagnostics(combinedOutput);
      }
    }

    const relativeDirectory = path.relative(getWorkspaceRoot(), cwd);
    return structuredTextResult({
      executable,
      arguments: commandArguments,
      workingDirectory: relativeDirectory.length === 0 ? "." : relativeDirectory,
      exitCode: result.exitCode,
      signal: result.signal,
      timedOut: result.timedOut,
      durationMs,
      parser: detectedParser,
      diagnosticCount: diagnostics.length,
      diagnostics,
      stdout: result.stdout,
      stderr: result.stderr,
    });
  });
}
