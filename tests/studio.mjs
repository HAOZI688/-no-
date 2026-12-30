import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import JSZip from "jszip";
const base = process.env.OFFERLAB_URL || "http://127.0.0.1:4868";
const dir = ".runtime/studio";
mkdirSync(dir + "/source", { recursive: true });
const calls = [],
  errors = [],
  key = randomUUID();
const testApp = {
  title: "社区借物站",
  summary: "记录共享工具的库存和归还情况。",
  steps: ["检查可用数量", "借用一件工具", "归还工具"],
  check: "归还后库存恢复，不能超额借用。",
  question: "为什么不允许借用超过库存的数量？",
  css: "body{font:16px system-ui;background:#f0fbf8;padding:24px}button{margin:8px;padding:12px;border:0;background:#174942;color:white}",
  js: 'function init(){return {left:3}} function render(s){return "<h1>共享工具</h1><p>剩余 "+s.left+" 件</p><button data-action=take>借用</button><button data-action=back>归还</button>"} function update(s,a,f){s.left=Math.max(0,Math.min(3,s.left+(a==="take"?-1:1)));return s}',
};
const api = createServer(async (req, res) => {
  let data = "";
  for await (const c of req) data += c;
  const messages = req.url === "/v1/messages";
  if (
    messages
      ? req.headers["x-api-key"] !== key ||
        req.headers["anthropic-version"] !== "2023-06-01"
      : req.url !== "/v1/chat/completions" ||
        req.headers.authorization !== "Bearer " + key
  ) {
    res.writeHead(401);
    return res.end();
  }
  const prompt = JSON.parse(data).messages.at(-1).content;
  calls.push(prompt);
  const value = prompt.includes("返回坏数据")
    ? "bad"
    : JSON.stringify(
        prompt.includes("用于下一轮")
          ? {
              ...testApp,
              js: testApp.js
                .replace("共享工具", "工具借还明细")
                .replace("left:3", "left:4")
                .replace("min(3", "min(4"),
              title: "工具借还明细",
              summary: "展示四件共享工具的库存与归还。",
            }
          : testApp,
      );
  res.setHeader("Content-Type", "application/json");
  res.end(
    JSON.stringify(
      messages
        ? {
            content: [{ type: "text", text: value }],
            usage: { input_tokens: 105, output_tokens: 200 },
          }
        : {
            choices: [{ message: { content: value } }],
            usage: { prompt_tokens: 101, completion_tokens: 205 },
          },
    ),
  );
});
await new Promise((r) => api.listen(0, "127.0.0.1", r));
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 940 } });
p.setDefaultTimeout(6800);
p.on("pageerror", (e) => errors.push(e.message));
const frame = p.frameLocator('iframe[title="交互项目预览"]');
const button = (s, w = p) =>
  w.getByRole("button", { name: s, exact: true }).first();
