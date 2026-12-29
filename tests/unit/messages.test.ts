import { expect, it } from "vitest";
import en from "../../messages/en.json";
import pt from "../../messages/pt.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );
}

const variables = (text: string) => [...text.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]).sort();

const ptEntries = new Map(flatten(pt));
const enEntries = new Map(flatten(en));

it("PT e EN têm as mesmas chaves", () => {
  expect([...enEntries.keys()].sort()).toEqual([...ptEntries.keys()].sort());
});

it("nenhum texto está vazio e as variáveis coincidem", () => {
  for (const [key, value] of ptEntries) {
    expect(value.trim(), key).not.toBe("");
    expect(enEntries.get(key)?.trim(), key).not.toBe("");
    expect(variables(enEntries.get(key) ?? ""), key).toEqual(variables(value));
  }
});
