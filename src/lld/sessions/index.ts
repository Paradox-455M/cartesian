import type { Algorithm } from "../../engine/types";
import { adapter, decorator } from "./structural";
import { builder, factory } from "./creational";
import { checkoutAfter, checkoutBefore } from "./checkout";
import { command, stateMachine } from "./states";
import { library, parking } from "./objects";
import { lock, race } from "./concurrency";
import { observer, strategy } from "./behaviour";
import { refundsAfter, refundsBefore } from "./refunds";
import { reportAfter, reportBefore } from "./composition";
import { signupAfter, signupBefore } from "./testing";

export const sessions: Algorithm[] = [
  parking,
  library,
  checkoutBefore,
  checkoutAfter,
  refundsBefore,
  refundsAfter,
  reportBefore,
  reportAfter,
  factory,
  builder,
  decorator,
  adapter,
  strategy,
  observer,
  stateMachine,
  command,
  race,
  lock,
  signupBefore,
  signupAfter,
];

export const sessionById = (id: string) => sessions.find((s) => s.id === id);
