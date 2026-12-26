import type { Algorithm } from "../../engine/types";
import { library, parking } from "./objects";
import { checkoutAfter, checkoutBefore } from "./checkout";
import { refundsAfter, refundsBefore } from "./refunds";

export const sessions: Algorithm[] = [
  parking,
  library,
  checkoutBefore,
  checkoutAfter,
  refundsBefore,
  refundsAfter,
];

export const sessionById = (id: string) => sessions.find((s) => s.id === id);
