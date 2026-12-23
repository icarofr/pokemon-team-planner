import { twMerge } from "tailwind-merge";

export const cn = (
  ...inputs: readonly (string | false | null | undefined)[]
): string => twMerge(inputs.filter((item): item is string => Boolean(item)));
