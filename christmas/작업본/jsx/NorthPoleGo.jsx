function NorthPoleGo({
  item = "시제품",
}) {
  const TARGETS = ["나", "노엘", "도너", "홀리", "시나몬", "루프"];
  const OUTCOMES = [
    { max: 2, label: "대참사", text: "시제품이 폭주한다" },
    { max: 4, label: "부작용", text: "엉뚱한 효과가 난다" },
    { max: 8, label: "성공", text: "기대한 효과가 난다" },
    { max: 10, label: "대성공", text: "효과가 기대 이상이라 모두가 곤란해진다" },
  ];

  const [target, setTarget] = useState(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(null);

  const roll = () => {
    const r = Math.floor(Math.random() * 10) + 1;
    const o = OUTCOMES.find((x) => r <= x.max);
    return { r, ...o };
  };
  const head = () => (note.trim() ? [note.trim(), ""] : []);
  const goTag = `<NorthPoleGo item="${item}" />`;

  const tryIt = () => {
    if (!target || sent) return;
    const d = roll();
    setSent(d);
    const who =
      target === "나"
        ? "[OOC: 내가 직접 써 본다. 파트너가 옆에서 작동시키고 반응을 기록한다.]"
        : `[OOC: ${target}에게 써 본다. 짧은 장면으로, 이 응답과 다음 응답 안에 끝낸다. 나는 거의 보기만 한다.]`;
    sendMessage(
      [
        ...head(),
        `!체험: ${target} | ${item} | r${d.r}`,
        `[OOC: 체험 실행. 「${item}」을 투하 전에 먼저 써 본다. 대상: ${target}.]`,
        `[OOC: 판정은 이미 났다. ${d.r} = ${d.label}: ${d.text}. 다이스를 다시 굴리지 않는다.]`,
        who,
        `[OOC: 체험이 끝나는 응답 끝, 상태창 태그 바로 위에 ${goTag} 를 출력한다.]`,
      ].join("\n")
    );
  };

  const drop = () => {
    if (sent) return;
    const d = roll();
    setSent(d);
    sendMessage(
      [
        ...head(),
        `!투하: ${item} | r${d.r}`,
        `[OOC: 투하 실행. 「${item}」을 오늘 맡은 보고서의 대상에게 보낸다.]`,
        `[OOC: 판정은 이미 났다. ${d.r} = ${d.label}: ${d.text}. 현장에서도 이 결과대로 벌어진다. 다이스를 다시 굴리지 않는다.]`,
        `[OOC: 현장 모습은 본문에 몇 문장으로 짧게 쓴다. 이어서 응답 끝, 상태창 태그 바로 위에 <NorthPoleDoc type="투하 보고서" /> 로 현장에서 벌어진 개판을 사무적인 말투로 적은 보고서를 출력한다.]`,
      ].join("\n")
    );
  };

  return (
    <Card className="w-full max-w-md border-red-700/40 bg-zinc-950 text-zinc-100 text-xs">
      <CardHeader className="py-2.5 px-3 border-b border-zinc-800">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm">시제품 처리</CardTitle>
          <Badge variant="outline" className="text-[10px] border-red-600/60 text-red-300 truncate max-w-[60%]">
            {item}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-3 space-y-3">
        <div className="space-y-1">
          <div className="text-[10px] text-zinc-400">먼저 체험해 볼 대상</div>
          <div className="flex gap-1 flex-wrap">
            {TARGETS.map((t) => (
              <Button
                key={t}
                size="sm"
                variant={target === t ? "default" : "outline"}
                className="h-6 px-2 text-[11px]"
                disabled={!!sent}
                onClick={() => setTarget(t)}
              >
                {t}
              </Button>
            ))}
          </div>
        </div>

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={!!sent}
          rows={3}
          placeholder="같이 보낼 내 행동·대사 (비워 둬도 됨)"
          className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 resize-none"
        />

        <div className="flex gap-2">
          <Button className="flex-1 h-8 text-xs" variant="outline" disabled={!target || !!sent} onClick={tryIt}>
            {target ? `먼저 체험: ${target}` : "대상을 고르면 체험"}
          </Button>
          <Button className="flex-1 h-8 text-xs" disabled={!!sent} onClick={drop}>
            바로 투하
          </Button>
        </div>

        {sent && (
          <div className="text-center text-[11px] text-zinc-300 border border-zinc-800 rounded py-1.5">
            판정 {sent.r} · <span className="font-semibold text-red-300">{sent.label}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
