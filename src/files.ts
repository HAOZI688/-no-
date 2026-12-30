import { angles, evidence, privateGuide } from "./experience";
import { privatePlan, flowOf, flowSteps } from "./projects";
import { current, details } from "./studio/artifact";
import { standalone, sourceZip } from "./studio/export";
import JSZip from "jszip";
import {
  type Job,
  hasClaim,
  request,
  previewOf,
  resume,
  specs,
  questions,
  titleOf,
} from "./engine";
export async function readFile(file: File) {
  if (file.size > 12 * 1024 * 1024) throw Error("请选择 12 MB 以内的文件");
  const ext = file.name.toLowerCase().split(".").pop();
  let s = "";
  if (ext === "docx") {
    const zip = await JSZip.loadAsync(file);
    const xml = await zip.file("word/document.xml")?.async("string");
    if (!xml) throw Error("无法读取此 Word 文件");
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    s = Array.from(doc.getElementsByTagName("w:p"))
      .map((p) =>
        Array.from(p.querySelectorAll("*"))
          .map((el) =>
            el.localName === "tab"
              ? "  "
              : el.localName === "br"
                ? "\n"
                : el.localName === "t"
                  ? el.textContent || ""
                  : "",
          )
          .join(""),
      )
      .join("\n");
  } else if (["md", "txt"].includes(ext || "")) s = await file.text();
  else if (ext === "pdf" || file.type.startsWith("image/"))
    s = (await request(ext === "pdf" ? "pdf" : "ocr", file)).text;
  else throw Error("支持 PDF、Word (.docx)、文本、Markdown 或图片");
  if (s.trim().length < 4)
    throw Error("未提取到文字，请粘贴文本或换一张清晰截图");
  return s.trim().replace(/\u0000/g, "");
}
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
async function word(job: Job) {
  const z = new JSZip(),
    r = resume(job);
  const ns = "http://schemas.openxmlformats.org/";
  z.file(
    "[Content_Types].xml",
    '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="' +
      ns +
      'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  );
  z.file(
    "_rels/.rels",
    '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="' +
      ns +
      'package/2006/relationships"><Relationship Id="rId1" Type="' +
      ns +
      'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  );
  const p = (s: string, pt = 22, bold = false) =>
    '<w:p><w:pPr><w:spacing w:before="' +
    (bold ? 220 : 80) +
    '" w:after="90" w:line="350"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:eastAsia="PingFang SC"/><w:sz w:val="' +
    pt +
    '"/>' +
    (bold ? "<w:b/>" : "") +
    '</w:rPr><w:t xml:space="preserve">' +
    esc(s) +
    "</w:t></w:r></w:p>";
  z.file(
    "word/document.xml",
    '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="' +
      ns +
      'wordprocessingml/2006/main"><w:body>' +
      p(r.name, 42, true) +
      p(r.subtitle) +
      r.sections
        .map(
          (sec) => p(sec.title, 26, true) + sec.lines.map((l) => p(l)).join(""),
        )
        .join("") +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="950" w:left="1000" w:right="1000" w:bottom="950"/></w:sectPr></w:body></w:document>',
  );
  return z.generateAsync({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    compression: "DEFLATE",
  });
}
export async function html(job: Job) {
  const r = current(job);
  if (r) return standalone(r.app);
  const [js, css] = await Promise.all(
    ["/share.js", "/style.css"].map((x) =>
      fetch(x).then((r) => {
        if (!r.ok) throw Error("资源读取失败");
        return r.text();
      }),
    ),
  );
  return (
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:"><title>' +
    esc(titleOf(job)) +
    "</title><style>" +
    css +
    '</style></head><body><div id="root"></div><script type="application/json" id="work">' +
    JSON.stringify(previewOf(job)).replace(/</g, "\\u003c") +
    "</script><script>" +
    js.replace(/<\/script/gi, "<\\/script") +
    "</script></body></html>"
  );
}
function save(data: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = filename.replace(/[\/\\:*?"<>|]/g, "_");
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function exportJob(
  j: Job,
  format: "pdf" | "docx" | "zip" | "html" | "source",
) {
  const name = (j.profile.name || "简历") + "_" + j.role,
    pdf = () => request("print", resume(j));
  const rev = current(j);
  if (format === "source") {
    if (!rev) throw Error("请先生成交互作品");
    return save(await sourceZip(rev.app), rev.app.title + "_源码.zip");
  }
  if (
    format !== "html" &&
    !(rev && format === "zip") &&
    !resume(j).sections.length
  )
    throw Error("请先在简历中选择至少一条经历");
  if (format === "html")
    return save(
      new Blob([await html(j)], { type: "text/html;charset=utf-8" }),
      titleOf(j) + ".html",
    );
  if (format === "docx") return save(await word(j), name + ".docx");
  if (format === "pdf") return save(await pdf(), name + ".pdf");
  const z = new JSZip(),
    s = specs[j.kind],
    source = evidence(j),
    angle = source ? angles[source.angle] : null;
  if (resume(j).sections.length) {
    z.file("01_定制简历.pdf", await pdf());
    z.file("02_可编辑简历.docx", await word(j));
  } else
    z.file(
      "未加入简历.txt",
      "请先提供真实经历，或体验作品并确认本人贡献后再导出简历。",
    );
  z.file("03_交互作品.html", await html(j));
  if (rev) {
    const guide = details(j, rev);
    z.file(
      "04_面试提纲_仅自己查看.md",
      "# " +
        j.role +
        " · " +
        rev.app.title +
        "\n\n" +
        guide +
        "\n\n## 练习问题\n\n" +
        questions(j)
          .map(
            (s, i) =>
              "### " +
              (i + 1) +
              ". " +
              s +
              "\n\n" +
              (j.answered[i] || "待练习"),
          )
          .join("\n\n"),
    );
    z.file(
      "05_岗位分析_仅自己查看.md",
      "# " +
        j.role +
        "\n\n## 岗位原文\n\n" +
        j.jd +
        "\n\n" +
        guide +
        "\n\n## 本人贡献\n\n" +
        (hasClaim(j) ? j.contribution : "尚未确认，不写入简历。"),
    );
  } else {
    z.file(
      "04_面试提纲_仅自己查看.md",
      "# " +
        j.role +
        " · " +
        titleOf(j) +
        "\n\n" +
        s.pitch +
        "\n\n## 复盘原项目\n\n" +
        privateGuide(j) +
        privatePlan(j) +
        "\n\n## 演示顺序\n\n" +
        (flowOf(j) ? flowSteps : s.steps).join(" → ") +
        (angle ? " → " + angle.task : "") +
        "\n\n## 关键取舍\n\n" +
        s.trade +
        (angle?.trade || "") +
        "\n\n## 练习问题\n\n" +
        questions(j)
          .map((q, i) => i + 1 + ". " + q + "\n\n" + (j.answered[i] || ""))
          .join("\n\n") +
        "\n\n作品使用模拟数据，不能将模拟指标写成生产业绩。",
    );
    z.file(
      "05_岗位分析_仅自己查看.md",
      "# " +
        j.role +
        "\n\n" +
        j.jd +
        "\n\n## 作品与经历的关系\n\n" +
        privateGuide(j) +
        privatePlan(j) +
        "\n\n## 入选材料与重合词\n\n" +
        j.facts
          .filter((f) => f.on)
          .map(
            (f) =>
              "- " + f.text + "（" + (f.hit.join("、") || "需手动核实") + "）",
          )
          .join("\n") +
        "\n\n## 原型体验记录\n\n" +
        (j.verified ? "已触发关键交互" : "尚未完成关键交互") +
        "。记录只代表本地演示。",
    );
  }
  save(
    await z.generateAsync({ type: "blob", compression: "DEFLATE" }),
    name + "_求职包.zip",
  );
}
