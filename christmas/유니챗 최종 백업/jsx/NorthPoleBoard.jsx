function NorthPoleBoard({
  date = "12/16",
  posts = [],
}) {
  const list = Array.isArray(posts) ? posts : [];

  return (
    <Card className="w-full max-w-md border-zinc-700 bg-zinc-950 text-zinc-100 text-xs">
      <CardHeader className="py-2 px-3 border-b border-zinc-800">
        <CardTitle className="text-xs flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-emerald-300">
            <FileText className="w-3.5 h-3.5" /> 노스폴 블라인드 (익명 게시판)
          </span>
          <span className="text-[10px] text-zinc-400">{date}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-2.5 space-y-2">
        {list.length === 0 && (
          <p className="text-[11px] text-zinc-500 text-center py-2">등록된 글이 없습니다.</p>
        )}
        {list.map((raw, i) => {
          const [nick = "익명", title = "", body = "", cnt = "0"] = String(raw).split("|");
          return (
            <div key={i} className="p-2 rounded bg-zinc-900/80 border border-zinc-800 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-zinc-100">{title}</span>
                <span className="flex items-center gap-0.5 text-[10px] text-emerald-400 shrink-0">
                  <MessageCircle className="w-3 h-3" /> {cnt}
                </span>
              </div>
              <p className="text-[11px] text-zinc-300 leading-snug">{body}</p>
              <div className="text-[10px] text-zinc-500">{nick}</div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
