const paths = ["/", "/heroes/", "/heroes/hou-yi/", "/items/", "/arcana/", "/trends/"];
for (const p of paths) {
  const r = await fetch("http://localhost:3001" + p);
  const t = await r.text();
  const zh = t.includes("后羿") || t.includes("亞瑟");
  console.log(p, r.status, "建置出裝段:", t.includes("推薦出裝"));
  if (p === "/heroes/hou-yi/") {
    console.log("  includes 后羿:", t.includes("后羿"), "| 廉頗:", t.includes("廉頗"), "| 技能:", t.includes("技能"));
    console.log("  has builds:", t.includes("推薦出裝"), "| has 克制:", t.includes("克制關係"));
  }
}
