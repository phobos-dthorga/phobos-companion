import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Every kept answer's layout number is held to the types the window reads it by (0.213.0; the owner's card sp-kept-old-kit, "Show
 * it, unless that answer's layout changed"). The shape is every type the answer is made of, followed through its imports, without its
 * comments. When one changes, a page may no longer be able to draw what an older version kept: raise the layout, and write the new
 * shape beside it in config/kept-answers.json. Raising it costs one slower opening; not raising it can break a page.
 */
const LIB = "src/lib";
type Reading = { layout: number; types: string[]; shape: string };
const readings = (
  JSON.parse(readFileSync("config/kept-answers.json", "utf8")) as {
    readings: Record<string, Reading>;
  }
).readings;

const sources = new Map<string, ts.SourceFile>();
function source(file: string): ts.SourceFile {
  const read =
    sources.get(file) ??
    ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
  sources.set(file, read);
  return read;
}

const printer = ts.createPrinter({ removeComments: true });

/** Adds a named type, and every type it is made of, to what was found. */
function gather(file: string, name: string, found: Map<string, string>) {
  const key = `${file}#${name}`;
  if (found.has(key)) return;
  const read = source(file);
  for (const statement of read.statements) {
    if (
      (ts.isTypeAliasDeclaration(statement) ||
        ts.isInterfaceDeclaration(statement)) &&
      statement.name.text === name
    ) {
      found.set(
        key,
        printer
          .printNode(ts.EmitHint.Unspecified, statement, read)
          .replace(/\s+/g, " "),
      );
      const visit = (node: ts.Node) => {
        if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName))
          gather(file, node.typeName.text, found);
        ts.forEachChild(node, visit);
      };
      ts.forEachChild(statement, visit);
      return;
    }
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text.startsWith(".")
    ) {
      const named = statement.importClause?.namedBindings;
      if (!named || !ts.isNamedImports(named)) continue;
      const one = named.elements.find((each) => each.name.text === name);
      const from = normalize(
        join(dirname(file), `${statement.moduleSpecifier.text}.ts`),
      ).replaceAll("\\", "/");
      if (one && existsSync(from))
        return gather(from, (one.propertyName ?? one.name).text, found);
    }
  }
}

function shapeOf(types: string[]): string {
  const found = new Map<string, string>();
  for (const type of types) {
    const [file, name] = type.split("#");
    gather(`${LIB}/${file}`, name, found);
    expect(
      [...found.keys()].some((key) => key.endsWith(`#${name}`)),
      `${type} is a type of the window's`,
    ).toBe(true);
  }
  const told = [...found].sort(([a], [b]) => (a < b ? -1 : 1));
  return createHash("sha256")
    .update(JSON.stringify(told))
    .digest("hex")
    .slice(0, 16);
}

describe("each kept answer's layout", () => {
  it.each(Object.entries(readings))(
    "%s is as its number says",
    (command, one) => {
      const shape = shapeOf(one.types);
      expect(
        one.shape,
        `What the window takes ${command} to be has changed. In config/kept-answers.json raise its layout from ${one.layout} to ${one.layout + 1} and write "shape": "${shape}".`,
      ).toBe(shape);
    },
  );

  it("follows the types a type is made of", () => {
    const found = new Map<string, string>();
    gather(`${LIB}/plans/types.ts`, "PlansData", found);
    expect([...found.keys()]).toContain(`${LIB}/plans/types.ts#PlansCounts`);
  });
});
