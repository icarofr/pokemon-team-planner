import { definePlugin, defineRule } from "@oxlint/plugins";
import { Predicate } from "effect";

const normalize = (filename: string) => filename.replaceAll("\\", "/");

const isTestFile = (filename: string) =>
  /\.(?:test|spec)\.[cm]?[jt]sx?$/u.test(filename) ||
  filename.includes("/test/");

const isBrowserModule = (filename: string) =>
  /\/apps\/[^/]+\/src\/(?:client|features|dev\/client|dev\/features)\//u.test(
    filename
  );

const isRuntimeSource = (filename: string) =>
  /\/(?:apps|packages)\/[^/]+\/src\//u.test(filename) && !isTestFile(filename);

const BROWSER_GLOBALS = new Set([
  "window",
  "document",
  "navigator",
  "localStorage",
  "sessionStorage",
]);

const HAND_ROLLED_SURFACE_CALLS = new Map<string, ReadonlySet<string>>([
  ["HttpApi", new Set(["make"])],
  ["HttpApiEndpoint", new Set(["del", "get", "patch", "post", "put"])],
  ["HttpApiGroup", new Set(["make"])],
  ["Rpc", new Set(["make"])],
  ["RpcGroup", new Set(["make"])],
  ["Tool", new Set(["make"])],
  ["Toolkit", new Set(["make"])],
]);

const ALLOWED_BROWSER_WORKSPACE_IMPORTS = new Set([
  "@poketeam/core/contracts",
  "@poketeam/core/games",
  "@poketeam/core/planner-client",
  "@poketeam/core/ports",
  "@poketeam/core/team-vault-off",
  "@poketeam/capability/rpc-group",
  "@poketeam/capability/web-mcp",
  "@poketeam/team-vault/browser",
]);

const FORBIDDEN_CORE_IMPORTS = new Set([
  "@poketeam/team-vault",
  "@poketeam/events",
  "@poketeam/flags",
  "@poketeam/devtools",
  "@alchemy.run/cloudflare",
  "@alchemy.run/domain",
  "@alchemy.run/drizzle",
  "@alchemy.run/sql",
  "alchemy",
]);

const isDevModule = (filename: string) =>
  /\/apps\/[^/]+\/src\/dev\//u.test(filename) ||
  /\/apps\/cli\//u.test(filename) ||
  /\/packages\/devtools\//u.test(filename) ||
  isTestFile(filename);

const noBrowserGlobalsOnServer = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (!isRuntimeSource(filename) || isBrowserModule(filename)) {
      return {};
    }

    if (filename.includes("/packages/capability/src/")) {
      return {};
    }

    return {
      Identifier(node) {
        if (!BROWSER_GLOBALS.has(node.name)) {
          return;
        }

        const { parent } = node;

        if (
          parent !== undefined &&
          parent.type === "MemberExpression" &&
          parent.property === node &&
          !parent.computed
        ) {
          return;
        }

        if (
          parent !== undefined &&
          (parent.type === "Property" ||
            parent.type === "VariableDeclarator" ||
            parent.type === "TSTypeReference")
        ) {
          return;
        }

        context.report({
          data: { name: node.name },
          messageId: "browserGlobal",
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Keep browser globals inside client and feature modules only.",
    },
    messages: {
      browserGlobal:
        "Server module references browser global `{{name}}`. Workers and Node have no DOM globals. Fix: move browser code under `apps/web/src/client/` or `apps/web/src/features/`.",
    },
    type: "problem",
  },
});

