import { Effect } from "effect";

import "../../styles/tokens.css";
import "../../styles/tailwind.css";
import { hydrateApp } from "./hydration.js";

Effect.runFork(hydrateApp(document));
