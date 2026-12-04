"use strict";

(() => {
  const demo = document.getElementById("ao-demo");
  if (!demo) return;

  const get = (name) => demo.querySelector(`#ao-demo-${name}`);
  const board = get("motion");
  const choices = get("choices");
  const buttons = Array.from(choices.querySelectorAll("button"));
  const timeline = Array.from(demo.querySelectorAll(".ao-demo-stages > li"));
  const session = "校刊 S-07";
  const approvalStep = 3;
  let step = 0;
  let choice = null;
  let replyQueued = false;

  function frames() {
    const approved = choice === "approve";
    const reply = approved ? "批准发送这份校刊清样" : "拒绝发送这份校刊清样";
    return [
      {
        time: "今晚",
        title: "先把明早的约定存好",
        source: ["设置任务的 Worker", "本例从定时已落盘开始"],
        target: ["定时存储", "保存一次性定时"],
        payload: "写入明早 09:00 的到期时间、清样链接和发送限制。",
        detail: "今晚的设置已经完成。定时存储保留何时检查、检查什么，以及发给印刷店前必须先取得确认的要求。",
        run: "本任务休眠",
        session: "校刊检查会话待建立",
        inbox: "空，明早的定时仍在定时存储",
        visible: "清样检查已安排在明早 09:00",
      },
      {
        time: "次日 09:00",
        title: "到期时间变成一条待处理事件",
        source: ["调度器", "发现一次性定时到期"],
        target: ["Inbox", "持久保存待处理事件"],
        payload: "加入「检查校刊」到期事件。",
        detail: "调度器先把到期事项放入 Inbox（收件箱），再让 Worker 有机会领取。这个校刊任务此时尚未开始调用模型。",
        run: "本任务休眠，等待领取",
        session: "校刊检查会话待建立",
        inbox: "待处理 · 09:00 检查校刊清样",
        visible: "仍显示已安排，检查尚未开始",
      },
      {
        time: "次日 09:00 · 领取后",
        title: "第一次执行醒来，读清样并检查",
        source: ["Inbox", "交付到期事件"],
        target: ["Worker · Run 1", "开展这一段检查工作"],
        payload: "领取事件，开始本次执行并读取清样链接。",
        detail: "Worker 领取到期事件，为检查开一个 Session（会话），用已授权的读取工具检查页序和页数。这个教学样例里，检查通过。",
        run: "活动中 · Run 1",
        active: true,
        session: `${session} · 本次检查的消息和工具调用`,
        inbox: "处理中 · 09:00 检查校刊清样",
        visible: "清样正在检查，尚未发送",
      },
      {
        time: "次日 09:02 · 等待审批",
        title: "保存待审批动作，这一轮结束",
        source: ["Worker · Run 1", "权限层暂缓对外发送"],
        target: ["Session 存储", "保留检查记录和待发调用"],
        payload: "保存已检查的清样、目标印刷店和待审批状态。",
        detail: replyQueued
          ? "这是第一轮结束时的状态。会话已保存，执行器可以去做别的事。本次审批答复已经进入时间线，可继续向后查看。"
          : "权限层先拦住待发调用。系统保存会话，Run 1 结束，界面展示审批卡。你可以选择批准或拒绝，再把答复放入收件箱。",
        run: "本任务休眠 · Run 1 已结束",
        session: `${session} · 已保存，发送待审批`,
        inbox: "到期事件已处理，等待用户答复",
        visible: "你看到清样已通过检查，并收到一张审批卡。印刷店尚未收到清样",
      },
      {
        time: "你答复审批时",
        title: "答复入箱，等待被下一次执行领取",
        source: ["校刊编辑（你）", reply],
        target: ["Inbox", "关联待审批的会话"],
        payload: "写入审批答复，附上 S-07 和待审批动作的标识。",
        detail: "答复本身是一条新事件。写入 Inbox 后，仍要由 Worker 领取并处理，才能知道是否真的发送。",
        run: "本任务休眠，等待领取答复",
        session: `${session} · 已保存，答复尚未应用`,
        inbox: `待处理 · ${reply}`,
        visible: `已提交答复「${approved ? "批准" : "拒绝"}」，发送结果待定`,
      },
      {
        time: "答复被领取",
        title: "第二次执行恢复同一份会话",
        source: ["Inbox", "交付审批答复"],
        target: ["Worker · Run 2", "恢复校刊 S-07"],
        payload: "带着审批答复，重新载入上次保存的待发动作。",
        detail: "Worker 启动新的 Run 2，从原 Session 载入清样、印刷店和暂缓的发送调用，再把你的答复交给权限层。",
        run: "活动中 · Run 2",
        active: true,
        session: `${session} · 已恢复检查记录和待发调用`,
        inbox: "处理中 · 审批答复",
        visible: "助手正在处理刚提交的答复",
      },
      {
        time: "第二次执行决定如何收尾",
        title: approved ? "批准生效，执行发送" : "拒绝生效，结束待发动作",
        source: ["Worker · Run 2", approved ? "核对批准对应的动作" : "按答复关闭待发动作"],
        target: approved ? ["模拟发送工具", "清样发往印刷店"] : ["Session 存储", "记录用户拒绝"],
        payload: approved ? "发出已批准的清样，工具返回成功。" : "记录拒绝结果，对外发送调用未执行。",
        detail: approved
          ? "权限层只放行这一次动作。本例设定发送工具返回成功，随后助手准备把结果告知你。"
          : "这项发送被拒绝。助手记录结果，准备向你汇报，清样仍留在编辑部。",
        run: "活动中 · Run 2",
        active: true,
        session: `${session} · 记录${approved ? "发送成功" : "用户拒绝"}`,
        inbox: "处理中 · 审批答复",
        visible: approved ? "工具已确认发送，助手将汇报结果" : "印刷店仍未收到清样，助手将汇报结果",
      },
      {
        time: "第二次执行结束",
        title: "结果由出站流程送达",
        source: ["Outbox · 出站流程", "保存并投递结果"],
        target: ["校刊编辑（你）", approved ? "收到已发送通知" : "收到未发送通知"],
        payload: approved ? "汇报清样已发给印刷店。" : "汇报已保留清样，未向印刷店发送。",
        detail: "Worker 保存本轮结果，标记审批答复已处理，并结束执行。发件箱的投递程序把结果送给你。这项任务再次休眠，直到下一条事件到达。",
        run: "本任务休眠 · Run 2 已结束",
        session: `${session} · 两次执行的记录都留在这里`,
        inbox: "审批答复已处理，本例无待处理事件",
        visible: approved ? "你收到「校刊清样已发给印刷店」" : "你收到「按你的决定，校刊清样未发送」",
      },
    ];
  }

  function replay() {
    const packet = board.querySelector(".motion-packet");
    packet.replaceWith(packet.cloneNode());
  }

  function render() {
    const frame = frames()[step];
    for (const key of ["time", "title", "detail", "run", "session", "inbox", "visible"]) {
      get(key).textContent = frame[key];
    }
    const [source, sourceDetail] = frame.source;
    const [target, targetDetail] = frame.target;
    get("source").textContent = source;
    get("source-detail").textContent = sourceDetail;
    get("target").textContent = target;
    get("target-detail").textContent = targetDetail;
    get("route").textContent = `${source} → ${target} · ${frame.payload}`;
    demo.toggleAttribute("data-running", Boolean(frame.active));
    showFlowMotion(board, { nodes: ["source", "target"], link: "transfer" });
    replay();

    choices.hidden = step !== approvalStep || replyQueued;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.value === choice));
    timeline.forEach((marker, index) => {
      if (index === step) marker.setAttribute("aria-current", "step");
      else marker.removeAttribute("aria-current");
    });
    get("count").textContent = `第 ${step + 1} 步 · 共 ${timeline.length} 步`;
    get("previous").disabled = step === 0;
    get("next").disabled = step === timeline.length - 1 || (step === approvalStep && !choice);
    get("next").textContent = step === approvalStep && !replyQueued ? "提交答复" : "下一步";
  }

  function goTo(index) {
    step = index;
    render();
    get("title").focus();
  }

  choices.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || replyQueued) return;
    choice = button.value;
    render();
  });
  get("next").addEventListener("click", () => {
    if (step === approvalStep) {
      if (!choice) return;
      replyQueued = true;
    }
    goTo(step + 1);
  });
  get("previous").addEventListener("click", () => goTo(step - 1));
  get("replay").addEventListener("click", replay);
  get("reset").addEventListener("click", () => {
    choice = null;
    replyQueued = false;
    goTo(0);
  });

  render();
  document.getElementById("ao-demo-fallback").hidden = true;
  demo.hidden = false;
})();