const noBrowserServerImports = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (!isBrowserModule(filename) || isTestFile(filename)) {
      return {};
    }

    return {
      ImportDeclaration(node) {
        if (node.importKind === "type") {
          return;
        }

        const spec = node.source.value;

        if (
          Predicate.isString(spec) &&
          spec.startsWith("@poketeam/") &&
          !ALLOWED_BROWSER_WORKSPACE_IMPORTS.has(spec)
        ) {
          context.report({
            data: { spec },
            messageId: "serverImport",
            node: node.source,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Keep server handlers and cartridges out of browser client and feature modules.",
    },
    messages: {
      serverImport:
        "Browser module imports server package `{{spec}}`. Browser code may import only contracts, pure planner helpers, ports, browser vault adapters, RPC groups, and WebMCP. Fix: call the capability through `RpcClient` over `toRpcGroup`.",
    },
    type: "problem",
  },
});

const noFeatureTransport = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (
      !/\/apps\/[^/]+\/src\/(?:features|dev\/features)\//u.test(filename) ||
      isTestFile(filename)
    ) {
      return {};
    }

    return {
      ImportDeclaration(node) {
        const spec = node.source.value;

        if (
          Predicate.isString(spec) &&
          (spec.startsWith("effect/rpc") ||
            spec.startsWith("effect/http") ||
            spec === "@poketeam/capability/rpc-group")
        ) {
          context.report({
            data: { spec },
            messageId: "featureTransport",
            node: node.source,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Keep RPC and HTTP transport out of pure feature views; own transport in client Commands.",
    },
    messages: {
      featureTransport:
        "Feature view imports transport module `{{spec}}`. Views read the Model and emit Messages; client Commands own transport. Fix: move transport calls into `apps/web/src/client/`.",
    },
    type: "problem",
  },
});

const noCoreAdapters = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (!/\/packages\/core\/src\//u.test(filename)) {
      return {};
    }

    return {
      ImportDeclaration(node) {
        const spec = node.source.value;

        if (!Predicate.isString(spec)) {
          return;
        }

        const matched = [...FORBIDDEN_CORE_IMPORTS].find(
          (forbidden) => spec === forbidden || spec.startsWith(`${forbidden}/`)
        );

        if (matched !== undefined) {
          context.report({
            data: { spec },
            messageId: "coreAdapter",
            node: node.source,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description: "Keep provider adapters and cartridges out of core.",
    },
    messages: {
      coreAdapter:
        "Core imports adapter or cartridge `{{spec}}`. Core owns job-shaped ports; cartridges implement them and apps provide them at composition. Fix: depend on a core `Context.Service` port instead.",
    },
    type: "problem",
  },
});

const noCrossLayerImports = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (!isRuntimeSource(filename)) {
      return {};
    }

    return {
      ImportDeclaration(node) {
        const spec = node.source.value;

        if (!Predicate.isString(spec)) {
          return;
        }

        if (
          filename.includes("/packages/capability/src/") &&
          spec.startsWith("@poketeam/") &&
          !spec.startsWith("@poketeam/capability")
        ) {
          context.report({
            data: { spec },
            messageId: "capabilityDomain",
            node: node.source,
          });
        }

        if (
          filename.includes("/packages/") &&
          (spec.startsWith("@poketeam/web") || spec.startsWith("@poketeam/cli"))
        ) {
          context.report({
            data: { spec },
            messageId: "packageImportsApp",
            node: node.source,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Enforce downward layer dependency direction across apps and packages.",
    },
    messages: {
      capabilityDomain:
        "Capability layer imports domain package `{{spec}}`. `packages/capability` stays domain-free so projections stay reusable. Fix: pass contracts or capabilities as parameters.",
      packageImportsApp:
        "Library package imports app `{{spec}}`. Packages cannot depend on apps. Fix: move shared types to `@poketeam/core`.",
    },
    type: "problem",
  },
});

const noDevtoolsInProduction = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (!isRuntimeSource(filename) || isDevModule(filename)) {
      return {};
    }

    return {
      ImportDeclaration(node) {
        const spec = node.source.value;

        if (
          Predicate.isString(spec) &&
          (spec === "@poketeam/devtools" ||
            spec.startsWith("@poketeam/devtools/") ||
            spec === "@effect/ui-devtools")
        ) {
          context.report({
            data: { spec },
            messageId: "devtoolsInProd",
            node: node.source,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description: "Keep devtools packages out of production runtime modules.",
    },
    messages: {
      devtoolsInProd:
        "Production module imports devtools package `{{spec}}`. Devtools stay strictly in dev entries, CLI `--devtools`, and tests. Fix: move this wiring under `apps/web/src/dev/`.",
    },
    type: "problem",
  },
});

const noHandRolledSurface = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (
      !isRuntimeSource(filename) ||
      filename.includes("/packages/capability/src/")
    ) {
      return {};
    }

    return {
      CallExpression(node) {
        if (
          node.callee.type === "MemberExpression" &&
          node.callee.property.type === "Identifier" &&
          node.callee.property.name === "registerTool"
        ) {
          context.report({
            data: { call: "registerTool" },
            messageId: "handRolledSurface",
            node: node.callee,
          });

          return;
        }

        if (
          node.callee.type !== "MemberExpression" ||
          node.callee.object.type !== "Identifier" ||
          node.callee.property.type !== "Identifier"
        ) {
          return;
        }

        const methods = HAND_ROLLED_SURFACE_CALLS.get(node.callee.object.name);

        if (methods?.has(node.callee.property.name) === true) {
          context.report({
            data: {
              call: `${node.callee.object.name}.${node.callee.property.name}`,
            },
            messageId: "handRolledSurface",
            node: node.callee,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Keep raw RPC, HTTP API, and AI Tool construction inside packages/capability.",
    },
    messages: {
      handRolledSurface:
        "Hand-rolled surface call `{{call}}` outside `packages/capability`. One contract projects to every surface. Fix: define a contract with `defineContract`, bind it with `implement`, and project it through `@poketeam/capability`.",
    },
    type: "problem",
  },
});

export default definePlugin({
  meta: { name: "poketeam-boundaries" },
  rules: {
    "no-browser-globals-on-server": noBrowserGlobalsOnServer,
    "no-browser-server-imports": noBrowserServerImports,
    "no-core-adapters": noCoreAdapters,
    "no-cross-layer-imports": noCrossLayerImports,
    "no-devtools-in-production": noDevtoolsInProduction,
    "no-feature-transport": noFeatureTransport,
    "no-hand-rolled-surface": noHandRolledSurface,
  },
});
