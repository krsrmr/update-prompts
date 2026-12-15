function NorthPoleMsg({
  teamRoom = "부서 단체방",
  teamMsgs = [],
  dmRoom = "",
  dmMsgs = [],
  draft = "",
  draftTo = "",
}) {
  const ROOMS = ["부서 단체방", "전사 공지방", "노엘", "도너", "홀리", "시나몬", "루프"];
  const tList = Array.isArray(teamMsgs) ? teamMsgs : [];
  const dList = Array.isArray(dmMsgs) ? dmMsgs : [];
  const defaultTab = dList.length > 0 && tList.length === 0 ? "dm" : "team";

  const [tab, setTab] = useState(defaultTab);
  const [target, setTarget] = useState(
    ROOMS.includes(draftTo) ? draftTo : ROOMS.includes(dmRoom) && defaultTab === "dm" ? dmRoom : ROOMS.includes(teamRoom) ? teamRoom : "부서 단체방"
  );
  const [text, setText] = useState("");

  const sendNow = () => {
    const t = text.trim();
    if (t) {
      sendMessage(`!전송 ${target} | ${t}`);
      setText("");
    } else if (draft) {
      sendMessage("!전송");
    }
  };

  const renderMsgs = (list) => (
    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
      {list.length === 0 && (
        <p className="text-[11px] text-zinc-500 text-center py-3">새 메시지가 없습니다.</p>
      )}
      {list.map((raw, i) => {
        const [sender = "직원", time = "", body = "", unread = ""] = String(raw).split("|");
        const isMe = sender === "나" || sender === "본인";
        return (
          <div key={i} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
            {!isMe && <span className="text-[10px] text-zinc-400 mb-0.5">{sender}</span>}
            <div className={`flex items-end gap-1 max-w-[85%] ${isMe ? "flex-row-reverse" : ""}`}>
              <div className={`px-2.5 py-1.5 rounded-lg leading-snug ${isMe ? "bg-amber-600/90 text-zinc-950" : "bg-zinc-800 text-zinc-100"}`}>
                {body}
              </div>
              <div className="flex flex-col text-[9px] text-zinc-500 shrink-0">
                {unread && unread !== "0" && <span className="text-amber-400 font-bold">{unread}</span>}
                <span>{time}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <Card className="w-full max-w-md border-sky-800/40 bg-zinc-950 text-zinc-100 text-xs">
      <CardHeader className="py-2 px-3 border-b border-zinc-800">
        <CardTitle className="text-xs flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-sky-300">
            <MessageSquare className="w-3.5 h-3.5" /> 노스폴톡
          </span>
          <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-400">
            {tab === "dm" ? (dmRoom ? `1:1 · ${dmRoom}` : "개인 메시지") : (teamRoom || "팀 메시지")}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3 space-y-2.5">
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid grid-cols-2 h-7 bg-zinc-900">
            <TabsTrigger value="team" className="text-[11px] flex items-center gap-1">
              <Users className="w-3 h-3" /> 팀
              {tList.length > 0 && <Badge className="text-[9px] px-1 py-0 bg-sky-700">{tList.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="dm" className="text-[11px] flex items-center gap-1">
              <User className="w-3 h-3" /> 개인
              {dList.length > 0 && <Badge className="text-[9px] px-1 py-0 bg-rose-700">{dList.length}</Badge>}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="team" className="mt-2">{renderMsgs(tList)}</TabsContent>
          <TabsContent value="dm" className="mt-2">{renderMsgs(dList)}</TabsContent>
        </Tabs>

        {draft && (
          <div className="p-2 rounded bg-amber-950/40 border border-amber-700/50 flex items-center justify-between gap-2">
            <span className="text-[11px] text-amber-200 truncate">
              임시 저장{draftTo ? ` (${draftTo})` : ""}: {draft}
            </span>
            <Button size="sm" className="h-6 px-2 text-[10px] shrink-0" onClick={() => sendMessage("!전송")}>
              <Send className="w-3 h-3 mr-1" /> 전송
            </Button>
          </div>
        )}

        <Separator className="bg-zinc-800" />
        <div className="space-y-1.5">
          <div className="flex gap-1">
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="bg-zinc-900 border border-zinc-700 rounded px-1.5 py-1 text-[11px]"
            >
              {ROOMS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="메시지 작성..."
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-[11px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Button
              size="sm"
              variant="outline"
              className="h-6 text-[11px]"
              onClick={() => text.trim() && sendMessage(`!메신저 ${target} | ${text.trim()}`)}
            >
              임시 저장
            </Button>
            <Button size="sm" className="h-6 text-[11px]" disabled={!text.trim() && !draft} onClick={sendNow}>
              <Send className="w-3 h-3 mr-1" /> 바로 발송
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
