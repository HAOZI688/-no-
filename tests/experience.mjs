import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import JSZip from "jszip";
const base = process.env.OFFERLAB_URL || "http://127.0.0.1:4868";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1360, height: 950 } });
page.setDefaultTimeout(8000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const jd = "负责多模型 API 网关，设计模型路由、超时降级和单次调用成本对比。";
const mixed =
  "负责多模型平台，优化模型路由与超时降级，制定供应商预算和月度计费预警。";
const route =
  "网关项目 ｜ 参与路由策略设计，排查请求超时，复盘重试造成的延迟。";
const money = "商业化产品 ｜ 负责计费规则与账单核对，设计供应商成本预警。";
const cinema = "创作工作台 ｜ 参与短剧分镜设计，优化视频素材的批量生成流程。";
const weak =
  "个人简介\n有团队协作能力。\n专业技能\n熟悉模型路由、预算和 API 网关。\n项目经历\n没有参与网关重试和路由设计。\n曾负责布置线下门店橱窗。";
const home = () => click("工作台");
const button = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => button(name).click();
const label = (s, p = page) => p.getByLabel(s, { exact: true });
const tab = (n) => page.locator(".tabs button").nth(n).click();
const path = ".runtime/comparison";
mkdirSync(path, { recursive: true });
async function prepare(cv, job = jd) {
  await home();
  await click("经历库");
  await label("姓名").fill("林知夏");
  await label("联系方式").fill("local_secret@example.invalid");
  await label("经历原文").fill(cv);
  await click("保存经历");
  await label("岗位 JD").fill(job);
  await label("目标公司").fill("PRIVATE_CO");
  await click("生成求职方案");
  await page.locator(".basis").waitFor();
}
async function shot(name) {
  await page.waitForTimeout(230);
  await page.screenshot({ path: path + "/" + name + ".png", fullPage: true });
}
async function download(title, file) {
  const dl = page.waitForEvent("download", { timeout: 16000 });
  await click(title);
  await (await dl).saveAs(path + "/" + file);
}
async function check(angle, kind) {
  await page.locator(".plan.picked").waitFor();
  const card = await page.locator(".plan.picked").innerText();
  assert.ok(card.includes(kind), card);
  assert.ok((await page.locator(".basis").innerText()).includes(angle), angle);
  await tab(2);
}
async function variant(cv, angle, control, expected, code) {
  await prepare(cv);
  await shot(code + "-basis");
  await check(angle, "模型路由模拟器");
  const lab = page.locator(".angleLab");
  await label(control).press("End");
  assert.ok((await lab.innerText()).includes(expected), await lab.innerText());
  await click("模拟主模型超时");
  await label("本人贡献").fill(
    "我对比了两条处理路径，解释了切换条件与方案局限。",
  );
  await click("确认贡献并写入简历");
  const paper = await page.locator(".paper").innerText();
  assert.ok(paper.includes(cv) && paper.includes(angle));
  await tab(3);
  const qs = await page.locator(".quiz h4").allInnerTexts();
  assert.ok(
    await page
      .locator(".interviewSource")
      .innerText()
      .then((t) => t.includes(cv)),
  );
  await click("分享预览");
  await download("下载离线作品", code + ".html");
  await click("关闭");
  await download("导出求职包", code + ".zip");
  const zip = await JSZip.loadAsync(readFileSync(path + "/" + code + ".zip"));
  const analysis = await zip.file("05_岗位分析_仅自己查看.md").async("string");
  assert.ok(analysis.includes("作品与经历的关系") && analysis.includes(cv));
  const notes = await zip.file("04_面试提纲_仅自己查看.md").async("string");
  assert.ok(notes.includes(cv) && notes.includes(qs[2].slice(3)));
  const doc = await JSZip.loadAsync(
    await zip.file("02_可编辑简历.docx").async("nodebuffer"),
  );
  const xml = await doc.file("word/document.xml").async("string");
  assert.ok(
    xml.includes(cv) && xml.includes(angle) && xml.includes("模拟数据"),
  );
  assert.ok(!xml.includes("PRIVATE_CO"));
  const content = readFileSync(path + "/" + code + ".html", "utf8");
  for (const txt of [cv, "PRIVATE_CO", "local_secret", jd])
    assert.ok(!content.includes(txt), "unexpected " + txt);
  const offline = await browser.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
  });
  offline.setDefaultTimeout(5000);
  await offline.goto(pathToFileURL(resolve(path + "/" + code + ".html")).href);
  await label(control, offline).press("End");
  assert.ok((await offline.locator(".outcome").innerText()).includes(expected));
  assert.ok(
    await offline.evaluate(
      () => innerWidth === document.documentElement.scrollWidth,
    ),
  );
  await offline.close();
  console.log("OK", code, control, expected, qs[2]);
  return qs;
}
try {
  await page.goto(base);
  const before = await page.evaluate(() => localStorage.getItem("ol:profile"));
  const [online] = await Promise.all([
    page.context().waitForEvent("page"),
    page.getByRole("link", { name: "对比三份简历" }).click(),
  ]);
  const offline = await browser.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
  });
  await offline.goto(pathToFileURL(resolve("dist/compare.html")).href);
  for (const p of [online, offline]) {
    p.setDefaultTimeout(6000);
    p.on("pageerror", (e) => errors.push(e.message));
    for (const [name, control, result] of [
      ["网关稳定性", "最多重试", "99.97%"],
      ["商业化计费", "高价通道占比", "¥500.00"],
      ["视频创作", "批次素材数", "78 份"],
    ]) {
      await p.getByRole("button", { name, exact: true }).click();
      await label(control, p).press("End");
      assert.ok(
        (await p.locator(".liveSample .outcome").innerText()).includes(result),
      );
    }
    await p.screenshot({
      path: path + (p === online ? "/desk.png" : "/mobile.png"),
      animations: "disabled",
      fullPage: true,
    });
    await p.getByRole("button", { name: "查看招聘方看到的作品" }).click();
    await p.getByRole("button", { name: "模拟主模型超时" }).click();
    await p.getByText("已降级至备用模型").waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    await p.close();
  }
  assert.equal(
    before,
    await page.evaluate(() => localStorage.getItem("ol:profile")),
  );
  console.log(
    "OK comparison page, standalone mobile HTML and original profile",
  );

  const a = await variant(
    route,
    "重试与恢复",
    "最多重试",
    "99.97%",
    "stability",
  );
  const b = await variant(
    money,
    "成本上限",
    "高价通道占比",
    "¥500.00",
    "billing",
  );
  const c = await variant(
    cinema,
    "批量返工",
    "批次素材数",
    "78 份",
    "creative",
  );
  assert.equal(new Set([a[0], b[0], c[0]]).size, 3);
  assert.equal(new Set([a[2], b[2], c[2]]).size, 3);
  for (const [cv, angle, control, expected] of [
    [
      "负责客服工单复核，优化咨询转人工流程。",
      "人工承接能力",
      "转交人工比例",
      "380 条",
    ],
    ["参与企业知识库问答评测和抽检。", "答案抽检", "每日抽检比例", "40.0 小时"],
    ["完成智能体审批权限设计。", "审批边界", "操作风险等级", "双人审批"],
    [
      "负责用户访谈，设计可用性测试。",
      "验证方案",
      "新方案完成任务人数",
      "+30 个百分点",
    ],
  ]) {
    await prepare(cv);
    await check(angle, "模型路由模拟器");
    await label(control).press("End");
    assert.ok((await page.locator(".outcome").innerText()).includes(expected));
    console.log("OK", angle, control, expected);
  }
  await prepare(route, mixed);
  await check("重试与恢复", "模型路由模拟器");
  await tab(1);
  await page
    .locator(".fact")
    .filter({ has: page.locator(".sourceBadge") })
    .locator("input[type=checkbox]")
    .uncheck();
  await tab(0);
  assert.match(await page.locator(".refreshBasis").innerText(), /模型预算/);
  await page.locator(".refreshBasis").click();
  assert.match(
    await page.locator(".plan.picked").innerText(),
    /供应商预算看板/,
  );
  assert.equal(
    await page.locator(".basis").getAttribute("data-mode"),
    "补强练习",
  );
  await prepare(money, mixed);
  await check("成本上限", "供应商预算看板");
  console.log("OK same mixed JD, different primary workflows");
  await prepare("工作经历\n示例甲公司\n" + money + "\n示例乙公司\n" + route);
  await label("助手指令").fill("突出重试");
  await click("发送指令");
  const work = await page.locator(".paper").innerText();
  const indexes = ["示例甲公司", money, "示例乙公司", route].map((s) =>
    work.indexOf(s),
  );
  assert.ok(
    indexes.every((x, i) => x >= 0 && (!i || indexes[i - 1] < x)),
    work,
  );
  console.log("OK preserve work history when emphasizing a keyword");
  await prepare(route + "\n" + money);
  await click("选择经历");
  await page
    .locator(".candidates>button")
    .filter({ hasText: "成本上限" })
    .click();
  await page.reload();
  await check("成本上限", "模型路由模拟器");
  await click("模拟主模型超时");
  await label("本人贡献").fill("我分析了备用通道的成本上限。");
  await click("确认贡献并写入简历");
  await tab(3);
  await label("回答 1").fill("原方案的面试回答");
  await tab(0);
  await click("选择经历");
  page.once("dialog", (dialog) => dialog.dismiss());
  await click("不引用经历，单独练习");
  assert.equal(
    await page.locator(".basis").getAttribute("data-mode"),
    "跨场景练习",
  );
  await click("选择经历");
  page.once("dialog", (dialog) => dialog.accept());
  await click("不引用经历，单独练习");
  await tab(3);
  assert.equal(await label("回答 1").inputValue(), "");
  await tab(1);
  assert.ok(!(await page.locator(".paper").innerText()).includes("个人作品"));
  await tab(2);
  assert.equal(await label("本人贡献").inputValue(), "");
  assert.ok(await label("本人贡献").isDisabled());
  assert.equal(await page.locator(".angleLab").count(), 0);
  await tab(0);
  await click("选择经历");
  await page
    .locator(".candidates>button")
    .filter({ hasText: "重试与恢复" })
    .click();
  await tab(1);
  await page
    .locator(".fact")
    .filter({ has: page.locator(".sourceBadge") })
    .locator("input[type=checkbox]")
    .uncheck();
  await tab(0);
  assert.equal(
    await page.locator(".basis").getAttribute("data-mode"),
    "补强练习",
  );
  assert.ok(!(await page.locator(".basis").innerText()).includes(route));
  console.log("OK pin, reload, cancel, opt-out, exclude");
  for (const cv of [
    weak,
    "个人作品 · 模型路由模拟器\n我设计了模型路由和重试流程。\n使用模拟数据，AI 辅助制作。",
    "技能清单\n熟悉路由策略和重试机制",
    "有意向参与网关路由设计，尚未做过相关工作。",
    "教育背景\n参加模型网关重试课程设计。",
    "经历\n未参与超时重试，未负责模型网关。",
    "工作经历\n尚未开发 API 网关。未设计重试流程。",
  ]) {
    await prepare(cv);
    assert.equal(
      await page.locator(".basis").getAttribute("data-mode"),
      "补强练习",
      cv,
    );
    await tab(2);
    assert.equal(await page.locator(".angleLab").count(), 0);
  }
  await prepare(money);
  await tab(1);
  await label("编辑经历 0").fill(route);
  await tab(0);
  assert.ok((await page.locator(".basis").innerText()).includes(money));
  assert.ok(!(await page.locator(".basis").innerText()).includes(route));
  console.log("OK edits do not manufacture source evidence");
  await prepare(route);
  // V1 fixtures contain no basis field. Reading them must not change confirmed text.
  await page.evaluate(() => {
    let arr = JSON.parse(localStorage.getItem("ol:jobs"));
    delete arr[0].basisId;
    arr[0].verified = true;
    arr[0].confirmed = true;
    arr[0].contribution = "已保存的历史作品";
    localStorage.setItem("ol:jobs", JSON.stringify(arr));
  });
  await page.reload();
  assert.equal(
    await page.locator(".basis").getAttribute("data-mode"),
    "原版方案",
  );
  await tab(1);
  assert.ok(
    (await page.locator(".paper").innerText()).includes("已保存的历史作品"),
  );
  console.log("OK no evidence/negation/education/skills, V1 readback");
  assert.deepEqual(errors, []);
  writeFileSync(
    path + "/verified.json",
    JSON.stringify(
      { jd, profiles: [route, money, cinema], questions: [a, b, c] },
      null,
      2,
    ),
  );
} catch (err) {
  console.error((await page.locator("body").innerText()).slice(0, 700));
  throw err;
} finally {
  await browser.close();
}
