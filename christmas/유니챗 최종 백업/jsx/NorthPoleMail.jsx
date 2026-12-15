function NorthPoleMail({
  date = "12/16",
  seed = "3197",
  mail = "3|0",
  ph = "daily",
}) {
  const JOBS = "장례지도사|웨딩플래너|새벽 편의점 알바|은퇴한 마술사|국회 속기사|동물원 펭귄 사육사|동네 목욕탕 세신사|교도관|성당 오르가니스트|프로 바둑 기사|고속도로 톨게이트 직원|놀이공원 인형탈 알바|보험 설계사|이삿짐센터 직원|퇴마사|남극 기지 연구원|구청 민원실 공무원|택배 기사|연애 상담 유튜버|박물관 도슨트|열쇠 수리공|대학 시간강사|해녀|은둔형 웹소설 작가|헬스장 관장|시골 우체국장|결혼정보회사 커플매니저|마트 시식 코너 직원|기상 캐스터|전당포 주인|은퇴한 마법소녀 (현재 서른다섯)|세계 정복 중인 악의 조직 간부|이세계에서 돌아온 용사|피라미드에서 막 깨어난 미라|천 년 묵은 뱀파이어 (본업은 야간 경비원)".split("|");
  const TRAITS = "지나치게 성실한|극도로 수줍은|허세 가득한|의심 많은|낭만 과잉인|무표정한|계획에 집착하는|눈물이 많은|자존심 센|거짓말을 못 하는|말이 엄청 많은|지독한 짠돌이인|쉽게 반하는|겁이 많은|승부욕 강한|귀차니즘 만렙인|결벽증 있는|망상이 심한|쓸데없이 진지한|칭찬에 약한|고집불통인|덜렁대는|예의가 과하게 바른|혼잣말이 많은|운이 지독하게 없는|눈치가 하나도 없는|감성이 메마른|오지랖 넓은|츤데레인|사차원인".split("|");
  const STORIES = '남의 연애만 이어 주는|이혼 세 번에도 사랑을 믿는|전 애인 결혼식 사회를 본|사내 연애 금지 규정을 만든 장본인인|AI 챗봇과 연애 중인|퇴근 후 혼자 블루스를 추는|스킨십 매뉴얼을 직접 쓴|결혼식 날 도망간 약혼자를 아직 기다리는|연애운 부적을 300장 산|1년 내내 착한 일만 했는데 아무도 몰라준|프러포즈 반지를 바다에 빠뜨린|소원을 빌 때마다 엉뚱하게 이뤄지는|엘리베이터 안내 음성을 10년째 짝사랑 중인|전생의 연인을 찾아 400년째 환생 중인|모태솔로 30주년 기념 셀프 결혼식을 올린|첫 키스 직전마다 동네 전체가 정전되는|소개팅 상대가 100번 연속 같은 사람이었던|부치지 못한 연애편지가 출판돼 베스트셀러가 된|잠꼬대로 고백했다가 상대한테 잠꼬대로 차인|매년 크리스마스에 같은 사람한테 같은 대사로 차이는|데이트를 PPT 50장으로 기획해 오는|동네 고양이 연합의 중매로 맞선을 보게 된|키스 연습용 마네킹에게 정이 들어 버린|헤어진 연인 열두 명의 이름을 비밀번호로 돌려쓰는|옆집 사람과 벽 너머로만 3년째 연애 중인|라디오 사연 당첨 상품으로만 데이트하는|동창회에 "내가 네 첫사랑"이라는 사람이 열두 명 나타난'.split("|");
  const PARTNERS = ["노엘", "도너", "홀리", "시나몬", "루프"];

  const [total, done] = String(mail).split("|").map((n) => parseInt(n, 10) || 0);
  const allDone = total > 0 && done >= total;

  const letters = useMemo(() => {
    const base = parseInt(seed, 10) || 1234;
    const pick3 = (arr, salt) => {
      const a = [...arr];
      let x = (base ^ salt) >>> 0;
      for (let i = a.length - 1; i > 0; i--) {
        x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
        const j = x % (i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a.slice(0, 3);
    };
    const s = pick3(STORIES, 0x9e3779b1);
    const t = pick3(TRAITS, 0x85ebca6b);
    const j = pick3(JOBS, 0xc2b2ae35);
    return [0, 1, 2].map((i) => ({ s: s[i], t: t[i], j: j[i] }));
  }, [seed]);

  return (
    <Card className="w-full max-w-md border-amber-700/40 bg-zinc-950 text-zinc-100 text-xs">
      <CardHeader className="py-2.5 px-3">
        <CardTitle className="text-xs flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-amber-300">
            <Mail className="w-3.5 h-3.5" /> 착한 어른 명부함 ({date})
          </span>
          <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-300">
            처리 {done}/{total}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 px-3 pb-3 space-y-2">
        {allDone && ph !== "review" && (
          <p className="text-[11px] text-zinc-400 text-center py-1">오늘 명부는 모두 처리했습니다. 새 봉투는 내일 도착합니다.</p>
        )}
        {letters.map((l, idx) => (
          <div key={idx} className={`p-2 rounded bg-zinc-900/80 border border-zinc-800 space-y-1.5 ${allDone ? "opacity-50" : ""}`}>
            <div className="leading-snug">
              <span className="text-amber-400 font-bold mr-1">봉투 {idx + 1}</span>
              {l.s}, {l.t} <b>{l.j}</b>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="h-6 w-full text-[11px]"
              disabled={allDone}
              onClick={() => { if (!allDone) sendMessage(`!사연 열람: ${l.s} | ${l.t} | ${l.j}`); }}
            >
              {allDone ? "처리 마감" : "열어본다"}
            </Button>
          </div>
        ))}

        {ph === "review" && (
          <div className="p-2.5 rounded bg-red-950/40 border border-red-800/50 space-y-2">
            <div className="text-[11px] font-semibold text-amber-200">
              심사 결정 — 승인 시 개발 파트너 선택
            </div>
            <div className="grid grid-cols-5 gap-1">
              {PARTNERS.map((name) => (
                <Button
                  key={name}
                  size="sm"
                  className="h-6 px-1 text-[10px] bg-emerald-800 hover:bg-emerald-700"
                  onClick={() => sendMessage(`!심사 승인 | 개발: ${name}`)}
                >
                  <Check className="w-3 h-3 mr-0.5" />{name}
                </Button>
              ))}
            </div>
            <Button
              size="sm"
              variant="destructive"
              className="h-6 w-full text-[11px]"
              onClick={() => sendMessage("!심사 반려")}
            >
              <X className="w-3 h-3 mr-1" /> 반려 (루프 감사철행)
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
