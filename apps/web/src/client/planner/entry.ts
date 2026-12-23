import { Effect } from "effect";

import "../../styles/tokens.css";
import "../../styles/tailwind.css";
import { hydratePlanner } from "./hydration.js";

Effect.runFork(hydratePlanner(document));
