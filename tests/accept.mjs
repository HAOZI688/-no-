import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import JSZip from "jszip";
import { execFileSync } from "node:child_process";
const base = "http://127.0.0.1:4868";
const cases = [
  [
    "负责企业知识库问答，设计 RAG 检索评测、引用定位和无答案拒答策略。",
    "知识库检索实验室",
    "企业知识库",
  ],
  [
    "负责多模型 API 网关，设计模型路由、超时降级和单次调用成本对比。",
    "模型路由模拟器",
    "模型网关",
  ],
  [
    "负责 AI 客服工单质检，设计违规话术识别、人工复核和申诉流程。",
    "工单复核工作台",
    "客户服务",
  ],
  [
    "负责 AI 客服知识库 RAG 问答，设计引用定位、无答案拒答与转人工流程。",
    "客服转接助手",
    "客服机器人",
  ],
  [
    "负责多模型 API 网关，设计供应商故障切换、价格对比和月度预算预警。",
    "供应商预算看板",
    "商业化分析",
  ],
  [
    "负责 AI 短剧创作工具，设计分镜批量生成、角色一致性校验与镜头编排。",
    "分镜编排台",
    "视频创作",
  ],
  [
    "搭建企业 Agent 平台，支持工具调用、权限审批、异常恢复与任务执行日志。",
    "智能体权限沙盘",
    "智能体工具",
  ],
  [
    "制定每周线下门店的陈列方案，评估货架面积，跟踪周转情况。",
    "需求优先级实验室",
    "",
  ],
];
const results = [];
mkdirSync("verification", { recursive: true });
mkdirSync(".runtime/test", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
page.setDefaultTimeout(6500);
const problems = [];
page.on("pageerror", (e) => {
  console.error(e);
  problems.push(e.message);
});
const btn = (name, p = page) => p.getByRole("button", { name, exact: true });
const click = async (name, p = page) => btn(name, p).click();
const tab = (n) => page.locator(".tabs button").nth(n).click();
const input = (name, p = page) => p.getByLabel(name, { exact: true });
const sees = async (s, p = page) =>
  p.getByText(s, { exact: false }).first().waitFor();
const run = async (i, p) => {
  const hit = (name) => click(name, p);
  const see = (name) => sees(name, p);
  switch (i) {
    case 0:
      await hit("出差住宿报销上限是多少？");
      await hit("查看引用原文");
      await see("须提供有效发票");
      await hit("宠物可以带进办公室吗？");
      await see("没有找到可靠依据");
      break;
    case 1:
      await see("¥0.0040");
      await hit("模拟主模型超时");
      await see("已降级至备用模型");
      await see("¥0.0120");
      await see("多 ¥0.0080");
      break;
    case 2:
      await hit("人工复核 · 确认违规");
      assert.ok(await btn("提交申诉", p).isDisabled());
      await input("申诉理由", p).fill("话术来自旧版培训手册");
      await hit("提交申诉");
      await hit("撤销判定");
      await see("已结案 · 撤销判定");
      break;
    case 3:
      await hit("订单可以在几天内退货？");
      await hit("查看引用原文");
      await see("《售后政策》");
      await hit("海外运费可以免单吗？");
      await hit("携带摘要转人工");
      await see("移交摘要");
      break;
    case 4:
      await see("预算内，剩余 ¥100");
      await hit("模拟供应商 A 故障");
      await see("超出预算 ¥100");
      await input("月度预算", p).press("End");
      await see("预算内，剩余 ¥500");
      break;
    case 5:
      await hit("生成分镜");
      await btn("上移", p).first().click();
      await hit("统一角色服装");
      await see("角色服装检查通过");
      break;
    case 6:
      await hit("启动任务");
      await hit("拒绝");
      await see("授权被拒，已停止");
      await hit("重新执行");
      await hit("批准");
      await see("模拟发送成功");
      break;
    case 7:
      await input("影响力", p).first().press("Home");
      await hit("重排开发顺序");
      await see("优先验证");
      break;
  }
  await see("已体验关键操作");
};
async function save(name, path) {
  const wait = page.waitForEvent("download", { timeout: 20000 });
  await click(name);
  const dl = await wait;
  await dl.saveAs(".runtime/test/" + path);
}
try {
  await page.goto(base);
  await click("生成求职方案");
  await sees("请粘贴至少");
  await click("经历库");
  await click("填入示例");
  await input("联系方式").fill("PRIVATE_SENTINEL@example.invalid");
  await click("保存经历");
  const status = await (await fetch(base + "/api/status")).json();
  let last = "";
  for (let i = 0; i < cases.length; i++) {
    const [jd, title, start] = cases[i];
    if (i) await click("工作台");
    await input("岗位 JD").fill(jd);
    await input("目标公司").fill("INTERNAL_FIRM");
    await click("生成求职方案");
    await page.locator(".stage").waitFor();
    assert.ok(
      await page
        .locator(".plan.picked")
        .innerText()
        .then((t) => t.includes(title)),
    );
    await tab(1);
    const snippet = await page
      .locator(".paper section")
      .filter({ hasText: "相关经历" })
      .locator("p")
      .first()
      .innerText();
    assert.ok(snippet.startsWith(start), title + " wrong match " + snippet);
    assert.ok(!(await page.locator(".paper").innerText()).includes("个人作品"));
    if (status.native) await sees("本机中文语义模型");
    await sees("教育背景");
    await sees("工作经历");
    const position = await page
      .locator(".paper section")
      .filter({ hasText: "工作经历" })
      .innerText();
    assert.ok(
      position.indexOf("示例科技") >= 0 &&
        position.indexOf("示例科技") < position.indexOf("面向企业软件"),
    );
    if (i === 1 && status.llm) {
      await btn("AI 改写").first().click();
      await page.locator(".rewrite").waitFor({ timeout: 65000 });
      console.log("review", await page.locator(".rewrite").innerText());
      await click("放弃");
      assert.equal(
        await page
          .locator(".paper section")
          .filter({ hasText: "相关经历" })
          .locator("p")
          .first()
          .innerText(),
        snippet,
      );
    }
    await tab(2);
    assert.ok(await input("本人贡献").isDisabled());
    await run(i, page);
    await input("本人贡献").fill("已完成项目开发并上线。");
    assert.ok(await btn("确认贡献并写入简历").isDisabled());
    await input("本人贡献").fill(
      "我对比了两种处理路径，并说明各自适用的情况。",
    );
    await click("确认贡献并写入简历");
    await sees("个人作品 · " + title);
    await tab(3);
    await input("回答 1").fill("PRIVATE_ANSWER");
    if (i === 1 && status.llm) {
      await click("生成 AI 追问");
      await input("回答 4").waitFor({ timeout: 65000 });
      const question = await page.locator(".quiz h4").nth(3).innerText();
      assert.match(question, /超时|路由|降级|成本|网关|模型/);
      console.log("Local model", question);
    }
    await click("分享预览");
    await save("下载离线作品", "offline-" + i + ".html");
    await click("关闭");
    const file = resolve(".runtime/test/offline-" + i + ".html");
    const html = readFileSync(file, "utf8");
    for (const secret of [
      "INTERNAL_FIRM",
      "PRIVATE_SENTINEL",
      "PRIVATE_ANSWER",
      jd,
    ])
      assert.ok(!html.includes(secret), "unexpected private text " + secret);
    const rec = await browser.newPage({
      viewport: { width: 390, height: 844 },
      offline: true,
    });
    rec.setDefaultTimeout(5000);
    rec.on("pageerror", (e) => problems.push(e.message));
    await rec.goto(pathToFileURL(file).href);
    await run(i, rec);
    assert.ok(
      await rec.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
      "overflow " + title,
    );
    if (i === 1) {
      await rec.screenshot({
        path: "verification/portfolio-mobile.png",
        fullPage: true,
      });
    }
    await rec.close();
    if (i === 1) {
      await save("导出求职包", "pack.zip");
      const zip = await JSZip.loadAsync(readFileSync(".runtime/test/pack.zip"));
      assert.equal(Object.keys(zip.files).length, 5);
      for (const [file, t] of [
        ["01_定制简历.pdf", "pdf"],
        ["02_可编辑简历.docx", "docx"],
      ]) {
        const bytes = await zip.file(file).async("nodebuffer");
        writeFileSync(".runtime/test/cv." + t, bytes);
        const text =
          t === "pdf"
            ? execFileSync("./build/reader", ["pdf"], {
                input: bytes,
                encoding: "utf8",
              })
            : execFileSync(
                "/usr/bin/textutil",
                ["-convert", "txt", "-stdout", ".runtime/test/cv.docx"],
                { encoding: "utf8" },
              );
        assert.ok(
          text.includes(title) &&
            text.includes("模拟数据") &&
            text.includes("模型网关") &&
            !text.includes("PRIVATE_ANSWER"),
          text,
        );
      }
      assert.ok(
        (await zip.file("04_面试提纲_仅自己查看.md").async("string")).includes(
          "PRIVATE_ANSWER",
        ),
      );
      await input("助手指令").fill("标题改为策略实验台");
      await click("发送指令");
      await sees("策略实验台");
    }
    last = page.url();
    results.push({ title, first: start, desktop: true, offlineMobile: true });
    console.log("OK", title, snippet.slice(0, 15));
  }
  await page.reload();
  await page.locator(".stage").waitFor();
  await tab(3);
  assert.equal(await input("回答 1").inputValue(), "PRIVATE_ANSWER");
  await click("我的求职");
  assert.equal(await page.locator(".jobRow").count(), 8);
  await page.getByPlaceholder("搜索岗位、公司或作品").fill("策略实验台");
  assert.equal(await page.locator(".jobRow").count(), 1);
  await click("删除项目");
  await click("确认删除");
  await page.getByPlaceholder("搜索岗位、公司或作品").fill("");
  assert.equal(await page.locator(".jobRow").count(), 7);
  await click("工作台");
  for (const ext of ["docx", "pdf"]) {
    await click("经历库");
    await input("上传简历文件").setInputFiles(".runtime/test/cv." + ext);
    await page.waitForFunction(() =>
      document
        .querySelector('[aria-label="经历原文"]')
        .value.includes("路由模拟器"),
    );
    await click("关闭");
  }
  const art = await browser.newPage({ viewport: { width: 1000, height: 300 } });
  await art.setContent(
    '<body style="font:32px/1.8 PingFang SC;padding:28px;">AI 产品经理<br>负责模型网关路由策略，设计超时降级。</body>',
  );
  await art.screenshot({ path: ".runtime/test/jd.png" });
  await art.close();
  await input("上传岗位文件").setInputFiles(".runtime/test/jd.png");
  await page.waitForFunction(
    () =>
      document
        .querySelector('[aria-label="岗位 JD"]')
        .value.includes("模型网关"),
    null,
    { timeout: 38500 },
  );
  await input("岗位 JD").fill(
    "负责模型网关路由，设计延迟阈值 1.2 秒的降级策略。",
  );
  await click("生成求职方案");
  await tab(2);
  assert.equal(await input("切换阈值").inputValue(), "1200");
  await click("模拟主模型超时");
  await click("更换方案");
  await page.locator(".plan").nth(1).click();
  await click("确认切换");
  assert.ok(await input("本人贡献").isDisabled());
  await click("工作台");
  await input("岗位 JD").fill(
    "负责供应商月度预算预警，月调用量 80 万次，月预算 250 元。",
  );
  await click("生成求职方案");
  await tab(2);
  assert.equal(await input("月调用量").inputValue(), "80");
  assert.equal(await input("月度预算").inputValue(), "250");
  await sees("预算内，剩余 ¥10");
  assert.deepEqual(problems, []);
  console.log(
    "OK persistence, deletion, PDF, DOCX, OCR, privacy, offline controls",
  );
  writeFileSync(
    ".runtime/test/result.json",
    JSON.stringify({ status, results }, null, 2),
  );
} catch (e) {
  console.error(
    "State",
    await page
      .locator("body")
      .innerText()
      .then((s) => s.slice(-480)),
  );
  await page.screenshot({ path: ".runtime/test/error.png" });
  throw e;
} finally {
  await browser.close();
}
