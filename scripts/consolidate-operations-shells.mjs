// One-time, AST-guarded presentation migration. Run without --write to inspect.
import fs from "node:fs";
import ts from "typescript";

const tag = (node) =>
  ts.isJsxElement(node) ? node.openingElement.tagName.getText() : "";
const elements = (node) => node.children?.filter(ts.isJsxElement) ?? [];
const find = (node, predicate) => {
  if (predicate(node)) return node;
  return ts.forEachChild(node, (child) => find(child, predicate));
};
const files = ["admin", "partner"].flatMap((role) =>
  fs
    .readdirSync(`app/${role}`, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `app/${role}/${entry.name}/page.tsx`)
    .filter(fs.existsSync),
);

const plans = [];
const scalar = (node) => {
  if (!node) return undefined;
  const children = node.children.filter(
    (child) => !ts.isJsxText(child) || child.text.trim(),
  );
  if (children.length !== 1) {
    if (
      children.every(
        (child) =>
          ts.isJsxText(child) ||
          (ts.isJsxExpression(child) && child.expression),
      )
    ) {
      return `{[${children.map((child) => (ts.isJsxText(child) ? JSON.stringify(child.text.replace(/\s+/g, " ")) : `(${child.expression.getText()})`)).join(", ")}].join("")}`;
    }
    throw Error(`Mixed text: ${node.getText().slice(0, 100)}`);
  }
  const child = children[0];
  if (ts.isJsxExpression(child) && child.expression)
    return `{${child.expression.getText()}}`;
  if (ts.isJsxText(child) && !/&\w+;/.test(child.text))
    return JSON.stringify(child.text.trim());
  throw Error(`Unsupported text: ${node.getText().slice(0, 100)}`);
};
const collect = (node, predicate) => {
  const results = [];
  const visit = (child) => {
    if (predicate(child)) results.push(child);
    ts.forEachChild(child, visit);
  };
  visit(node);
  return results;
};

