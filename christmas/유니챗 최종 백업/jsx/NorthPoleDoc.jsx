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
      </CardContent>
    </Card>
  );
}
