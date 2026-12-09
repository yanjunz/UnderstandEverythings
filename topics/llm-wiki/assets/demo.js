"use strict";

(() => {
  const demo = document.getElementById("lw-demo");
  if (!demo) return;

  const get = (name) => document.getElementById(`lw-demo-${name}`);
  const lanes = Object.fromEntries(
    Array.from(demo.querySelectorAll("[data-wiki-path]"), (lane) => [lane.dataset.wikiPath, lane]),
  );
  const markers = Array.from(demo.querySelectorAll(".lw-demo-stages li"));
  const ingest = get("ingest");
  const publish = get("publish");
  const faq = get("faq");
  let step = 0;

  const unknown = "暂不能确认 8 月 31 日订单适用的天数。";
  const answered = "8 月 31 日的订单仍按 30 天。依据《补充说明》。";

  function makeFrames() {
    const ingested = ingest.checked;
    const published = publish.checked;
    const faqWritten = ingested && faq.checked;

    return [
      {
        title: "首次提问，两边都缺过渡依据",
        explanation: "旧手册和新公告给出了两个退款期，但都没说 9 月 1 日之前的订单怎样过渡。",
        karpathy: {
          source: "现有 Wiki",
          target: "问答 Agent",
          payload: "查到旧手册和新公告。",
          knowledge: "没有写明旧订单怎样过渡。",
          answer: unknown,
        },
        managed: {
          source: "当前只读 Wiki",
          target: "新问答会话",
          payload: "只读查到同样的两份资料。",
          knowledge: "没有写明旧订单怎样过渡。",
          answer: unknown,
        },
      },
      {
        title: "编辑交来补充说明",
        explanation: "新资料现在明确了过渡规则。接下来看谁能把它变成后续问答可用的知识。",
        karpathy: {
          source: "编辑",
          target: "原始资料",
          payload: "交来《补充说明》，等待摄入。",
          knowledge: "收到原件，现有 Wiki 还没整合它。",
          answer: unknown,
        },
        managed: {
          source: "编辑",
          target: "待构建资料",
          payload: "把同一份说明交给维护者。",
          knowledge: "新版待构建，问答仍可见旧版。",
          answer: unknown,
        },
      },
      {
        title: "选择让哪一边先更新",
        explanation: "勾选任意一边，再比较问答结果。补充说明已经收到，问答用的 Wiki 还要更新。",
        karpathy: {
          source: "读写 Agent",
          target: "Wiki 政策页",
          payload: ingested ? "按规则摄入说明，把依据写入政策页。" : "等待摄入《补充说明》。",
          knowledge: ingested ? "政策页已有带出处的过渡条款。" : "原件已收到，政策页还没更新。",
          answer: ingested ? "下一位读者已有依据可查。" : unknown,
          active: ingested,
        },
        managed: {
          source: "维护者",
          target: "读者挂载的 Wiki",
          payload: published ? "把补充纳入来源，另行构建并发布新版。" : "新版待单独构建和发布。",
          knowledge: published ? "新问答会话可挂载含补充的新版。" : "问答仍挂载只含旧手册和新公告的版本。",
          answer: published ? "下一位读者已有依据可查。" : unknown,
          active: published,
        },
      },
      {
        title: "开启新会话，再问同一个订单",
        explanation: "能否答出 30 天，取决于这次问答能读到哪份材料。答完是否另存 FAQ 则是下一项选择。",
        karpathy: {
          source: faqWritten ? "读写 Agent" : "Wiki 政策页",
          target: faqWritten ? "共享 FAQ" : "问答 Agent",
          payload: faqWritten ? "把本次答复连同出处写回 FAQ。"
            : ingested ? "从政策页读取已摄入的过渡条款。" : "读取原有政策页，仍缺旧订单的过渡条款。",
          knowledge: faqWritten ? "FAQ 已经单独留下，并引用补充说明。"
            : ingested ? "已摄入补充，可以作答并可选另存 FAQ。" : "这次问答仍读不到补充说明。",
          answer: ingested ? answered : unknown,
        },
        managed: {
          source: published ? "只读新版" : "只读旧版",
          target: "新问答会话",
          payload: "挂载版本，读取事实并带引用作答。",
          knowledge: "这次会话只读 Wiki，答复留在会话里。",
          answer: published ? answered : unknown,
        },
      },
      {
        title: "再下一位读者能复用什么？",
        explanation: "比较两栏留下的页面和只存在这次问答里的内容。想看另一种结果，可以回到「选择更新」。",
        karpathy: {
          source: faqWritten ? "FAQ · 有引用" : "Wiki 政策页",
          target: "后续问答",
          payload: faqWritten ? "复用 FAQ 的现成答复与来源。"
            : ingested ? "从政策页重新取证并作答。" : "原政策页仍缺旧订单的过渡条款。",
          knowledge: faqWritten ? "下一会话可以直接读取已保存的 FAQ。"
            : ingested ? "政策页有依据，需要重新组织答复。" : "过渡规则尚未摄入，后续问答仍无依据。",
          answer: ingested ? answered : unknown,
        },
        managed: {
          source: published ? "含补充的已发布 Wiki" : "原先发布的 Wiki",
          target: "后续只读会话",
          payload: "每题单独开会话，读取已挂载的 Wiki。",
          knowledge: published ? "可重新引用补充说明。本轮问答未改写 Wiki。"
            : "挂载内容仍未含补充说明，原结论保持不确定。",
          answer: published ? answered : unknown,
        },
      },
    ];
  }

  function replay() {
    for (const packet of demo.querySelectorAll(".motion-edge[data-direction] .motion-packet")) {
      packet.replaceWith(packet.cloneNode());
    }
  }

  function renderLane(lane, frame) {
    const fields = {
      "[data-actor-source]": frame.source,
      "[data-actor-target]": frame.target,
      "[data-payload]": frame.active === false ? frame.payload : `${frame.source} → ${frame.target} · ${frame.payload}`,
      "[data-knowledge]": frame.knowledge,
      "[data-answer]": frame.answer,
    };
    for (const [selector, value] of Object.entries(fields)) lane.querySelector(selector).textContent = value;
    const motion = frame.active === false ? { nodes: ["source"] } : { nodes: ["source", "target"], link: "transfer" };
    showFlowMotion(lane.querySelector(".motion-board"), motion);
  }

  function render() {
    const frame = makeFrames()[step];
    get("title").textContent = frame.title;
    get("explanation").textContent = frame.explanation;
    get("source-update").textContent = step === 0 ? "尚未收到过渡依据" : "9 月 1 日前的订单仍按 30 天";
    renderLane(lanes.karpathy, frame.karpathy);
    renderLane(lanes.managed, frame.managed);
    replay();
    get("ingest-choice").hidden = step !== 2;
    get("publish-choice").hidden = step !== 2;
    get("faq-choice").hidden = step !== 3 || !ingest.checked;
    get("replay").hidden = !demo.querySelector(".motion-edge[data-direction]");
    markers.forEach((marker, index) => {
      if (index === step) marker.setAttribute("aria-current", "step");
      else marker.removeAttribute("aria-current");
    });
    get("count").textContent = `第 ${step + 1} 步 · 共 ${markers.length} 步`;
    get("previous").disabled = step === 0;
    get("next").disabled = step === markers.length - 1;
  }

  function goTo(index) {
    step = index;
    render();
    get("title").focus();
  }

  ingest.addEventListener("change", () => {
    if (!ingest.checked) faq.checked = false;
    render();
  });
  publish.addEventListener("change", render);
  faq.addEventListener("change", render);
  get("next").addEventListener("click", () => goTo(step + 1));
  get("previous").addEventListener("click", () => goTo(step - 1));
  get("replay").addEventListener("click", replay);
  get("reset").addEventListener("click", () => {
    for (const choice of [ingest, publish, faq]) choice.checked = false;
    goTo(0);
  });

  render();
  get("fallback").hidden = true;
  demo.hidden = false;
})();
