"use strict";

(() => {
  const demo = document.getElementById("proactive-demo");
  if (!demo) return;

  const update = { id: "review-42", revision: "v3" };
  const eventKey = `calendar:${update.id}@${update.revision}`;
  const overlapTime = "14:00–14:30";
  const laterTime = "15:00–15:30";
  const scenarios = {
    meeting: {
      item: "我组织的设计讨论",
      time: overlapTime,
      permission: "可读自己的日历并发私人提醒。给参与者发改期邀请须逐次确认。",
      assessment: "两场会议重叠。示例假设我是设计讨论的组织者，并且参与者在 15:00 都有空。",
      proposal: "提议把设计讨论移到周二 15:00–15:30。参会者会收到改期邀请。",
    },
    clear: {
      item: "我组织的设计讨论",
      time: laterTime,
      permission: "可读自己的日历并发私人提醒。给参与者发改期邀请须逐次确认。",
      assessment: "项目评审 14:30 结束，设计讨论 15:00 才开始。当前规则只提醒时间冲突。",
      proposal: "当前安排已满足偏好，无需通知或改期。",
      outcome: "skipped",
    },
    quiet: {
      item: "我组织的设计讨论",
      time: overlapTime,
      permission: "可读自己的日历。组织者允许把非紧急提醒延到专注结束。给参与者发改期邀请仍须逐次确认。",
      assessment: "两场会议仍然撞期，但离开会还有一天，组织者正在专注，偏好允许晚点再处理。",
      proposal: "先保持安静，登记专注结束后重新核对日程的待办。",
      outcome: "deferred",
    },
    focus: {
      item: "我的可移动专注时段",
      time: overlapTime,
      permission: "可读自己的日历。已授权在当天移动自己标记为可移动的专注时段，保留原时长。",
      assessment: "项目评审与专注时段重叠。这个时段只属于自己、允许移动，示例中的 15:00 也有空。",
      proposal: "将专注时段移到周二 15:00–15:30。已保存的授权覆盖本次移动。",
      outcome: "delegated",
    },
  };

  const outcomes = {
    approved: {
      request: "发起改期写入",
      requestDetail: "AI 按确认发出调用，请求修改设计讨论并通知参与者。日历的写入结果仍待回执。",
      requestMessage: "AI → 日历 · 请求把设计讨论改到 15:00 并发送改期邀请",
      title: "日历返回成功，改期已发出",
      description: "AI 按这次确认更新设计讨论，模拟日历返回成功并向参与者发出改期邀请。项目评审保持在 14:00。",
      message: "日历 → AI · 返回改期成功",
      calendarWrites: 1, reminders: 0, invitations: 1,
    },
    declined: {
      request: "请求写入私人提醒",
      requestDetail: "AI 请求保存仅自己可见的冲突提醒，仍需检查回执。",
      requestMessage: "AI → 日历 · 请求写入私人提醒",
      title: "只写入私人提醒",
      description: "你选择不改期。AI 按已有偏好写入一条仅自己可见的冲突提醒，原安排保留。",
      message: "日历 → AI · 私人提醒写入成功",
      calendarWrites: 0, reminders: 1, invitations: 0,
    },
    skipped: {
      request: "记录这次无需处理",
      requestDetail: "AI 准备记下处理状态。没有冲突，无需向日历发写入请求。",
      requestMessage: "AI · 只记录无需动作",
      title: "记为已处理，无需写入",
      description: "AI 记录本次评估结果，避免同一更新再触发处理。日历和对外通知计数均为零。",
      message: "AI · 记录本轮无需动作",
      calendarWrites: 0, reminders: 0, invitations: 0,
    },
    deferred: {
      request: "准备登记一项待复查",
      requestDetail: "AI 只向模拟处理记录登记复查。本次无需通知组织者或向日历发出写入。",
      requestMessage: "AI · 准备登记专注结束后重新核查",
      title: "保持安静，待复查已登记",
      description: "本轮只登记一项模拟待办。如果专注结束，系统应读取当时的日程，再判断冲突是否仍值得提醒。",
      message: "AI · 确认待复查已登记，通知和日历写入均为零",
      calendarWrites: 0, reminders: 0, invitations: 0, followups: 1,
    },
    delegated: {
      request: "发起专注时段写入",
      requestDetail: "AI 按已保存的委托权限发出调用，请求只修改自己的专注时段。",
      requestMessage: "AI → 日历 · 请求把可移动专注时段改到 15:00",
      title: "日历返回成功，专注时段已移动",
      description: "AI 在已有委托权限内写入新时间。模拟日历回执确认只改了自己的专注时段，参与者没有收到邀请。",
      message: "日历 → AI · 返回专注时段移动成功",
      calendarWrites: 1, reminders: 0, invitations: 0,
    },
  };

  demo.innerHTML = `
    <div class="pa-demo-controls">
      <label for="pa-demo-scenario">模拟场景</label>
      <select id="pa-demo-scenario">
        <option value="meeting">两场会议冲突</option>
        <option value="clear">会议时间错开</option>
        <option value="quiet">两场冲突 · 此刻不打扰</option>
        <option value="focus">与可移动专注时段冲突</option>
      </select>
      <button type="button" id="pa-demo-restart">重置本次模拟</button>
    </div>
    <ol class="pa-demo-steps" aria-label="演示步骤">
      <li>接收事件</li><li>读取权限</li><li>判断冲突</li><li>检查确认</li><li>发起处理</li><li>核对回执</li><li>去重</li>
    </ol>
    <div class="motion-board" id="pa-demo-motion">
      <div class="motion-lane">
        <div class="motion-node" data-flow-node="calendar"><strong>模拟日历</strong><span>事件、读写与回执</span></div>
        <div class="motion-edge" data-flow-link="calendar" aria-hidden="true"><span class="motion-packet"></span></div>
        <div class="motion-node" data-flow-node="agent"><strong>主动式 AI</strong><span>评估、分流与去重</span></div>
        <div class="motion-edge" data-flow-link="user" aria-hidden="true"><span class="motion-packet"></span></div>
        <div class="motion-node" data-flow-node="user"><strong>组织者</strong><span>偏好、授权与确认</span></div>
      </div>
      <p class="motion-caption" id="pa-demo-caption" role="status"></p>
    </div>
    <div class="pa-demo-main">
      <div class="pa-demo-explanation">
        <h3 id="pa-demo-title" tabindex="-1"></h3>
        <p id="pa-demo-description"></p>
        <div id="pa-demo-approval" class="pa-demo-actions" hidden>
          <button type="button" id="pa-demo-allow" value="approved" aria-pressed="false">同意这次改期</button>
          <button type="button" id="pa-demo-decline" value="declined" aria-pressed="false">不改期，只提醒我</button>
        </div>
        <button type="button" id="pa-demo-replay" hidden>重放同一更新</button>
      </div>
      <aside class="pa-demo-calendar" aria-labelledby="pa-demo-calendar-title">
        <h4 id="pa-demo-calendar-title">周二模拟日历</h4>
        <dl>
          <div><dt>项目评审</dt><dd>14:00–14:30</dd></div>
          <div><dt id="pa-demo-item"></dt><dd id="pa-demo-time"></dd></div>
        </dl>
        <h4>本轮累计效果</h4>
        <dl>
          <div><dt>排期变更</dt><dd id="pa-demo-calendar-writes">0</dd></div>
          <div><dt>私人提醒</dt><dd id="pa-demo-reminders">0</dd></div>
          <div><dt>对外改期邀请</dt><dd id="pa-demo-invitations">0</dd></div>
          <div id="pa-demo-followup-row" hidden><dt>待复查记录</dt><dd id="pa-demo-followups">0</dd></div>
        </dl>
      </aside>
    </div>
    <div class="pa-demo-footer">
      <p>返回上一步仅回看，已发出的请求与处理结果都会保留。</p>
      <div class="pa-demo-actions">
        <button type="button" id="pa-demo-previous">上一步</button>
        <button type="button" id="pa-demo-next">下一步</button>
      </div>
    </div>
  `;

  const get = (id) => demo.querySelector(`#pa-demo-${id}`);
  const buttons = ["allow", "decline"].map(get);
  const checkpoints = Array.from(demo.querySelectorAll(".pa-demo-steps li"));
  const ledger = new Map();
  let caseId = "meeting";
  let stage = 0;
  let decision = null;
  let request = null;
  let replayed = false;

  function selectedOutcome() {
    return outcomes[scenarios[caseId].outcome ?? decision];
  }

  function execute() {
    if (ledger.has(eventKey)) return false;
    ledger.set(eventKey, request);
    return true;
  }

  function frames(scenario, result) {
    const hasApproval = caseId === "meeting";
    const awaitingDecision = hasApproval && decision === null;
    const fromCalendar = { nodes: ["calendar", "agent"], link: "calendar" };
    const fromUser = { nodes: ["user", "agent"], link: "user", direction: "backward" };
    const toUser = { nodes: ["agent", "user"], link: "user" };
    const evaluating = { nodes: ["agent"] };
    const usesCalendar = request?.calendarWrites || request?.reminders;
    const decisionDetails = {
      approved: "你同意把设计讨论移到 15:00。本次确认允许发起调用，是否改期成功还要看日历回执。",
      declined: "你拒绝改期。模拟系统按偏好只准备私人提醒。下一步才会执行。",
    };
    const permissionDetail = request
      ? `本轮已发出的处理是「${request.request}」。回看会保留原决定和请求。`
      : decisionDetails[decision] ?? "同意只给这次改期授权。你也可以保留原时间，让系统写一条私人提醒。下一步才执行选中的动作。";

    return [
      {
        title: "更新推送唤醒处理流程",
        detail: "日历提示有安排变化，助手开始同步。这条信号只意味着日历变了，具体改了哪场、改到几点要在下一步读取。",
        caption: "日历 → AI · 发出有变更的信号",
        motion: fromCalendar,
      },
      {
        title: "读取偏好和授权",
        detail: `助手同步得到项目评审 ${update.id} 的新版本 ${update.revision}，时间改到周二 ${overlapTime}。示例偏好是发现冲突时提醒。${scenario.permission}`,
        caption: "AI → 日历与偏好 · 读取可见的排期和已保存的授权",
        motion: { ...fromCalendar, direction: "backward" },
      },
      {
        title: "判断冲突，选出处理分支",
        detail: `${scenario.assessment} ${scenario.proposal}`,
        caption: "AI · 比较两个时段，按授权范围选择动作",
        motion: evaluating,
      },
      {
        title: awaitingDecision ? "等待你确认是否改期" : hasApproval ? "已记录你的决定" : "核对动作是否需要确认",
        detail: hasApproval ? permissionDetail : `${scenario.proposal} 当前动作无需逐次确认。`,
        caption: awaitingDecision ? "AI → 组织者 · 提出改期建议并等待确认"
          : hasApproval ? "组织者 → AI · 回传本次决定" : "AI · 核对已有授权和本轮处理范围",
        motion: awaitingDecision ? toUser : hasApproval ? fromUser : evaluating,
      },
      {
        title: request?.request,
        detail: result ? "这是本轮已经发出的请求。回看这一步会保留已收到的回执。" : request?.requestDetail,
        caption: request?.requestMessage,
        motion: usesCalendar ? { ...fromCalendar, direction: "backward" } : evaluating,
      },
      {
        title: result?.title,
        detail: result?.description,
        caption: result?.message,
        motion: usesCalendar ? fromCalendar : evaluating,
      },
      {
        title: replayed ? "重复更新已拦截" : "同一更新再到达",
        detail: replayed
          ? `找到已处理记录 ${eventKey}，原结果保留，计数没有增加。如果项目评审以后真有改动，例如收到 v4，则按新版本重新评估。`
          : `一些事件源会把同一更新投递多次。重放 ${eventKey}，观察日历写入和提醒计数是否改变。`,
        caption: replayed ? "日历 → AI · 找到已处理记录，跳过重复效果" : "AI · 保留这次变更的处理结果",
        motion: replayed ? fromCalendar : evaluating,
      },
    ];
  }

  function render() {
    const scenario = scenarios[caseId];
    const result = ledger.get(eventKey);
    const frame = frames(scenario, result)[stage];
    get("title").textContent = frame.title;
    get("description").textContent = frame.detail;
    get("caption").textContent = frame.caption;
    showFlowMotion(get("motion"), frame.motion);
    checkpoints.forEach((checkpoint, index) => {
      if (index === stage) checkpoint.setAttribute("aria-current", "step");
      else checkpoint.removeAttribute("aria-current");
    });

    const requiresDecision = stage === 3 && caseId === "meeting";
    get("approval").hidden = !requiresDecision || Boolean(request);
    buttons[0].setAttribute("aria-pressed", String(decision === "approved"));
    buttons[1].setAttribute("aria-pressed", String(decision === "declined"));
    get("previous").disabled = stage === 0;
    get("next").disabled = stage === checkpoints.length - 1 || (requiresDecision && !decision);
    get("next").textContent = stage === 3 && !request ? "发起模拟处理" : "下一步";
    get("replay").hidden = stage !== checkpoints.length - 1;
    get("item").textContent = scenario.item;
    get("time").textContent = result?.calendarWrites ? laterTime : scenario.time;
    get("calendar-writes").textContent = result?.calendarWrites ?? 0;
    get("reminders").textContent = result?.reminders ?? 0;
    get("invitations").textContent = result?.invitations ?? 0;
    get("followup-row").hidden = caseId !== "quiet";
    get("followups").textContent = result?.followups ?? 0;
  }

  function reset() {
    stage = 0;
    decision = null;
    request = null;
    replayed = false;
    ledger.clear();
    render();
  }

  get("scenario").addEventListener("change", (event) => {
    caseId = event.target.value;
    reset();
  });
  get("restart").addEventListener("click", reset);
  get("approval").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (request || !button) return;
    decision = button.value;
    render();
  });
  get("previous").addEventListener("click", () => {
    stage -= 1;
    render();
    get("title").focus();
  });
  get("next").addEventListener("click", () => {
    stage += 1;
    if (stage === 4) request ??= selectedOutcome();
    if (stage === 5) execute();
    render();
    get("title").focus();
  });
  get("replay").addEventListener("click", () => {
    replayed = !execute();
    render();
    const packet = get("motion").querySelector('[data-flow-link="calendar"] .motion-packet');
    packet.replaceWith(packet.cloneNode());
  });

  demo.hidden = false;
  render();
})();
