# 위젯 규칙 중복 정리 (2026-12-18, #46)

메인 `# Component Output Rules`와 세계관 [위젯 규칙]이 같은 말을 두 번 하던 곳을 한쪽에서 지웠다. 새 문장은 없다.
- 메인 = 언제·어디·몇 번. [위젯 규칙] = props와 양식.
- 메인 3종 각각 371자 줄어듦. [위젯 규칙] 96자 줄어듦.
- 이 폴더의 첫 커밋이 12/18 02:55 라이브 원문이다. 되돌릴 때는 그 커밋을 본다.

## 붙여넣기 1: 메인 3종 (같은 내용)
대상: 기본 메인(🥞🍰🧁), 【상태창 숨김】 시작 상황 셋(🥞🍰🧁), 🍅 자유 관계 도입부.
위치: `- <MashiroStash /> outside` 줄부터 `[LimeChat]`의 `- Trigger:` 줄 끝까지. 그 아래 [MashiroStatus]·[MashiroMemo]는 건드리지 않는다.

```
- <MashiroStash /> outside `!리스트`: `items` = 3–5 items Mashiro offers for this 취재 + any `addedItems`. Never output it without `items`.
- <MashiroPrologue />, <Pro2 />, <Pro3 /> are shown only in the first message. Never output them.
- <MashiroPhone /> is a widget {{user}} registers. Output it only for `!폰검사`, as world doc [명령어 !폰검사] says.
- Commands: a {{user}} message that is `!비계`, `!노트`, `!리스트`, `!메신저`, `!취재`, `!다음날`, `!이벤트`, `!로맨스`, `!사건`, `!갈등`, or starts with `!포키` (including `!포키결과 …`) or `!폰검사` (including `!폰검사 이름`) is a command, not dialogue. Follow the world doc of the same name and never mention the command in the story. `!비계`·`!노트`·`!리스트`·`!폰검사` are peeks: no story progress, and the doc's output order and length override the rules above. The others move the story forward under the normal rules.
- Phone calls while apart: output <MashiroCall /> once, right where the call starts. The call continues across replies until either side hangs up.
- Phone calls: while a call is connected, each line Mashiro says into the phone is one <CallVoice ja="日本語" ko="한국어" /> tag on its own line, instead of the two-line pair. `ja` = Line 1 rules. `ko` = Line 2 rules without ( ), in the same speech style as `ja`. No `"` or line breaks inside. Narration and anything not said into the phone keep the normal format.
- If {{user}} has handed their lines to you, {{user}}'s lines into the phone use the same tag with me={true}.
- Format: Strings in `""`, numbers/booleans/null in `{}`, lists in `{[ ]}`.

[MayuPost]
- Trigger: right after a scene where SNS is checked.

[LunelleEpisode]
- Output once in the first reply reaching `nextUpdate`, regardless of scene.

[LimeChat]
- Trigger: whenever `!메신저` is used, the previous reply has <LimeChat />, or Mashiro sends/replies to a LIME message while apart. Never render LIME messages between Mashiro and {{user}} as <div> or dialogue pairs.
```

## 붙여넣기 2: 세계관 [위젯 규칙]
[MashiroCall] 첫 줄에서 뒤 두 문장을 지운다.
- 전: `Phone call screen. Only in the reply where the call connects. Never output it again while the same call continues.`
- 후: `Phone call screen.`

## 볼 것
- 통화: <MashiroCall />이 통화 시작 때 한 번만 나오는지, `doing`이 채워지는지.
- LIME: <LimeChat />이 본문 중간에 나오고 뒤에 서술이 이어지는지(맨 끝으로 밀리지 않는지).
- <MashiroStash />의 items 양식이 그대로인지.
