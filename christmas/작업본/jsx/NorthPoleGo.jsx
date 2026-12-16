function NorthPoleGo({
  item = "시제품",
  ptn = "",
}) {
  const NPCS = [
    { id: "noel", name: "노엘" },
    { id: "don", name: "도너" },
    { id: "holly", name: "홀리" },
    { id: "cin", name: "시나몬" },
    { id: "rup", name: "루프" },
  ];
  const josa = (w, a, b) => {
    const c = w.charCodeAt(w.length - 1) - 0xac00;
    return c >= 0 && c % 28 !== 0 ? a : b;
  };
  const partner = NPCS.find((n) => n.id === ptn) || null;
  const ME = "나";

  const [op, setOp] = useState(null);
  const [target, setTarget] = useState(null);
  const [tmode, setTmode] = useState(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  const itemObj = `「${item}」${josa(item, "을", "를")}`;
  const subj = (w) => (w === ME ? "내가" : w + josa(w, "이", "가"));
  const toWhom = (w) => (w === ME ? "나에게" : w + "에게");

  const sentence =
    !op || !target
      ? "누가, 누구에게 써 볼지 고르세요"
      : op === target
      ? `${subj(op)} ${itemObj} 직접 써 본다`
      : `${subj(op)} ${toWhom(target)} ${itemObj} 써 본다`;

  const watching = op && op !== ME && target !== ME;
  const head = () => (note.trim() ? [note.trim(), ""] : []);
  const goTag = `<NorthPoleGo item="${item}" ptn="${ptn}" />`;

  const tryIt = () => {
    if (!op || !target || sent) return;
    setSent(true);
    sendMessage(
      [
        ...head(),
        `!체험: ${op} → ${target} | ${item}`,
        `[OOC: 체험 실행. 투하 전에 먼저 써 본다. ${sentence}.]`,
        "[OOC: 판정은 test 다이스 결과를 따른다.]",
        watching
          ? "[OOC: 나는 옆에서 거의 보기만 한다. 짧은 장면으로, 이 응답과 다음 응답 안에 끝낸다.]"
          : "[OOC: 짧은 장면으로, 이 응답과 다음 응답 안에 끝낸다.]",
        `[OOC: 체험이 끝나는 응답 끝, 상태창 태그 바로 위에 ${goTag} 를 출력한다.]`,
      ].join("\n")
    );
  };

  const drop = () => {
    if (sent) return;
    setSent(true);
    sendMessage(
      [
        ...head(),
        `!투하: ${item}`,
        `[OOC: 투하 실행. ${itemObj} 오늘 맡은 보고서의 대상에게 보낸다.]`,
        "[OOC: 판정은 test 다이스 결과를 따른다. 현장에서도 그 결과대로 벌어진다.]",
        `[OOC: 현장 모습은 본문에 몇 문장으로 짧게 쓴다. 이어서 응답 끝, 상태창 태그 바로 위에 현장에서 벌어진 개판을 사무적인 말투로 적은 보고서를 출력한다: <NorthPoleDoc type="투하 보고서" title="(건 제목)" author="(담당 이름)" date="(오늘 MM/DD)" body="(줄바꿈 없는 한 줄)" comments={["이름|코멘트", ...]} stamp="(짧은 도장 문구)" />]`,
      ].join("\n")
    );
  };

  const people = [ME, ...NPCS.map((n) => n.name)];
  const others = NPCS.map((n) => n.name);
  const rollTarget = () => {
    if (sent) return;
    setTmode("random");
    setTarget(people[Math.floor(Math.random() * people.length)]);
  };
  const operators = partner ? [ME, partner.name, ...others.filter((w) => w !== partner.name)] : [ME, ...others];

  const [route, setRoute] = useState(null);
  const ready = route === "drop" || (route === "try" && op && target);
  const go = () => (route === "drop" ? drop() : tryIt());
  const dropLine = `${itemObj} 오늘 맡은 보고서의 대상에게 바로 보낸다`;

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
        <div className="grid grid-cols-2 gap-2">
          <Button
            className="h-9 text-xs"
            variant={route === "drop" ? "default" : "outline"}
            disabled={sent}
            onClick={() => setRoute("drop")}
          >
            바로 투하
          </Button>
          <Button
            className="h-9 text-xs"
            variant={route === "try" ? "default" : "outline"}
            disabled={sent}
            onClick={() => setRoute("try")}
          >
            체험 후 투하
          </Button>
        </div>

        {route === "try" && (
          <div className="space-y-3 rounded border border-zinc-800 bg-zinc-900/50 p-2.5">
            <div className="space-y-1">
              <div className="text-[10px] text-zinc-500">작동시키는 사람</div>
              <div className="flex gap-1 flex-wrap">
                {operators.map((w) => (
                  <Button
                    key={w}
                    size="sm"
                    variant={op === w ? "default" : "outline"}
                    className="h-6 px-2 text-[11px]"
                    disabled={sent}
                    onClick={() => setOp(w)}
                  >
                    {w}
                    {partner && w === partner.name ? " (담당)" : ""}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] text-zinc-500">써 볼 대상</div>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant={tmode === "me" ? "default" : "outline"}
                  className="h-6 px-2 text-[11px] flex-1"
                  disabled={sent}
                  onClick={() => {
                    setTmode("me");
                    setTarget(ME);
                  }}
                >
                  나
                </Button>
                <Button
                  size="sm"
                  variant={tmode === "pick" ? "default" : "outline"}
                  className="h-6 px-2 text-[11px] flex-1"
                  disabled={sent}
                  onClick={() => {
                    setTmode("pick");
                    setTarget(null);
                  }}
                >
                  고르기
                </Button>
                <Button
                  size="sm"
                  variant={tmode === "random" ? "default" : "outline"}
                  className="h-6 px-2 text-[11px] flex-1"
                  disabled={sent || tmode === "random"}
                  onClick={rollTarget}
                >
                  {tmode === "random" ? `🎲 ${target}` : "🎲 랜덤"}
                </Button>
              </div>
              {tmode === "pick" && (
                <div className="flex gap-1 flex-wrap pt-1">
                  {others.map((w) => (
                    <Button
                      key={w}
                      size="sm"
                      variant={target === w ? "default" : "outline"}
                      className="h-6 px-2 text-[11px]"
                      disabled={sent}
                      onClick={() => setTarget(w)}
                    >
                      {w}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {route && (
          <div className="space-y-3">
            <div className="text-center text-[11px] text-red-200 bg-red-950/30 border border-red-900/50 rounded py-1.5 px-2">
              {route === "drop" ? dropLine : sentence}
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={sent}
              rows={3}
              placeholder="같이 보낼 내 행동·대사 (비워 둬도 됨)"
              className="w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 resize-none"
            />
            <Button className="w-full h-8 text-xs" disabled={!ready || sent} onClick={go}>
              {route === "drop" ? "투하" : "체험 시작"}
            </Button>
          </div>
        )}
        {sent && <div className="text-center text-[10px] text-zinc-500">전송됨</div>}
      </CardContent>
    </Card>
  );
}
