import { describe, expect, it } from "@effect/vitest";
import { Layer } from "effect";

import {
  capabilities,
  codeMode,
  devtoolsRoutes,
  http,
  rpc,
  tools,
} from "../src/surfaces.js";

describe("One contract, every surface projections", () => {
  it("projects all core capabilities consistently across HTTP/OpenAPI, RPC, MCP Toolkit, and Code Mode", () => {
    const names = capabilities.map((cap) => cap.contract.name);
    const openApiDoc = http.openApi();
    const openApiPaths = Object.keys(openApiDoc.paths ?? {});

    expect(names.length).toBeGreaterThanOrEqual(13);
    expect(openApiPaths).toContain("/listGames");
    expect(openApiPaths).toContain("/analyzeTeam");
    expect(openApiPaths).toContain("/saveTeam");
    expect(openApiPaths).toContain("/deleteSavedTeam");
    expect(codeMode.declarations).toContain("analyzeTeam");
    expect(codeMode.declarations).toContain("saveTeam");
    expect(Object.keys(tools.toolkit.tools).length).toBe(names.length);
    expect(rpc.group.requests.size).toBe(names.length);
    expect(Layer.isLayer(devtoolsRoutes)).toBe(true);
  });
});
