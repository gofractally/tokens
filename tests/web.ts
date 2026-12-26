import { run } from "./spec";
import "./approve/ask.test";
import "./approve/main.test";
import "./components/balance-groups.test";
import "./components/info.test";
import "./components/token-name-field.test";
import "./hooks/use-history.test";
import "./lib/accept-all.test";
import "./lib/addresses.test";
import "./lib/commands.test";
import "./lib/host.test";
import "./lib/lib.test";
import "./lib/live.test";
import "./lib/pictures.test";
import "./lib/quiet.test";
import "./lib/terms-page.test";
import "./lib/token-list.test";

await run();
