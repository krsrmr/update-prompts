function NorthPoleDoc({
  type = "실험 보고서",
  title = "문서 제목",
  author = "시나몬",
  date = "12/16",
  body = "",
  comments = [],
  stamp = "결재 완료",
}) {
  const commentList = Array.isArray(comments) ? comments : [];
  const isDrop = type === "투하 보고서";
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const confirm = () => {
    if (sent) return;
    setSent(true);
    const head = note.trim() ? [note.trim(), ""] : [];
    sendMessage(
      [
        ...head,
        `!보고서 확인: ${title}`,
        "[OOC: 투하 보고서 확인 실행. 상태창 coin +1, ok +1.]",
        "[OOC: 이어서 사내 후폭풍. 현장의 엉망이 사무실 위기로 번지기 시작한다(감사, 시말서, 소문 등). 이 건의 담당이 가장 깊게 엮인다. 후폭풍이 마무리되는 응답에서 상태창 ptn을 비운다.]",
      ].join("\n")
    );
  };

  return (
    <Card className="w-full max-w-md border-stone-600/60 bg-stone-950 text-stone-100 text-xs">
      <CardHeader className="py-2.5 px-3 border-b border-stone-800">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Badge variant="outline" className="text-[10px] border-amber-600/60 text-amber-300 mb-1">
              주식회사 노스폴 · {type}
            </Badge>
            <CardTitle className="text-sm">{title}</CardTitle>
          </div>
          <div className="border-2 border-red-600/80 text-red-400 px-1.5 py-0.5 rounded text-[10px] font-bold rotate-[-6deg] shrink-0">
            {stamp}
          </div>
        </div>
        <div className="flex gap-3 text-[10px] text-stone-400 pt-1">
          <span>작성자: {author}</span>
          <span>작성일: {date}</span>
        </div>
      </CardHeader>
      <CardContent className="p-3 space-y-2.5">
        <p className="whitespace-pre-line leading-relaxed text-stone-200 bg-stone-900/70 p-2.5 rounded">
          {body}
        </p>
        {commentList.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] text-stone-400 font-semibold flex items-center gap-1">
              <CheckCircle className="w-3 h-3" /> 결재·평가 코멘트
            </div>
            {commentList.map((raw, i) => {
              const [name = "결재자", text = ""] = String(raw).split("|");
              return (
                <div key={i} className="bg-stone-900/50 border-l-2 border-amber-600/60 pl-2 py-1 text-[11px]">
                  <b className="text-amber-300 mr-1.5">{name}</b>
                  <span className="text-stone-300">{text}</span>
                </div>
              );
            })}
          </div>
        )}
        {isDrop && (
          <div className="space-y-2 pt-1">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={sent}
              rows={2}
              placeholder="같이 보낼 내 행동·대사 (비워 둬도 됨)"
              className="w-full rounded border border-stone-700 bg-stone-900 px-2 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 resize-none"
            />
            <Button className="w-full h-8 text-xs" disabled={sent} onClick={confirm}>
              {sent ? "확인 완료 · 코인 +1" : "보고서 확인 (코인 +1)"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
