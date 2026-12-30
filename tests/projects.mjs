import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import JSZip from "jszip";
const token = randomUUID(),
  calls = [],
  errors = [];
const base = process.env.OFFERLAB_URL || "http://127.0.0.1:4868";
const dir = ".runtime/projects";
mkdirSync(dir, { recursive: true });
const design = {
  title: "镜头协作与审核台",
  problem: "如何让分镜失败后只重做异常镜头？",
  input: "两段虚构剧本",
  process: "编剧智能体拆分角色，导演智能体检查色调",
  risk: "主角外套颜色变化",
  recovery: "保留上一版，只修正第二镜的外套颜色",
  output: "已核对的镜头清单",
  measure: "逐镜复核人物设定并对照版本历史",
};
const fake = createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  const body = JSON.parse(raw);
  const anthropic = req.url === "/v1/messages";
  const ok = anthropic
    ? req.headers["x-api-key"] === token &&
      req.headers["anthropic-version"] === "2023-06-01"
    : req.headers.authorization === "Bearer " + token;
  calls.push({ ok, raw, path: req.url, body });
  res.setHeader("Content-Type", "application/json");
  if (!ok || body.model === "invalid") {
    res.writeHead(401);
    return res.end(JSON.stringify({ error: token }));
  }
  if (body.model === "limited") {
    res.writeHead(429);
    return res.end("rate limited");
  }
  if (body.model === "redirect") {
    res.writeHead(307, { location: "/redirected" });
    return res.end();
  }
  const text = body.messages.at(-1).content;
  const answer =
    body.model === "malformed"
      ? "答案格式无效"
      : body.model === "echo"
        ? token
        : text.includes("单个 JSON")
          ? JSON.stringify(design)
          : text.includes("精简以下")
            ? "参与分镜设计，整理异常镜头。"
            : text.includes("OK")
              ? "OK"
              : "你如何验证分镜返工的效果？";
  res.end(
    JSON.stringify(
      anthropic
        ? { content: [{ type: "text", text: answer }] }
        : { choices: [{ message: { content: answer } }] },
    ),
  );
});
await new Promise((r) => fake.listen(0, "127.0.0.1", r));
const api = "http://127.0.0.1:" + fake.address().port + "/v1";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1360, height: 980 } });
page.setDefaultTimeout(6500);
page.on("pageerror", (e) => errors.push(e.message));
const el = (s, p = page) => p.getByLabel(s, { exact: true });
const button = (s, p = page) => p.getByRole("button", { name: s, exact: true });
const click = (s, p) => button(s, p).click();
const see = (s, p = page) => p.getByText(s, { exact: false }).first().waitFor();
const tab = (i) => page.locator(".tabs button").nth(i).click();
const shot = async (name) => {
  await page.waitForTimeout(240);
  await page.screenshot({
    fullPage: true,
    animations: "disabled",
    path: dir + "/" + name + ".png",
  });
};
const raw = "创作工具 ｜ 参与剧本拆解、分镜设计和视频素材的批量生成流程。";
const jd = "负责企业多智能体 Agent 产品，设计工具调用、权限审批和任务编排。";
const other = "负责多模型 API 网关路由设计、超时降级和异常恢复。";
const configure = async (protocol = "openai", model = "demo-model") => {
  await click("模型设置");
  await el("接口协议").selectOption(protocol);
  await el("API 基础地址").fill(api);
  await el("模型 ID").fill(model);
  await el("API Key").fill(token);
};
async function execute(p) {
  await click("运行项目流程", p);
  assert.ok(await button("复核通过并交付", p).isDisabled());
  await see(design.risk, p);
  await click("退回重做", p);
  await click("仅重做异常步骤", p);
  await click("复核通过并交付", p);
  await see(design.output, p);
}
try {
  await page.goto(base);
  await click("经历库");
  await el("姓名").fill("林知夏");
  await el("联系方式").fill("private-contact@example.invalid");
  await el("经历原文").fill(raw + "\n参与另一个 PRIVATE_OTHER 课程。");
  await click("保存经历");
  await click("项目库");
  await click("新建项目");
  assert.equal(await el("简历原句").inputValue(), raw);
  await el("项目名称").fill("短剧创作项目");
  await el("业务背景").fill("PRIVATE_CONTEXT 动画师重复检查镜头。");
  await el("本人职责").fill("我负责设计分镜流转与镜头返工流程。");
  await el("关键决策").fill("PRIVATE_CHOICE 按镜头回退，避免整批重复生成。");
  await el("结果与依据").fill("PRIVATE_RESULT 仅有内部评审意见。");
  await shot("library");
  await click("保存并用于新岗位");
  await el("岗位 JD").fill(jd);
  await click("生成求职方案");
  await page.locator(".design").waitFor();
  const first = page.url();
  await see("分镜素材多智能体工作台");
  assert.equal(calls.length, 0);
  await shot("job");
  await tab(2);
  await el("示例剧本").fill("只有一句。");
  assert.ok(await button("运行项目流程").isDisabled());
  await el("示例剧本").fill(
    "她走进书店。她翻开一本地图册。她拿起车票。她挥手告别。",
  );
  await el("主角设定").selectOption("深蓝风衣");
  await click("运行项目流程");
  assert.equal(await page.locator(".storyRow").count(), 4);
  assert.equal(await page.locator(".storyRow.conflict").count(), 1);
  await click("退回重做");
  await click("仅重做异常步骤");
  assert.equal(await page.locator(".storyRow.conflict").count(), 0);
  assert.match(
    await page.locator(".storyRow").nth(1).innerText(),
    /深蓝风衣 · v2/,
  );
  assert.match(
    await page.locator(".storyRow").last().innerText(),
    /深蓝风衣 · v1/,
  );
  await click("复核通过并交付");
  assert.ok(await el("本人贡献").isEnabled());
  await shot("project");
  await tab(3);
  await see("PRIVATE_CHOICE");
  await see("PRIVATE_RESULT");
  await click("项目库");
  await click("用于新岗位");
  await el("岗位 JD").fill(other);
  await click("生成求职方案");
  await see("分镜素材路由决策台");
  assert.notEqual(page.url(), first);
  await click("项目库");
  await click("编辑项目");
  await el("关键决策").fill("NEW_DECISION");
  await click("保存项目");
  await click("关闭");
  await page.goto(first);
  await page.reload();
  await page.locator(".design").waitFor();
  await tab(3);
  await see("PRIVATE_CHOICE");
  assert.ok(
    !(await page.locator(".inner").innerText()).includes("NEW_DECISION"),
  );
  await tab(0);
  console.log("OK project reuse and immutable snapshots");
  await configure("openai", "invalid");
  await click("测试连接");
  await see("鉴权失败");
  assert.ok(!(await page.locator("body").innerText()).includes(token));
  await el("模型 ID").fill("demo-model");
  await click("测试连接");
  await see("接口已返回有效文本");
  assert.ok(
    calls.every(
      (c) =>
        c.ok &&
        c.path === "/v1/chat/completions" &&
        !c.raw.includes("PRIVATE") &&
        !c.raw.includes(raw),
    ),
  );
  await click("启用第三方");
  const count = calls.length;
  await click("用第三方模型设计方案");
  const review = el("待发送内容");
  assert.ok((await review.inputValue()).includes("PRIVATE_CHOICE"));
  assert.ok(!(await review.inputValue()).includes("PRIVATE_OTHER"));
  await click("取消发送");
  await see("已取消，未发送材料");
  assert.equal(calls.length, count);
  await click("用第三方模型设计方案");
  await review.fill(
    (await review.inputValue()).replaceAll("PRIVATE_CHOICE", "已删减"),
  );
  await click("确认发送一次");
  await el("方案名称").waitFor();
  assert.equal(await el("方案名称").inputValue(), design.title);
  assert.equal(calls.length, count + 1);
  assert.ok(
    !calls.at(-1).raw.includes("PRIVATE_CHOICE") &&
      !calls.at(-1).raw.includes("private-contact") &&
      calls.at(-1).raw.includes("已删减"),
  );
  await click("分享预览");
  assert.ok(!(await page.locator(".folio").innerText()).includes(design.title));
  await click("关闭");
  page.once("dialog", (d) => d.accept());
  await click("确认用于演示和分享");
  await tab(2);
  assert.ok(await el("本人贡献").isDisabled());
  await execute(page);
  await el("本人贡献").fill("我比较了两种恢复策略，选择按镜头修正。");
  await click("确认贡献并写入简历");
  await see(design.title);
  await button("AI 改写").first().click();
  await click("确认发送一次");
  await page.locator(".rewrite").waitFor();
  await click("放弃");
  await tab(3);
  await click("生成 AI 追问");
  await click("确认发送一次");
  await see("你如何验证分镜返工的效果");
  const dl = page.waitForEvent("download", { timeout: 20000 });
  await click("导出求职包");
  await (await dl).saveAs(dir + "/pack.zip");
  const zip = await JSZip.loadAsync(readFileSync(dir + "/pack.zip"));
  const report = await zip.file("05_岗位分析_仅自己查看.md").async("string");
  assert.ok(
    report.includes(design.measure) && report.includes("PRIVATE_CONTEXT"),
  );
  const notes = await zip.file("04_面试提纲_仅自己查看.md").async("string");
  assert.ok(notes.includes(design.problem) && notes.includes("面试讲解顺序"));
  const html = await zip.file("03_交互作品.html").async("string");
  for (const word of [
    token,
    raw,
    api,
    "PRIVATE_",
    "private-contact",
    "lin@example.com",
    jd,
  ])
    assert.ok(!html.includes(word), "private field in portfolio");
  for (const f of Object.values(zip.files))
    assert.ok(!(await f.async("nodebuffer")).includes(token));
  const docs = await JSZip.loadAsync(
    await zip.file("02_可编辑简历.docx").async("nodebuffer"),
  );
  const cv = await docs.file("word/document.xml").async("string");
  assert.ok(
    cv.includes(design.title) &&
      cv.includes(design.measure) &&
      !cv.includes("PRIVATE_RESULT"),
  );
  writeFileSync(dir + "/demo.html", html);
  const rec = await browser.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
  });
  rec.setDefaultTimeout(5000);
  await rec.goto(pathToFileURL(dir + "/demo.html").href);
  await execute(rec);
  assert.ok(
    await rec.evaluate(
      () => innerWidth === document.documentElement.scrollWidth,
    ),
  );
  await rec.close();
  console.log(
    "OK API preview, approval, resume, coaching, exports and mobile offline workflow",
  );
  await configure("anthropic");
  await click("测试连接");
  await see("接口已返回有效文本");
  await click("启用第三方");
  await click("项目库");
  await click("编辑项目");
  await el("业务背景").fill("联系 fake@example.invalid 或 13800000000");
  await click("根据回答继续追问");
  assert.ok(
    (await review.inputValue()).includes("[邮箱]") &&
      (await review.inputValue()).includes("[手机]"),
  );
  await click("确认发送一次");
  await see("你如何验证分镜返工的效果");
  assert.ok(calls.at(-1).ok && calls.at(-1).path === "/v1/messages");
  await click("关闭");
  await tab(0);
  await configure("openai", "malformed");
  await click("启用第三方");
  await click("用第三方模型设计方案");
  await click("确认发送一次");
  await see("没有返回完整 JSON");
  assert.ok((await page.locator(".design").innerText()).includes(design.title));
  const before = calls.length;
  for (const [model, expected] of [
    ["limited", "限流"],
    ["redirect", "阻止接口重定向"],
    ["echo", "拦截含密钥"],
  ]) {
    const res = await fetch(base + "/api/provider", {
      method: "POST",
      headers: { "x-offerlab": "local" },
      body: JSON.stringify({
        config: {
          protocol: "openai",
          base: api + "/chat/completions",
          key: token,
          model,
        },
        purpose: "test",
      }),
    });
    const error = await res.text();
    assert.ok(error.includes(expected) && !error.includes(token));
  }
  assert.equal(calls.length, before + 3);
  assert.ok(
    await page.evaluate(
      (t) =>
        !JSON.stringify(localStorage).includes(t) &&
        !JSON.stringify(sessionStorage).includes(t),
      token,
    ),
  );
  await page.reload();
  await click("模型设置");
  assert.equal(await el("API Key").inputValue(), "");
  await see("当前使用本机模式");
  await click("关闭模型设置");
  await see(design.title);
  await click("项目库");
  page.once("dialog", (d) => d.accept());
  await click("删除项目资料");
  await click("关闭");
  await see(design.title);
  await click("编辑方案");
  await click("恢复本机草案");
  page.once("dialog", (d) => d.accept());
  await click("确认用于演示和分享");
  await tab(2);
  await el("示例剧本").waitFor();
  assert.ok(await el("本人贡献").isDisabled());
  assert.deepEqual(errors, []);
  console.log(
    "OK Anthropic, redaction, 401, 429, redirects, invalid JSON, key separation, reload and deletion",
  );
} catch (e) {
  console.error("Failed at", page.url(), errors, "calls", calls.length);
  throw e;
} finally {
  await browser.close();
  fake.close();
}
