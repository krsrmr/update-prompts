function NorthPoleStory({
  name = "주세라",
  age = "35",
  job = "전직 마법소녀 · 손해보험 대리",
  lv = "95",
  at = "12/16 04:23 · 가평 글램핑장 카라반 3호",
  body = [
    "글|안녕하세요, 디제이님. 저는 십칠 년 전 서울 동북권을 지키고 만기 전역한 서른다섯 살 주세라입니다.",
    "증거|💬 메시지 캡처 — 사내 메신저 [12/09 11:52]|김태호: 오늘 구내식당 치즈돈까스임. 빨리 내려가세요.|주세라: 나의 공복까지 살피는 그대의 시선… ☆|김태호: 아뇨 시끄러워서요.",
    "글|보셨죠? 부끄러워서 괜히 틱틱대는 전형적인 츤데레의 화법!",
    "증거|📹 CCTV — 카라반 3호 거실|[02:17:04] 여성, 수면 상태에서 상체를 45도 일으킴.|[02:17:12] 맞은편 남성의 정강이를 양손으로 포획.",
  ],
}) {
  const level = Math.max(0, Math.min(100, parseInt(lv, 10) || 0));
  const items = (Array.isArray(body) ? body : String(body).split("\n"))
    .map((s) => String(s).trim())
    .filter(Boolean)
    .map((s) => {
      const parts = s.split("|");
      const kind = parts[0].trim();
      if (kind === "증거") return { kind: "proof", title: parts[1] || "", lines: parts.slice(2) };
      if (kind === "글") return { kind: "text", text: parts.slice(1).join(" ") };
      return { kind: "text", text: s };
    });

  const tone = (title) => {
    if (title.startsWith("💬")) return "border-sky-300 bg-sky-50";
    if (title.startsWith("📹")) return "border-zinc-400 bg-zinc-100";
    if (title.startsWith("🎙")) return "border-amber-300 bg-amber-50";
    if (title.startsWith("📞")) return "border-emerald-300 bg-emerald-50";
    return "border-stone-300 bg-stone-50";
  };

  const line = (text, k) => {
    const m = String(text).match(/^([^:：]{1,12})[:：]\s*(.*)$/);
    if (m && !/^\[/.test(text)) {
      return (
        <div key={k} className="leading-snug">
          <b className="text-stone-900">{m[1]}:</b> {m[2]}
        </div>
      );
    }
    return (
      <div key={k} className="leading-snug font-mono text-[11px]">
        {text}
      </div>
    );
  };

  return (
    <div className="w-full max-w-md mx-auto bg-[#f6f3ec] text-stone-800 text-xs shadow-md border border-stone-300">
      <div className="px-4 pt-3 pb-2 border-b border-dashed border-stone-400 space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[10px] text-stone-500">
          <span>📡 연애 곤란 레이더 · 자동 수집</span>
          <span>명부함 출력</span>
        </div>
        <div className="text-sm font-bold text-stone-900">
          {name} <span className="font-normal text-stone-600">({age}, {job})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-stone-500 shrink-0">곤란 지수</span>
          <div className="flex-1 h-2 bg-stone-300 rounded-sm overflow-hidden">
            <div className="h-full bg-red-600" style={{ width: `${level}%` }} />
          </div>
          <span className="font-mono text-[11px] font-bold text-red-700">{level}%</span>
        </div>
        <div className="font-mono text-[10px] text-stone-500">감지 {at}</div>
      </div>

      <div className="px-4 py-3 space-y-2.5">
        {items.map((it, i) =>
          it.kind === "text" ? (
            <p key={i} className="leading-relaxed text-[12.5px]">
              {it.text}
            </p>
          ) : (
            <div key={i} className={`border-l-4 rounded-r px-2.5 py-2 space-y-1 ${tone(it.title)}`}>
              <div className="text-[10px] font-semibold text-stone-600">{it.title}</div>
              {it.lines.map((l, k) => line(l, k))}
            </div>
          )
        )}
      </div>

      <div className="px-4 pb-2 pt-1 text-center font-mono text-[10px] text-stone-400 border-t border-dashed border-stone-400">
        ✂ ┄┄┄┄┄┄┄┄ 출력 끝 ┄┄┄┄┄┄┄┄
      </div>
    </div>
  );
}
