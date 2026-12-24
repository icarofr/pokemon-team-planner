import { Option, Schema } from "effect";

import {
  getGameSummary,
  getPokemonForGame,
  resolveNumericOrSlug,
} from "./catalog-compiler.js";
import { PokemonTypeName } from "./schema.js";
import type {
  PokemonCardValue,
  PokemonTypeNameValue,
  TeamMemberSpecValue,
} from "./schema.js";
import { MAX_TEAM_SIZE } from "./text.js";

export interface DecodedTeamHash {
  readonly game: string;
  readonly members: readonly TeamMemberSpecValue[];
}

const isPokemonType = Schema.is(PokemonTypeName);

const parseMemberModifiers = (
  card: PokemonCardValue,
  slug: string,
  rawModifierString: string | undefined
): TeamMemberSpecValue => {
  if (rawModifierString === undefined || rawModifierString.length === 0) {
    return { slug };
  }

  let female = false;
  let shiny = false;
  let teraType: PokemonTypeNameValue | undefined;

  for (const flag of rawModifierString.split(",")) {
    if (flag === "f" && card.hasGenderDiff) {
      female = true;
    } else if (flag === "s" && card.shinyAllowed) {
      shiny = true;
    } else if (flag.startsWith("t:") && card.teraAllowed) {
      const candidate = flag.slice(2);

      if (isPokemonType(candidate)) {
        teraType = candidate;
      }
    }
  }

  let member: TeamMemberSpecValue = { slug };

  if (female) {
    member = { ...member, female: true };
  }

  if (shiny) {
    member = { ...member, shiny: true };
  }

  if (teraType !== undefined) {
    member = { ...member, teraType };
  }

  return member;
};

export const encodeTeamHash = (
  gameSlug: string,
  members: readonly TeamMemberSpecValue[]
): string => {
  const parts: string[] = [gameSlug];

  for (const member of members.slice(0, MAX_TEAM_SIZE)) {
    const modifiers: string[] = [];

    if (member.female === true) {
      modifiers.push("f");
    }

    if (member.shiny === true) {
      modifiers.push("s");
    }

    if (member.teraType !== undefined) {
      modifiers.push(`t:${member.teraType}`);
    }

    parts.push(
      modifiers.length === 0
        ? member.slug
        : `${member.slug}~${modifiers.join(",")}`
    );
  }

  return `#${parts.join("+")}`;
};

export const decodeTeamHash = (
  rawHash: string
): Option.Option<DecodedTeamHash> => {
  const trimmed = rawHash.trim().replace(/^#/u, "");

  if (trimmed.length === 0) {
    return Option.none();
  }

  const [gameSlug, ...memberTokens] = trimmed.split("+");

  if (gameSlug === undefined || getGameSummary(gameSlug) === undefined) {
    return Option.none();
  }

  const seen = new Set<string>();
  const members: TeamMemberSpecValue[] = [];

  for (const token of memberTokens) {
    if (members.length >= MAX_TEAM_SIZE || token.length === 0) {
      break;
    }

    const [rawIdentifier, rawModifierString] = token.split("~");

    if (rawIdentifier === undefined || rawIdentifier.length === 0) {
      continue;
    }

    const resolvedSlug = resolveNumericOrSlug(rawIdentifier, gameSlug);

    if (resolvedSlug === undefined || seen.has(resolvedSlug)) {
      continue;
    }

    const card = getPokemonForGame(gameSlug, resolvedSlug);

    if (card === undefined) {
      continue;
    }

    seen.add(resolvedSlug);
    members.push(parseMemberModifiers(card, resolvedSlug, rawModifierString));
  }

  return Option.some({ game: gameSlug, members });
};
