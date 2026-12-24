import {
  formatHmLabel,
  getFixedTeraType,
  getGameSummary,
  getPokemonMapForGame,
  getTypeChartForGeneration,
} from "./catalog-compiler.js";
import type { GenerationTypeChart } from "./catalog-compiler.js";
import type {
  HmCoverageEntryValue,
  PokemonCardValue,
  PokemonTypeNameValue,
  TeamAnalysisValue,
  TeamMemberSpecValue,
  TypeTallyValue,
} from "./schema.js";

export interface MemberTypeProfile {
  readonly coverage: ReadonlySet<PokemonTypeNameValue>;
  readonly immunities: ReadonlySet<PokemonTypeNameValue>;
  readonly resistances: ReadonlySet<PokemonTypeNameValue>;
  readonly weaknesses: ReadonlySet<PokemonTypeNameValue>;
}

const unionSets = <A>(
  first: Iterable<A>,
  second: Iterable<A>
): ReadonlySet<A> => {
  const out = new Set<A>(first);

  for (const item of second) {
    out.add(item);
  }

  return out;
};

const differenceSet = <A>(
  source: Iterable<A>,
  excluded: ReadonlySet<A>
): ReadonlySet<A> => {
  const out = new Set<A>();

  for (const item of source) {
    if (!excluded.has(item)) {
      out.add(item);
    }
  }

  return out;
};

const collectBaseCoverage = (
  chart: GenerationTypeChart,
  types: readonly PokemonTypeNameValue[]
): Set<PokemonTypeNameValue> => {
  const coverage = new Set<PokemonTypeNameValue>();

  for (const typeName of types) {
    const relation = chart.relations.get(typeName);

    if (relation !== undefined) {
      for (const target of relation.superEffectiveAgainst) {
        coverage.add(target);
      }
    }
  }

  return coverage;
};

const combineDualType = (
  chart: GenerationTypeChart,
  firstType: PokemonTypeNameValue,
  secondType: PokemonTypeNameValue | undefined,
  baseCoverage: ReadonlySet<PokemonTypeNameValue>
): MemberTypeProfile => {
  const rel1 = chart.relations.get(firstType);

  if (rel1 === undefined) {
    return {
      coverage: baseCoverage,
      immunities: new Set(),
      resistances: new Set(),
      weaknesses: new Set(),
    };
  }

  const rel2 =
    secondType === undefined ? undefined : chart.relations.get(secondType);

  if (rel2 === undefined) {
    return {
      coverage: baseCoverage,
      immunities: new Set(rel1.immuneTo),
      resistances: new Set(rel1.resists),
      weaknesses: new Set(rel1.weakTo),
    };
  }

  const immunities = unionSets(rel1.immuneTo, rel2.immuneTo);
  const weak1 = new Set(rel1.weakTo);
  const weak2 = new Set(rel2.weakTo);
  const res1 = new Set(rel1.resists);
  const res2 = new Set(rel2.resists);

  const resistances = unionSets(
    differenceSet(rel1.resists, weak2),
    differenceSet(rel2.resists, weak1)
  );

  const combinedWeaknesses = unionSets(
    differenceSet(rel1.weakTo, res2),
    differenceSet(rel2.weakTo, res1)
  );

  return {
    coverage: baseCoverage,
    immunities,
    resistances,
    weaknesses: differenceSet(combinedWeaknesses, immunities),
  };
};

export const computeTypeProfile = (
  chart: GenerationTypeChart,
  types: readonly PokemonTypeNameValue[],
  teraType?: PokemonTypeNameValue
): MemberTypeProfile => {
  const [firstType, secondType] = types;

  if (firstType === undefined) {
    return {
      coverage: new Set(),
      immunities: new Set(),
      resistances: new Set(),
      weaknesses: new Set(),
    };
  }

  const baseCoverage = collectBaseCoverage(chart, types);

  if (teraType !== undefined) {
    const teraRelation = chart.relations.get(teraType);

    if (teraRelation !== undefined) {
      for (const target of teraRelation.superEffectiveAgainst) {
        baseCoverage.add(target);
      }

      return {
        coverage: baseCoverage,
        immunities: new Set(teraRelation.immuneTo),
        resistances: new Set(teraRelation.resists),
        weaknesses: new Set(teraRelation.weakTo),
      };
    }
  }

  return combineDualType(chart, firstType, secondType, baseCoverage);
};

