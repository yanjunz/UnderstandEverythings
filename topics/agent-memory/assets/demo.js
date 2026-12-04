"use strict";

(() => {
  const demo = document.getElementById("am-demo");
  if (!demo) return;

  const get = (name) => document.getElementById(`am-demo-${name}`);
  const board = get("motion");
  const stages = Array.from(demo.querySelectorAll(".am-demo-stages li"));
  const oldNote = "宝可梦中心在东侧，月见山已经走完。";
  const correctedNote = "中心靠近西侧入口。还要从洞口进入，向东穿山。";
  const startingPoint = { nodes: ["west"] };
  const paths = {
    raw: [
      {
        title: "把错误判断留给了下一会话",
        detail: "从中心出来时，助手误把当前位置当成山的东侧。",
        action: "将「已经过山」写入笔记。",
        caption: "上一会话 → 记忆笔记 · 把西侧入口误写成东侧。",
        motion: startingPoint,
      },
      {
        title: "会话之间保留旧笔记",
        detail: "行动记录仍在。旧笔记延续了对地标方向的误判。",
        action: "原笔记原样传给下一会话。",
        caption: "旧笔记 → 下次可读的记忆 · 原样保留东侧判断。",
        motion: startingPoint,
      },
      {
        title: "下一会话按「已经过山」规划",
        detail: "助手读到旧笔记，仍以为已经到了可继续前往华蓝市的位置。",
        action: "打算去下一座城，跳过找西侧洞口。",
        caption: "旧笔记 → 下一会话 · 助手以为可以去下一座城。",
        motion: startingPoint,
      },
      {
        title: "跳下台阶，回到走过的路",
        detail: "它按原判断前进，跨过入口附近的单向台阶。",
        action: "落点是西侧旧路。",
        caption: "西侧入口附近 → 单向台阶 → 来时的路线。",
        motion: { nodes: ["west", "road"], link: "drop" },
      },
      {
        title: "该次实验未到华蓝市",
        detail: "Anthropic 报告称，助手三次落回旧路，最后折回深灰市。",
        action: "实验结束时仍未抵达华蓝市。",
        caption: "最后在西侧旧路折返，没走到东侧出口。",
        motion: { nodes: ["road"] },
      },
    ],
    dreaming: [
      {
        title: "从同一份有误的笔记开始",
        detail: "从中心出来时，助手误把当前位置当成山的东侧。",
        action: "此前的行动线索和旧笔记都留下了。",
        caption: "上一会话 → 记忆笔记 · 把西侧入口误写成东侧。",
        motion: startingPoint,
      },
      {
        title: "离线 dreaming 回查行动记录并改正",
        detail: "会话间的复盘任务把笔记与原会话交叉核查，找到地标方向的错误。",
        action: "把「中心在东侧」改成「中心靠近西侧入口」。",
        caption: "行动记录 → 复盘核查 → 更正笔记。",
        motion: startingPoint,
      },
      {
        title: "下一会话读到新的方向判断",
        detail: "助手用更正后的笔记确认还没穿山，眼前要找的是西侧入口。",
        action: "先找洞口，再往东穿山。",
        caption: "更正后的笔记 → 下一会话 · 助手决定先找西侧洞口。",
        motion: startingPoint,
      },
      {
        title: "回到洞口，继续穿山",
        detail: "它按更正后的地标返回入口，继续探索洞内路线。",
        action: "从西侧洞口进入月见山。",
        caption: "西侧入口 → 月见山洞内。",
        motion: { nodes: ["west", "cave"], link: "enter" },
      },
      {
        title: "该次实验最终抵达华蓝市",
        detail: "Anthropic 报告称，带回查的这次运行在累计第 1,935 次行动时抵达华蓝市。",
        action: "穿山后继续前往华蓝市。",
        caption: "月见山洞内 → 东侧出口 → 华蓝市。",
        motion: { nodes: ["cave", "east"], link: "exit" },
      },
    ],
  };

  let mode = demo.querySelector('input[name="am-demo-mode"]:checked').value;
  let step = 0;

  function replay() {
    const packet = board.querySelector(".motion-edge[data-direction] .motion-packet");
    if (packet) packet.replaceWith(packet.cloneNode());
  }

  function render() {
    const frame = paths[mode][step];
    for (const key of ["title", "detail", "caption", "action"]) get(key).textContent = frame[key];
    const corrected = mode === "dreaming" && step > 0;
    get("note-text").textContent = corrected ? correctedNote : oldNote;
    get("note-card").toggleAttribute("data-corrected", corrected);
    showFlowMotion(board, frame.motion);
    get("replay").hidden = !frame.motion.link;
    replay();

    stages.forEach((marker, index) => {
      if (index === step) marker.setAttribute("aria-current", "step");
      else marker.removeAttribute("aria-current");
    });
    get("count").textContent = `第 ${step + 1} 步 · 共 ${stages.length} 步`;
    get("previous").disabled = step === 0;
    get("next").disabled = step === stages.length - 1;
  }

  function goTo(index) {
    step = index;
    render();
    get("title").focus();
  }

  demo.querySelector(".am-demo-mode").addEventListener("change", (event) => {
    mode = event.target.value;
    render();
  });
  get("next").addEventListener("click", () => goTo(step + 1));
  get("previous").addEventListener("click", () => goTo(step - 1));
  get("reset").addEventListener("click", () => goTo(0));
  get("replay").addEventListener("click", replay);

  render();
  get("fallback").hidden = true;
  demo.hidden = false;
})();