for (const file of files) {
  const source = fs.readFileSync(file, "utf8");
  if (source.includes("Workspace")) continue;
  const tree = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const main = find(tree, (node) => tag(node) === "main");
  if (!main) continue;
  const children = elements(main);
  let header = children.find((node) => tag(node) === "header");
  let hero = children.find((node) =>
    /className=\{styles\.hero\}/.test(node.openingElement.getText()),
  );
  const nested = !hero || !header;
  const title = find(hero ?? main, (node) => tag(node) === "h1");
  if (!title || (nested && !process.argv.includes("--nested"))) continue;
  const wrappers = [];
  if (nested) {
    for (
      let parent = title.parent;
      parent && parent !== main;
      parent = parent.parent
    ) {
      if (!ts.isJsxElement(parent))
        throw Error(`${file}: conditional shell needs manual review`);
      const attrs = parent.openingElement.attributes.getText();
      if (
        !hero &&
        (tag(parent) === "header" ||
          /(?:hero|heading|Head|head)["}]/.test(attrs))
      )
        hero = parent;
      wrappers.push(parent);
    }
    header = wrappers
      .flatMap(elements)
      .find(
        (node) =>
          tag(node) === "header" && !find(node, (child) => tag(child) === "h1"),
      );
  }
  const description = elements(title.parent).find(
    (node) =>
      tag(node) === "p" &&
      node.pos >= title.end &&
      !/error|notice|alert/.test(node.openingElement.getText()),
  );
  const eyebrow = elements(title.parent).find(
    (node) =>
      ["span", "small", "p"].includes(tag(node)) && node.end <= title.pos,
  );
  const excluded = [
    title,
    description,
    eyebrow,
    ...(hero
      ? collect(
          hero,
          (node) =>
            tag(node) === "button" && /\bsetLang\b/.test(node.getText()),
        )
      : []),
  ].filter(Boolean);
  // Keep all non-heading hero content, including API-backed totals and actions.
  const remainder = (node) => {
    if (excluded.includes(node)) return "";
    if (ts.isJsxText(node)) return node.text;
    if (
      !excluded.some((child) => child.pos >= node.pos && child.end <= node.end)
    )
      return node.getText();
    return (node.children ?? []).map(remainder).join("");
  };
  const summary = [
    hero ? hero.children.map(remainder).join("").trim() : "",
    ...children
      .filter((node) => tag(node) === "aside")
      .flatMap((node) => collect(node, (child) => tag(child) === "p"))
      .map((node) => node.getText()),
  ].join("");
  const role = file.split("/")[1];
  const links = (header ? collect(header, (node) => tag(node) === "a") : [])
    .filter(
      (node) =>
        !find(
          node,
          (child) =>
            ts.isJsxSelfClosingElement(child) &&
            child.tagName.getText() === "img",
        ),
    )
    .filter(
      (node) =>
        !node.openingElement.attributes.properties.some(
          (attr) =>
            ts.isJsxAttribute(attr) &&
            attr.name.getText() === "href" &&
            attr.initializer?.getText() === `"/${role}"`,
        ),
    );
  const headerControls = header
    ? collect(
        header,
        (node) => tag(node) === "button" && !/\bsetLang\b/.test(node.getText()),
      )
        .map((node) => node.getText())
        .join("")
    : "";
  const actions =
    links
      .map((node) => {
        const href = node.openingElement.attributes.properties.find(
          (attr) => ts.isJsxAttribute(attr) && attr.name.getText() === "href",
        );
        if (!href) throw Error(`${file}: link missing href`);
        return `<ActionLink ${href.getText()} variant="quiet">${node.children.map((child) => child.getText()).join("")}</ActionLink>`;
      })
      .join("") + headerControls;
  const name =
    role === "admin" ? "AdminOperationsWorkspace" : "OperationsWorkspace";
  const content = nested
    ? wrappers.find(
        (node) =>
          node !== hero &&
          !hero?.getText().includes(node.getText()) &&
          node.openingElement.attributes.properties.some(
            (attr) =>
              ts.isJsxAttribute(attr) && attr.name.getText() === "className",
          ),
      )
    : undefined;
  const contentClass = content?.openingElement.attributes.properties.find(
    (attr) => ts.isJsxAttribute(attr) && attr.name.getText() === "className",
  );
  const hasArabic = /\bar\s*=/.test(source);
  const opening = `<${name}${role === "partner" ? ' role="partner"' : ""}${hasArabic ? " arabic={ar}" : ""} title=${scalar(title)}${description ? ` description=${scalar(description)}` : ""}${eyebrow ? ` eyebrow=${scalar(eyebrow)}` : ""}${summary ? ` summary={<>${summary}</>}` : ""}${actions ? ` actions={<>${actions}</>}` : ""}${contentClass ? ` bodyClassName=${contentClass.initializer.getText()}` : ""}>`;
  const edits = [
    [main.openingElement.getStart(tree), main.openingElement.end, opening],
    [main.closingElement.getStart(tree), main.closingElement.end, `</${name}>`],
  ];
  if (header) edits.push([header.getStart(tree), header.end, ""]);
  if (hero) edits.push([hero.getStart(tree), hero.end, ""]);
  else
    for (const node of excluded)
      edits.push([node.getStart(tree), node.end, ""]);
  if (nested) {
    for (const node of children.filter((child) => tag(child) === "aside"))
      edits.push([node.getStart(tree), node.end, ""]);
    for (const node of wrappers) {
      if (hero && node.pos >= hero.pos && node.end <= hero.end) continue;
      edits.push(
        [node.openingElement.getStart(tree), node.openingElement.end, ""],
        [node.closingElement.getStart(tree), node.closingElement.end, ""],
      );
    }
  }
  let output = source;
  for (const [start, end, replacement] of edits.sort((a, b) => b[0] - a[0]))
    output = output.slice(0, start) + replacement + output.slice(end);
  output = output
    .replace(/(\[\s*lang),\s*setLang(\s*\]\s*=\s*useReyatiLocale\(\))/g, "$1$2")
    .replace(
      /(\{\s*lang),\s*setLang(\s*\}\s*=\s*useReyatiLocale\(\))/g,
      "$1$2",
    );
  if (/\bsetLang\b/.test(output))
    throw Error(`${file}: locale setter remains; review manually`);
  const imported = role === "admin" ? name : `{ ${name} }`;
  const imports = `\nimport ${imported} from "@/app/components/AdminOperationsWorkspace";${actions ? '\nimport { ActionLink } from "@/app/ui/Workspace";' : ""}\n`;
  const first = tree.statements[0];
  if (first?.getText() !== '"use client";')
    throw Error(`${file}: missing client directive`);
  output = output.slice(0, first.end) + imports + output.slice(first.end);
  if (
    ts.createSourceFile(
      file,
      output,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    ).parseDiagnostics.length
  )
    throw Error(`${file}: invalid transformed TSX`);
  const apiPaths = (text) =>
    [...new Set(text.match(/\/api\/[a-z0-9/_-]+/gi))].sort();
  if (JSON.stringify(apiPaths(source)) !== JSON.stringify(apiPaths(output)))
    throw Error(`${file}: endpoint preservation failed`);
  const events = (text) =>
    collect(
      ts.createSourceFile(file, text, 99, true, 4),
      (node) =>
        ts.isJsxAttribute(node) &&
        /^on[A-Z]/.test(node.name.getText()) &&
        !/setLang/.test(node.getText()),
    )
      .map((node) => node.getText().replace(/\s+/g, ""))
      .sort();
  if (JSON.stringify(events(source)) !== JSON.stringify(events(output)))
    throw Error(`${file}: an event handler was lost`);
  plans.push({ file, output });
  console.log(
    `${file}: heading + ${links.length} links + ${summary ? "preserved summary" : "no summary"}`,
  );
}
console.log(
  `Total: ${plans.length} guarded migrations${process.argv.includes("--write") ? " (applying)" : " (dry run)"}`,
);
if (process.argv.includes("--write")) {
  for (const { file, output } of plans) fs.writeFileSync(file, output);
  const manifest = "tests/operations-shell-migration-routes.json";
  const previous = fs.existsSync(manifest)
    ? JSON.parse(fs.readFileSync(manifest, "utf8"))
    : [];
  fs.writeFileSync(
    manifest,
    JSON.stringify(
      [...new Set([...previous, ...plans.map(({ file }) => file)])].sort(),
      null,
      2,
    ) + "\n",
  );
}