interface ResolvedMember {
  readonly card: PokemonCardValue;
  readonly profile: MemberTypeProfile;
}

const buildTally = (
  typeName: PokemonTypeNameValue,
  resolved: readonly ResolvedMember[]
): TypeTallyValue => {
  const weakSlugs: string[] = [];
  const resistSlugs: string[] = [];
  const immuneSlugs: string[] = [];
  const coverageSlugs: string[] = [];

  for (const item of resolved) {
    if (item.profile.weaknesses.has(typeName)) {
      weakSlugs.push(item.card.slug);
    } else if (item.profile.immunities.has(typeName)) {
      immuneSlugs.push(item.card.slug);
    } else if (item.profile.resistances.has(typeName)) {
      resistSlugs.push(item.card.slug);
    }

    if (item.profile.coverage.has(typeName)) {
      coverageSlugs.push(item.card.slug);
    }
  }

  const defenseNet = resistSlugs.length + immuneSlugs.length - weakSlugs.length;

  return {
    coverageSlugs,
    defenseNet,
    defenseWarning: defenseNet < 0,
    immuneSlugs,
    offenseWarning: defenseNet + coverageSlugs.length < 0,
    resistSlugs,
    type: typeName,
    weakSlugs,
  };
};

export const analyzeTeamForGame = (
  gameSlug: string,
  members: readonly TeamMemberSpecValue[]
): TeamAnalysisValue | undefined => {
  const game = getGameSummary(gameSlug);
  const dexMap = getPokemonMapForGame(gameSlug);

  if (game === undefined || dexMap === undefined) {
    return undefined;
  }

  const chart = getTypeChartForGeneration(game.gen);
  const resolved: ResolvedMember[] = [];

  for (const member of members) {
    const card = dexMap.get(member.slug);

    if (card === undefined) {
      continue;
    }

    const effectiveTera =
      game.tera && card.teraAllowed
        ? (member.teraType ?? getFixedTeraType(card.slug))
        : undefined;

    resolved.push({
      card,
      profile: computeTypeProfile(chart, card.types, effectiveTera),
    });
  }

  const tallies = chart.orderedTypes.map((typeName) =>
    buildTally(typeName, resolved)
  );

  const defensiveWarnings: PokemonTypeNameValue[] = [];
  const offensiveWarnings: PokemonTypeNameValue[] = [];
  let coveredTypeCount = 0;

  for (const tally of tallies) {
    if (tally.defenseWarning) {
      defensiveWarnings.push(tally.type);
    }

    if (tally.offenseWarning) {
      offensiveWarnings.push(tally.type);
    }

    if (tally.coverageSlugs.length > 0) {
      coveredTypeCount += 1;
    }
  }

  const hmCoverage: HmCoverageEntryValue[] = [];
  const uncoveredHms: string[] = [];

  for (const hm of game.hms) {
    const coveredBy: string[] = [];

    for (const item of resolved) {
      if (item.card.hiddenMovesInGen.includes(hm)) {
        coveredBy.push(item.card.slug);
      }
    }

    if (coveredBy.length === 0) {
      uncoveredHms.push(hm);
    }

    hmCoverage.push({
      coveredBy,
      label: formatHmLabel(hm),
      move: hm,
    });
  }

  const totalTypes = chart.orderedTypes.length;

  const coverageScore =
    totalTypes === 0 ? 0 : Math.round((coveredTypeCount / totalTypes) * 100);

  return {
    coverageScore,
    defensiveWarnings,
    game: gameSlug,
    hmCoverage,
    memberCount: resolved.length,
    offensiveWarnings,
    tallies,
    uncoveredHms,
  };
};
