import { Effect } from "effect";

import "../../styles/tokens.css";
import "../../styles/tailwind.css";
import { hydrateGamePicker } from "./hydration.js";

Effect.runFork(hydrateGamePicker(document));
