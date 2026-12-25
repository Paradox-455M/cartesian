import {
  defineAlgorithm,
  type ArchInput,
  type ArchState,
  type NodeStatus,
} from "../../engine/types";
import { recorder } from "./recorder";

const uploadArch: ArchInput = {
  nodes: [
    { id: "client", label: "Client", x: 20, y: 22, kind: "client" },
    { id: "store", label: "Object store", x: 78, y: 22, kind: "store" },
  ],
  links: [["client", "store"]],
};

const uploadSource = `def upload_single(file):
    while not put(file):
        pass  # start again from zero

def upload_parts(file):
    for part in split(file, PART_SIZE):
        while not put(part):
            pass  # resend this part only
    complete(upload_id)`;

export const multipart = defineAlgorithm<{
  mode: string;
  size: number;
  part: number;
  failAt: number;
}>({
  id: "hld-multipart",
  title: "Uploading a large file",
  blurb: "The connection drops once. Compare how much has to be sent again.",
  source: uploadSource,
  fields: [
    {
      key: "mode",
      label: "Upload",
      kind: "choice",
      options: [
        { value: "parts", label: "In parts" },
        { value: "single", label: "One request" },
      ],
    },
    { key: "size", label: "File (MB)", kind: "number", min: 10, max: 100 },
    { key: "part", label: "Part size (MB)", kind: "number", min: 10, max: 50 },
    { key: "failAt", label: "Drops at MB (0 = never)", kind: "number", min: 0, max: 100 },
  ],
  defaultInput: { mode: "parts", size: 100, part: 20, failAt: 90 },
  arch: () => uploadArch,
  trace({ mode, size, part, failAt }) {
    const { frames, snap } = recorder(uploadSource);
    const vars = { sent_mb: 0, stored_mb: 0, wasted_mb: 0 };
    let failed = false;
    const step = (snippet: string, note: string, arch: ArchState = {}) =>
      snap(snippet, vars, note, {
        arch: { ...arch, notes: { store: `${vars.stored_mb} of ${size} MB` } },
      });
    const single = mode === "single";
    const chunk = single ? size : part;

    step(single ? "def upload_single" : "def upload_parts", `A ${size} MB file.`);
    for (let offset = 0; offset < size; offset += chunk) {
      const length = Math.min(chunk, size - offset);
      if (!single)
        step("for part in split", `Next part: ${length} MB from offset ${offset}.`, {
          status: { client: "active" },
        });
      if (!failed && failAt > offset && failAt <= offset + length) {
        failed = true;
        const partial = failAt - offset;
        vars.sent_mb += partial;
        vars.wasted_mb = partial;
        step(
          single ? "while not put(file)" : "while not put(part)",
          `The connection drops after ${partial} MB of this request.`,
          { status: { store: "miss" }, hop: ["client", "store"] },
        );
        step(
          single ? "# start again" : "# resend",
          single
            ? "Everything sent so far is thrown away."
            : "Parts already stored are safe; only this one is resent.",
          { status: { client: "miss" } },
        );
      }
      vars.sent_mb += length;
      vars.stored_mb += length;
      step(single ? "while not put(file)" : "while not put(part)", `${length} MB stored.`, {
        status: { store: "hit" },
        hop: ["client", "store"],
      });
    }
    if (!single)
      step("complete(upload_id)", "Ask the store to join the parts into one object.", {
        status: { store: "active" },
        hop: ["client", "store"],
      });
    step(
      single ? "while not put(file)" : "complete(upload_id)",
      `Sent ${vars.sent_mb} MB to store ${size} MB.`,
    );
    return frames;
  },
});

function diskArch(count: number): ArchInput {
  const disks = Array.from({ length: count }, (_, i) => ({
    id: `d${i}`,
    label: `Disk ${i + 1}`,
    x: 58 + (i % 2) * 28,
    y: 8 + Math.floor(i / 2) * 17,
    kind: "store" as const,
  }));
  return {
    nodes: [
      { id: "svc", label: "Storage service", x: 16, y: 8 + ((Math.ceil(count / 2) - 1) * 17) / 2 },
      ...disks,
    ],
    links: disks.map((d): [string, string] => ["svc", d.id]),
  };
}

const durabilitySource = `def store(obj):
    if SCHEME == "copies":
        pieces = [obj, obj, obj]
    else:
        pieces = split(obj, 4) + parity(obj, 2)
    place_on_different_disks(pieces)

def read():
    alive = [p for p in pieces if p.disk.ok]
    if len(alive) < NEEDED:
        raise DataLost
    return rebuild(alive)`;

export const durability = defineAlgorithm<{ scheme: string; failed: number }>({
  id: "hld-durability",
  title: "Copies vs erasure coding",
  blurb:
    "Fail some disks and see whether the object survives, and what each scheme costs in space.",
  source: durabilitySource,
  fields: [
    {
      key: "scheme",
      label: "Scheme",
      kind: "choice",
      options: [
        { value: "ec", label: "4 data + 2 parity" },
        { value: "copies", label: "3 copies" },
      ],
    },
    { key: "failed", label: "Disks that fail", kind: "number", min: 0, max: 4 },
  ],
  defaultInput: { scheme: "ec", failed: 2 },
  arch: ({ scheme }) => diskArch(scheme === "copies" ? 3 : 6),
  trace({ scheme, failed }) {
    const { frames, snap } = recorder(durabilitySource);
    const copies = scheme === "copies";
    const total = copies ? 3 : 6;
    const needed = copies ? 1 : 4;
    const down = Math.min(failed, total);
    const pieces = Array.from({ length: total }, (_, i) =>
      copies ? "copy" : i < 4 ? `data ${i + 1}` : `parity ${i - 3}`,
    );
    const vars: Record<string, number | string> = {
      space_used: copies ? "3.0x" : "1.5x",
      needed,
      alive: 0,
    };
    const step = (
      snippet: string,
      note: string,
      status: Record<string, NodeStatus> = {},
      placed = true,
    ) =>
      snap(snippet, vars, note, {
        arch: {
          status,
          notes: Object.fromEntries(pieces.map((p, i) => [`d${i}`, placed ? p : "empty"])),
        },
      });

    step("def store", "One object to keep safe.", { svc: "active" }, false);
    step(
      copies ? "[obj, obj, obj]" : "parity(obj, 2)",
      copies
        ? "Three identical copies."
        : "Four quarters of the data, plus two parity pieces computed from them.",
      { svc: "active" },
      false,
    );
    step("place_on_different_disks", "Each piece goes to a different disk.");
    const off = Object.fromEntries(
      Array.from({ length: down }, (_, i): [string, NodeStatus] => [`d${i}`, "down"]),
    );
    vars.alive = total - down;
    step("alive = [p for p", `${down} disk(s) fail; ${total - down} piece(s) remain.`, off);
    if (total - down < needed) {
      step("raise DataLost", `Fewer than ${needed} piece(s): the object is lost.`, {
        ...off,
        svc: "miss",
      });
    } else {
      step(
        "return rebuild",
        copies
          ? "Any one copy is enough."
          : "Any four of the six pieces rebuild the object, at the cost of some computation.",
        { ...off, svc: "hit" },
      );
    }
    return frames;
  },
});
