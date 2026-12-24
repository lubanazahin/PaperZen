import fs from "node:fs";
import { buildNotes } from "../src/lib/noteEngine.js";

const text = fs.readFileSync(process.env.TEMP + "\\pz_sample.txt", "utf8");
const n = buildNotes(text, { title: "Memory" });

console.log("meta:", n.meta);
console.log("summary:", n.summary.slice(0, 160));
console.log(
  "defs:",
  n.definitions.map((d) => `${d.term} -> ${d.meaning.slice(0, 40)}`)
);
console.log("takeaways:", n.takeaways.map((t) => t.text.slice(0, 70)));
console.log(
  "facts:",
  n.facts.map((f) => `${f.tokens.map((t) => `${t.type}:${t.text}`).join(",")} | ${f.text.slice(0, 50)}`)
);
console.log("terms:", n.terms.slice(0, 12).map((t) => `${t.term}(${t.type}×${t.count})`));
console.log("tokens sample:", n.blocks[2]?.tokens);
console.log(
  "mcq:",
  n.mcq.map((q) => ({
    type: q.type,
    cat: q.category,
    q: q.question.slice(0, 80),
    options: q.options,
    answer: q.correctAnswer,
    exp: q.explanation.slice(0, 50),
  }))
);
console.log("cards:", n.flashcards.map((c) => `${c.kind}: ${c.front.slice(0, 34)} => ${c.back.slice(0, 44)}`));
console.log("graph:", n.graph.center, n.graph.nodes.map((x) => `${x.type}:${x.label}`), "edges", n.graph.edges.length);
