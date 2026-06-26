import { XMLParser, XMLBuilder } from "fast-xml-parser";
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");

const ALWAYS_ARRAY = new Set(["room_type", "room", "season", "price", "guest", "reservation"]);

const parser = new XMLParser({
  parseTagValue: true,
  isArray: (name) => ALWAYS_ARRAY.has(name),
});

// eslint-disable-next-line @typescript-eslint/no-deprecated
const builder = new XMLBuilder({
  format: true,
  indentBy: "  ",
  suppressEmptyNode: false,
});

export async function readCollection(
  file: string,
  rootTag: string,
  itemTag: string,
): Promise<Record<string, unknown>[]> {
  const fp = path.join(DATA_DIR, file);
  if (!existsSync(fp)) return [];

  const raw = await readFile(fp, "utf-8");
  if (!raw.includes(`<${itemTag}>`)) return [];

  const parsed = parser.parse(raw) as Record<string, Record<string, unknown> | undefined>;
  const root = parsed[rootTag];
  if (root?.[itemTag] == null) return [];

  const items = root[itemTag];
  return Array.isArray(items) ? (items as Record<string, unknown>[]) : [items as Record<string, unknown>];
}

export async function writeCollection(
  file: string,
  rootTag: string,
  itemTag: string,
  items: Record<string, unknown>[],
): Promise<void> {
  const fp = path.join(DATA_DIR, file);

  let xml: string;
  if (items.length === 0) {
    xml = `<?xml version="1.0" encoding="UTF-8"?>\n<${rootTag}></${rootTag}>\n`;
  } else {
    const obj = { [rootTag]: { [itemTag]: items } };
    xml = `<?xml version="1.0" encoding="UTF-8"?>\n` + builder.build(obj);
  }

  await writeFile(fp, xml, "utf-8");
}