const click = (s, w) => button(s, w).click();
const fill = (s, v, w = p) => w.getByLabel(s, { exact: true }).fill(v);
const see = (s, w = p) => w.getByText(s, { exact: false }).first().waitFor();
const stage = async () => {
  await p.locator(".stBadge.ready").waitFor();
};
const shot = async (n) => {
  await p.waitForTimeout(200);
  await p.screenshot({
    path: dir + "/" + n + ".png",
    animations: "disabled",
    fullPage: true,
  });
};
const prompt = async (q) => {
  await fill("项目需求", q);
  await click("生成修改");
};
async function approve() {
  await p.locator(".stDraft").waitFor();
  await stage();
  await click("采纳版本");
  await p.locator(".stDraft").waitFor({ state: "hidden" });
  await p.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
}
async function download(name, file) {
  const promise = p.waitForEvent("download", { timeout: 20000 });
  await click(name);
  await (await promise).saveAs(dir + "/" + file);
}
async function cost(w) {
  await click("模型成本分析", w);
  await fill("月用量（万次）", "120", w);
  await fill("每万次价格（元）", "5", w);
  await click("重新计算", w);
  await see("¥600.00", w);
  await see("超出预算", w);
  await click("运维工单", w);
}
async function demo(w) {
  await click("模拟失败", w);
  await click("重试", w);
  await see("已恢复处理", w);
  await click("管理员", w);
  assert.ok(await button("＋ 新增", w).isDisabled());
  await click("只读成员", w);
  await click("团队 A", w);
  assert.equal(await w.locator("tbody tr").count(), 2);
  await click("团队 B", w);
  await cost(w);
  await click("巡检", w);
  await click("＋ 新增", w);
  await fill("站点", "测试站", w);
  await fill("负责人", "青禾", w);
  await fill("日期", "周二", w);
  await click("保存记录", w);
  await see("测试站", w);
}
try {
  await p.goto(base);
  await fill("岗位 JD", "负责设备巡检与工单派发流程。");
  await click("用 JD 创建项目");
  await stage();
  assert.match(await p.locator(".stSource small").innerText(), /独立练习/);
  await download("求职包", "empty-kit.zip");
  const blankKit = await JSZip.loadAsync(readFileSync(dir + "/empty-kit.zip"));
  assert.ok(
    blankKit.file("未加入简历.txt") && !blankKit.file("02_可编辑简历.docx"),
  );
  await prompt("新增耗材页，字段为耗材名称、成本、日期");
  await approve();
  await click("耗材", frame);
  await see("耗材名称", frame);
  await see("设备运维中心", frame);
  assert.equal(await button("模型成本分析", frame).count(), 0);
  await click("工作台");
  await click("体验示例");
  await stage();
  await see("滨江停车场", frame);
  await click("服务跟进", frame);
  await see("复核日期", frame);
  assert.ok(await p.getByLabel("工作室本人贡献").isDisabled());
  await click("运维工单", frame);
  const firstURL = p.url();
  await prompt("增加一个模型成本分析页面");
  await approve();
  await cost(frame);
  await prompt("改成企业级 SaaS，支持只读角色");
  await approve();
  await prompt("增加一个异常任务重试机制");
  await approve();
  await prompt("新增巡检页，字段为站点、负责人、日期");
  await approve();
  await click("产品方案");
  await see("重试次数可核对");
  await demo(frame);
  await click("运维工单", frame);
  await shot("workspace");
  await click("面试");
  await fill("面试回答 1", "PERSONAL_RESPONSE");
  await click("简历");
  await fill(
    "工作室本人贡献",
    "核对异常工单的重试路径，对比不同团队的视角与权限。",
  );
  await click("确认写入简历");
  await download("离线作品", "ops.html");
  await download("下载源码", "ops.zip");
  await download("求职包", "kit.zip");
  const zip = await JSZip.loadAsync(readFileSync(dir + "/ops.zip"));
  for (const name of [
    "offerlab.json",
    "app.js",
    "style.css",
    "index.html",
    "project.json",
    "engine.html",
    "build.mjs",
    "README.md",
  ]) {
    const text = await zip.file(name).async("string");
    assert.ok(
      !text.includes("PERSONAL_RESPONSE") &&
        !text.includes("客户跟进记录") &&
        !text.includes("新能源产品经理"),
    );
    writeFileSync(dir + "/source/" + name, text);
  }
  const kit = await JSZip.loadAsync(readFileSync(dir + "/kit.zip"));
  const pdfText = execFileSync("./build/reader", ["pdf"], {
    input: await kit.file("01_定制简历.pdf").async("nodebuffer"),
    encoding: "utf8",
  });
  assert.match(
    pdfText,
    /客户跟进记录。\s*个人作品 · 充电站运维中心\s*核对异常工单/,
  );
  assert.ok(
    pdfText
      .replace(/\s/g, "")
      .includes("异常重试，跟踪每一条任务从待办到办结的过程。"),
  );
  const doc = await JSZip.loadAsync(
    await kit.file("02_可编辑简历.docx").async("nodebuffer"),
  );
  const xml = await doc.file("word/document.xml").async("string");
  assert.ok(
    xml.includes("充电站运维中心") &&
      xml.includes("异常重试") &&
      xml.includes("巡检"),
  );
  const notes = await kit.file("04_面试提纲_仅自己查看.md").async("string");
  assert.ok(
    notes.includes("PERSONAL_RESPONSE") &&
      notes.includes("多租户") &&
      notes.includes("成本"),
  );
  assert.ok(
    (await kit.file("05_岗位分析_仅自己查看.md").async("string")).includes(
      "重试次数可核对",
    ),
  );
  const downloadHtml = readFileSync(dir + "/ops.html", "utf8");
  assert.equal(
    await kit.file("03_交互作品.html").async("string"),
    downloadHtml,
  );
  assert.ok(
    !downloadHtml.includes("PERSONAL_RESPONSE") &&
      !downloadHtml.includes("客户跟进记录"),
  );
  const code = readFileSync(dir + "/source/app.js", "utf8");
  assert.match(code, /function recover/);
  assert.match(code, /function changeAccess/);
  assert.match(code, /function calculate/);
  writeFileSync(
    dir + "/source/app.js",
    code.replaceAll("充电站运维中心", "离线重建演示"),
  );
  execFileSync(process.execPath, ["build.mjs"], { cwd: dir + "/source" });
  for (const file of ["ops.html", "source/index.html"]) {
    const off = await b.newPage({
      offline: true,
      viewport: { width: 390, height: 844 },
    });
    off.setDefaultTimeout(5000);
    const events = [];
    off.on("request", (r) => {
      if (r.url().startsWith("http")) events.push(r.url());
    });
    await off.goto(pathToFileURL(dir + "/" + file).href);
    await see(
      file.startsWith("source") ? "离线重建演示" : "充电站运维中心",
      off,
    );
    await demo(off);
    assert.equal(
      await off.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
      true,
    );
    assert.deepEqual(events, []);
    await off.close();
  }
  console.log(
    "OK four local revisions, state changes, source ZIP, rebuild offline, private outputs",
  );
  await p.reload();
  await stage();
  await click("版本记录 (5)");
  await p.locator(".stVersions button").first().click();
  await stage();
  assert.equal(await button("模型成本分析", frame).count(), 0);
  assert.equal(await button("撤回简历关联").count(), 0);
  await click("版本记录 (5)");
  await p.locator(".stVersions button").last().click();
  await stage();
  await p.getByLabel("选择项目 JSON").setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("???"),
  });
  await see("未返回完整的项目");
  await p
    .getByLabel("选择项目 JSON")
    .setInputFiles(dir + "/source/offerlab.json");
  await p.locator(".stDraft").waitFor();
  await stage();
  await see("离线重建演示", frame);
  await click("放弃草稿");
  await stage();
  await see("充电站运维中心", frame);
  await see("撤回简历关联");
  await click("面试");
  assert.equal(
    await p.getByLabel("面试回答 1").inputValue(),
    "PERSONAL_RESPONSE",
  );
  await click("代码");
  assert.ok(await p.locator(".stageFrame").isHidden());
  await fill("代码编辑器", "// 保留编辑");
  p.once("dialog", (d) => d.dismiss());
  await click("预览");
  assert.equal(await p.getByLabel("代码编辑器").inputValue(), "// 保留编辑");
  await fill(
    "代码编辑器",
    testApp.js.replace(
      "return {left:3}",
      'return {left:[typeof document,typeof localStorage,typeof fetch,typeof window].join("/")}',
    ),
  );
  await click("运行修改");
  await stage();
  await see("undefined/undefined/undefined/undefined", frame);
  await click("放弃草稿");
  await stage();
  await click("代码");
  await fill(
    "代码编辑器",
    testApp.js.replace("return {left:3}", "while(true){}"),
  );
  await click("运行修改");
  await p.locator(".stBadge.error").waitFor();
  assert.ok(await button("采纳版本").isDisabled());
  await click("放弃草稿");
  await stage();
  console.log(
    "OK per-version proofs, source editor, isolated JS and execution limit",
  );
  await click("工作台");
  await click("经历库");
  await fill("姓名", "虚构甲");
  await fill("联系方式", "secret@example.invalid");
  await fill("经历原文", "社区项目 ｜ 负责共享工具的维护与预约。");
  await click("保存经历");
  await fill("岗位 JD", "负责社区工具共享服务，设计物品借用归还机制。");
  await click("用 JD 创建项目");
  await stage();
  await click("接入模型");
  await fill("API 基础地址", "http://127.0.0.1:" + api.address().port + "/v1");
  await fill("模型 ID", "fixture");
  await fill("API Key", key);
  await click("启用第三方");
  await prompt("生成工具借用页面");
  await click("取消发送");
  assert.equal(calls.length, 0);
  await prompt("新增工具借还逻辑");
  await click("确认发送一次");
  await approve();
  assert.ok(
    !calls[0].includes("secret@example.invalid") &&
      calls[0].includes("共享工具的维护"),
  );
  await see("输入 101 · 输出 205 tokens");
  await click("借用", frame);
  await see("剩余 2 件", frame);
  await click("归还", frame);
  await see("剩余 3 件", frame);
  await prompt("用于下一轮，增加一件工具");
  await click("确认发送一次");
  await approve();
  assert.ok(calls[1].includes("left:3"));
  await see("剩余 4 件", frame);
  await prompt("返回坏数据");
  await click("确认发送一次");
  await see("未返回完整的项目");
  await see("剩余 4 件", frame);
  await download("离线作品", "custom.html");
  const outside = readFileSync(dir + "/custom.html", "utf8");
  for (const token of [
    key,
    "secret@example.invalid",
    "共享工具的维护",
    "虚构甲",
    "用于下一轮",
  ])
    assert.ok(!outside.includes(token));
  const offline = await b.newPage({ offline: true });
  offline.setDefaultTimeout(4500);
  await offline.goto(pathToFileURL(dir + "/custom.html").href);
  await click("借用", offline);
  await see("剩余 3 件", offline);
  await offline.close();
  await click("接口设置");
  await p.getByLabel("接口协议").selectOption("anthropic");
  await fill("API 基础地址", "http://127.0.0.1:" + api.address().port + "/v1");
  await fill("模型 ID", "fixture");
  await fill("API Key", key);
  await click("启用第三方");
  await prompt("回到三件工具的初始库存");
  await click("确认发送一次");
  await approve();
  assert.ok(calls.at(-1).includes("left:4"));
  await click("借用", frame);
  await see("剩余 2 件", frame);
  await see("输入 105 · 输出 200 tokens");
  await p.getByLabel("创作模式").selectOption("task");
  await prompt("只演示器材回收，联系 138-0000-0000");
  await see("本次未自动附加岗位");
  const preview = await p.getByLabel("待发送内容").inputValue();
  assert.ok(preview.includes("只演示器材回收") && preview.includes("[手机]"));
  for (const privateText of [
    "共享工具的维护",
    "负责社区工具",
    "left:3",
    "138-0000-0000",
    "岗位片段",
    "当前项目",
    "主题《",
  ])
    assert.ok(!preview.includes(privateText));
  await click("确认发送一次");
  await see("与当前版本一致");
  assert.equal(calls.at(-1), preview);
  console.log("OK task-only request excludes source, JD and profile");
  await p.goto(firstURL);
  await p.reload();
  await stage();
  await see("充电站运维中心", frame);
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  const fits = () =>
    p.evaluate(() => document.documentElement.scrollWidth === innerWidth);
  assert.ok(await fits());
  await p.setViewportSize({ width: 1440, height: 940 });
  await click("工作台");
  await click("经历库");
  await fill(
    "经历原文",
    "客户服务 ｜ 参与客服工单设计，负责电话跟进。\n成本管理 ｜ 设计供应商对账和预算监控方案。",
  );
  await click("保存经历");
  await fill("岗位 JD", "负责城市充电站运维，规划派单和服务流程。");
  await click("生成求职方案");
  await p.locator(".stage").waitFor();
  const oldURL = p.url();
  const readOld = () =>
    p.evaluate(() =>
      JSON.parse(localStorage.getItem("ol:jobs")).find(
        (j) => location.hash === "#" + j.id,
      ),
    );
  const old = await readOld();
  assert.ok(old && !old.studio);
  await click("项目工作室");
  await stage();
  assert.notEqual(p.url(), oldURL);
  await p.locator(".stSource summary").click();
  const selected = p.getByLabel("作品参考经历");
  const change = async (value) => {
    if ((await selected.inputValue()) !== value) {
      p.once("dialog", (d) => d.accept());
      await selected.selectOption(value);
      await approve();
    }
  };
  await change("0");
  await see("服务跟进", frame);
  await change("1");
  await see("模型成本分析", frame);
  assert.equal(await button("服务跟进", frame).count(), 0);
  await p.reload();
  await stage();
  await see("模型成本分析", frame);
  await p.goto(oldURL);
  await p.reload();
  await p.locator(".stage").waitFor();
  assert.deepEqual(await readOld(), old);
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("legacy-mobile");
  assert.ok(await fits());
  console.log(
    "OK both model protocols, mobile layouts, selected experience and original job preserved",
  );
  await p.setViewportSize({ width: 1440, height: 940 });
  await click("工作台");
  await click("经历库");
  const fixture = new JSZip();
  const paragraphs = [
    "杜思齐    产品经理",
    "138-0000-0000    qa@example.invalid",
    "松果设计公司  产品经理\t2023.05 至今",
    "负责视频生成、短剧分镜与脚本审核，分析返工成本。",
    "参与用户访谈。",
    "参与资料整理。",
    "负责客服知识检索、多轮对话和转人工策略。",
    "设计企业网关与调用诊断工具。",
    "教育背景与荣誉",
    "设计比赛 · 优秀作品",
  ];
  fixture.file(
    "word/document.xml",
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      paragraphs
        .map(
          (t) =>
            "<w:p><w:r><w:t>" +
            t.replace("\t", "</w:t><w:tab/><w:t>") +
            "</w:t></w:r></w:p>",
        )
        .join("") +
      "</w:body></w:document>",
  );
  await p.getByLabel("上传简历文件").setInputFiles({
    name: "sample.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: await fixture.generateAsync({ type: "nodebuffer" }),
  });
  await p.waitForFunction(() =>
    document
      .querySelector('textarea[aria-label="经历原文"]')
      .value.includes("松果设计"),
  );
  assert.match(
    await p.getByLabel("联系方式", { exact: true }).inputValue(),
    /138-0000-0000/,
  );
  await click("保存经历");
  for (const [jd, expected] of [
    ["负责短剧与视频创作流程。", "短剧分镜"],
    ["为接待助手设计人工确认、交接耗时和成本指标。", "客服知识检索"],
    ["改进开放平台的新企业接入体验。", "企业网关"],
  ]) {
    await click("工作台");
    await fill("岗位 JD", jd);
    await click("用 JD 创建项目");
    await stage();
    const job = await readOld();
    const index = job.studio.versions[0].sourceId;
    assert.ok(job.facts.find((f) => f.id === index).text.includes(expected));
    assert.equal(
      job.facts.filter((f) => f.on && f.group === "工作经历").length,
      6,
    );
    assert.equal(job.facts[0].text, "松果设计公司  产品经理  2023.05 至今");
    assert.ok(!job.profile.raw.includes("@"));
    assert.ok(
      !(await p
        .locator(".stSource option")
        .filter({ hasText: "设计比赛" })
        .count()),
    );
  }
  console.log(
    "OK formatted contact, implicit chronology, same profile across different tasks",
  );
  assert.deepEqual(errors, []);
  console.log(
    "OK model authoring, incremental context, cancellation, invalid response, privacy, offline app",
  );
} catch (e) {
  console.error(
    "error",
    errors,
    (await p.locator(".stPrompt").count())
      ? await p.locator(".stPrompt").innerText()
      : "",
    await p.locator(".stError").allInnerTexts(),
  );
  await shot("error");
  throw e;
} finally {
  await b.close();
  api.close();
}
