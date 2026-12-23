import { definePlugin, defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";
import { Predicate } from "effect";

const normalize = (filename: string) => filename.replaceAll("\\", "/");

const isTestFile = (filename: string) =>
  /\.(?:test|spec)\.[cm]?[jt]sx?$/u.test(filename) ||
  filename.includes("/test/");

const isRuntimeSource = (filename: string) =>
  /\/(?:apps|packages)\/[^/]+\/src\//u.test(filename) && !isTestFile(filename);

const snakeToCamel = (name: string): string =>
  name.replaceAll(/_(?<letter>[a-z])/gu, (_match, letter: string) =>
    letter.toUpperCase()
  );

const matchesContractBinding = (
  binding: string,
  contractName: string
): boolean => {
  const camel = snakeToCamel(contractName);

  return binding === `${camel}Contract` || binding === camel;
};

const contractBindingMatchesName = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (
      !isRuntimeSource(filename) ||
      filename.includes("/packages/capability/src/")
    ) {
      return {};
    }

    return {
      VariableDeclarator(node) {
        if (
          node.id.type !== "Identifier" ||
          node.init === null ||
          node.init.type !== "CallExpression"
        ) {
          return;
        }

        const { callee } = node.init;

        if (callee.type !== "Identifier" || callee.name !== "defineContract") {
          return;
        }

        const [firstArg] = node.init.arguments;

        if (
          firstArg === undefined ||
          firstArg.type !== "Literal" ||
          !Predicate.isString(firstArg.value)
        ) {
          return;
        }

        if (!matchesContractBinding(node.id.name, firstArg.value)) {
          context.report({
            data: {
              binding: node.id.name,
              expected: `${snakeToCamel(firstArg.value)}Contract`,
              name: firstArg.value,
            },
            messageId: "mismatch",
            node: node.id,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require defineContract bindings to match `<contractName>Contract`.",
    },
    messages: {
      mismatch:
        "Contract binding `{{binding}}` does not match contract name `{{name}}`. Fix: rename the binding to `{{expected}}`.",
    },
    type: "problem",
  },
});

const effectTryNeedsCatch = defineRule({
  create(context) {
    return {
      CallExpression(node) {
        if (
          node.callee.type !== "MemberExpression" ||
          node.callee.object.type !== "Identifier" ||
          node.callee.object.name !== "Effect" ||
          node.callee.property.type !== "Identifier" ||
          (node.callee.property.name !== "try" &&
            node.callee.property.name !== "tryPromise")
        ) {
          return;
        }

        const [firstArg] = node.arguments;

        if (firstArg === undefined || firstArg.type !== "ObjectExpression") {
          context.report({
            data: { method: node.callee.property.name },
            messageId: "needsCatch",
            node,
          });

          return;
        }

        const hasCatch = firstArg.properties.some(
          (prop) =>
            prop.type === "Property" &&
            prop.key.type === "Identifier" &&
            prop.key.name === "catch"
        );

        if (!hasCatch) {
          context.report({
            data: { method: node.callee.property.name },
            messageId: "needsCatch",
            node,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require Effect.try and Effect.tryPromise to pass `{ try, catch }` with a typed failure.",
    },
    messages: {
      needsCatch:
        "`Effect.{{method}}` without a `catch` handler produces `UnknownException`. Fix: pass `{ try: ..., catch: (cause) => new TaggedError({ cause }) }`.",
    },
    type: "problem",
  },
});

const noModuleLevelMutableState = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (!isRuntimeSource(filename)) {
      return {};
    }

    return {
      Program(program) {
        for (const stmt of program.body) {
          if (
            stmt.type === "VariableDeclaration" &&
            (stmt.kind === "let" || stmt.kind === "var")
          ) {
            context.report({ messageId: "mutableModule", node: stmt });
          }
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow module-level let/var declarations in runtime sources.",
    },
    messages: {
      mutableModule:
        "Module-level mutable binding leaks state across requests and Worker isolates. Fix: hold state in an Effect `Ref`, a `Context.Service` layer, or an Effect UI `Model`.",
    },
    type: "problem",
  },
});

const watchEffectActors = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (!isRuntimeSource(filename)) {
      return {};
    }

    let createsActor = false;
    let callsWatch = false;
    let firstCreateNode: ESTree.Node | undefined;

    return {
      CallExpression(node) {
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "createEffectActor"
        ) {
          createsActor = true;
          firstCreateNode ??= node;
        }

        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "watchActor"
        ) {
          callsWatch = true;
        }
      },
      "Program:exit"() {
        if (createsActor && !callsWatch && firstCreateNode !== undefined) {
          context.report({
            messageId: "missingWatch",
            node: firstCreateNode,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require every runtime module that creates an Effect actor to wire `watchActor`.",
    },
    messages: {
      missingWatch:
        "`createEffectActor` is called without `watchActor`. Devtools rely on `ActorWatch` to observe lifecycle transitions. Fix: call `yield* watchActor(name, actor)` right after creating the actor.",
    },
    type: "problem",
  },
});

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;

const flagRemovalDate = defineRule({
  create(context) {
    const filename = normalize(context.filename);

    if (!filename.includes("flag") || isTestFile(filename)) {
      return {};
    }

    return {
      Property(node) {
        if (node.key.type !== "Identifier" || node.key.name !== "removeAfter") {
          return;
        }

        if (node.value.type !== "Literal") {
          return;
        }

        if (
          !Predicate.isString(node.value.value) ||
          !ISO_DATE_PATTERN.test(node.value.value)
        ) {
          context.report({ messageId: "invalidDate", node: node.value });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require declared feature flags to use an ISO YYYY-MM-DD removeAfter date.",
    },
    messages: {
      invalidDate:
        'Feature flag `removeAfter` must be a literal `YYYY-MM-DD` date string. Fix: set an explicit expiry date such as `"2027-06-01"`.',
    },
    type: "problem",
  },
});

export default definePlugin({
  meta: { name: "poketeam-patterns" },
  rules: {
    "contract-binding-matches-name": contractBindingMatchesName,
    "effect-try-needs-catch": effectTryNeedsCatch,
    "flag-removal-date": flagRemovalDate,
    "no-module-level-mutable-state": noModuleLevelMutableState,
    "watch-effect-actors": watchEffectActors,
  },
});
